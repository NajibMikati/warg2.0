import { z } from "zod";
import { ACTION_TYPES, MONEY_ACTIONS, decide, type ActionType, type DecidePolicy } from "@/server/core/decide";
import { newId } from "@/server/core/ids";
import type { Tx } from "@/server/db/client";
import { asCaller, authenticate, PERSON_SCOPE } from "./auth";
import { loadChain, loadPolicies, parse, storable } from "./checks";
import { ApiError, endpoint, json } from "./http";
import { appendEvent } from "./ledger";

/** One run in one request, so it succeeds or fails whole. A longer history is split into several runs. */
export const MAX_REPLAY_ACTIONS = 5000;
const MAX_BODY = 4 * 1024 * 1024;
const RECORD_DAYS = 90;
const MAX_REPORTED_PROBLEMS = 20;
const MAX_RUNS_LISTED = 20;

type IdCtx = { params: Promise<{ id: string }> };

const fact = z.union([z.string().max(500), z.number(), z.boolean()]);
const pastAction = z.strictObject({
  occurred_at: z.iso.datetime({ offset: true, error: "occurred_at must be a date and time, such as 2026-09-14T15:30:00Z." }),
  agent: z.string().min(1).max(64),
  action: z.enum(ACTION_TYPES, { error: `action must be one of ${ACTION_TYPES.join(", ")}.` }),
  amount: z.number().int("amount must be a whole number of cents.").positive("amount must be positive.").max(Number.MAX_SAFE_INTEGER).optional(),
  customer: z.string().min(1).max(128).optional(),
  facts: z.record(z.string().max(40), fact).optional(),
});
const body = z.discriminatedUnion("source", [
  z.strictObject({ source: z.literal("record") }),
  z.strictObject({ source: z.literal("file"), actions: z.array(pastAction).min(1, "There are no actions to replay.").max(MAX_REPLAY_ACTIONS, `One replay holds up to ${MAX_REPLAY_ACTIONS} actions. Split the file.`) }),
], { error: "source must be record or file." });

type Past = z.infer<typeof pastAction>;

async function pastFromRecord(tx: Tx): Promise<Past[]> {
  const { rows } = await tx.query<{ created_at: string | Date; agent_id: string; type: ActionType; amount: string | number | null; customer: string | null; metadata: Record<string, unknown> }>("SELECT created_at, agent_id, type, amount, customer, metadata FROM actions WHERE created_at > now() - make_interval(days => $1) ORDER BY created_at DESC LIMIT $2", [RECORD_DAYS, MAX_REPLAY_ACTIONS]);
  return rows.map((r) => ({
    occurred_at: new Date(r.created_at).toISOString(),
    agent: r.agent_id,
    action: r.type,
    amount: r.amount === null ? undefined : Number(r.amount),
    customer: r.customer ?? undefined,
    facts: Object.fromEntries(Object.entries(r.metadata ?? {}).filter(([, v]) => ["string", "number", "boolean"].includes(typeof v))) as Past["facts"],
  }));
}

/**
 * Runs each past action through the engine that answers real checks, with today's limits, policies and people. It asks what
 * the rules say, so an agent paused or in Watch only today is treated as if it were deciding. Each action is added as a row
 * and nothing else: no action, no decision, and no change to any agent.
 */
export const createReplay = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const text = await req.text();
  if (text.length > MAX_BODY) throw new ApiError("invalid_request", `One replay holds up to ${MAX_REPLAY_ACTIONS} actions. Split the file.`);
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new ApiError("invalid_request", "The request body must be valid JSON.");
  }
  if (!storable(raw)) throw new ApiError("invalid_request", "The file contains text that cannot be stored.");
  const input = parse(body, raw);

  const run = await asCaller(db, caller, async (tx) => {
    const actions = input.source === "file" ? input.actions : await pastFromRecord(tx);
    const { rows: agentRows } = await tx.query<{ id: string; limits: Record<string, number> }>("SELECT id, limits FROM agents");
    const agents = new Map(agentRows.map((a) => [a.id, a.limits]));
    const chain = await loadChain(tx, caller);
    const policyCache = new Map<string, DecidePolicy[]>();
    const used = new Map<string, { id: string; name: string; version: number }>();
    const problems: { row: number; message: string }[] = [];
    const items: (Past & { answer: ReturnType<typeof decide> })[] = [];
    let skipped = 0;

    for (const [i, a] of actions.entries()) {
      const limits = agents.get(a.agent);
      const problem = !limits ? `No agent ${a.agent} in this workspace.` : (MONEY_ACTIONS as readonly string[]).includes(a.action) && a.amount === undefined ? `${a.action} needs an amount.` : undefined;
      if (problem || !limits) {
        skipped++;
        if (problems.length < MAX_REPORTED_PROBLEMS) problems.push({ row: i + 1, message: problem! });
        continue;
      }
      const key = `${a.agent}:${a.action}`;
      let policies = policyCache.get(key);
      if (!policies) {
        policies = await loadPolicies(tx, caller, a.agent, a.action);
        policyCache.set(key, policies);
        for (const p of policies) used.set(p.id, { id: p.id, name: p.name, version: p.version });
      }
      items.push({ ...a, answer: decide({ action: a.action, amount: a.amount, metadata: a.facts, agent: { status: "active", watch_only: false, limits }, policies, chain }) });
    }
    if (!items.length) throw new ApiError("invalid_request", problems[0]?.message ?? "There are no actions to replay.");

    const id = newId("rpl");
    const times = items.map((x) => x.occurred_at).sort();
    const usedPolicies = [...used.values()];
    await tx.query("INSERT INTO replay_runs (workspace_id, mode, id, source, created_by, actions, skipped, first_at, last_at, policies) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb)", [caller.workspaceId, caller.mode, id, input.source, caller.person!.id, items.length, skipped, times[0], times.at(-1), JSON.stringify(usedPolicies)]);
    await tx.query(
      `INSERT INTO replay_items (workspace_id, mode, run_id, seq, occurred_at, agent_id, action, amount, customer, outcome, reason, why, policy_id, policy_version, to_name)
       SELECT $1, $2, $3, n, at, agent, action, amount, customer, outcome, reason, why::jsonb, policy, version, to_name
       FROM unnest($4::int[], $5::timestamptz[], $6::text[], $7::text[], $8::bigint[], $9::text[], $10::text[], $11::text[], $12::text[], $13::text[], $14::int[], $15::text[]) AS t(n, at, agent, action, amount, customer, outcome, reason, why, policy, version, to_name)`,
      [
        caller.workspaceId,
        caller.mode,
        id,
        items.map((_, n) => n + 1),
        items.map((x) => x.occurred_at),
        items.map((x) => x.agent),
        items.map((x) => x.action),
        items.map((x) => x.amount ?? null),
        items.map((x) => x.customer ?? null),
        items.map((x) => x.answer.outcome),
        items.map((x) => x.answer.reason),
        items.map((x) => JSON.stringify(x.answer.why)),
        items.map((x) => x.answer.policy?.id ?? null),
        items.map((x) => x.answer.policy?.version ?? null),
        items.map((x) => x.answer.to?.name ?? null),
      ],
    );
    await appendEvent(tx, caller, { type: "replay.run", subject: id, occurredAt: new Date(), payload: { changed_by: caller.person!.id, source: input.source, actions: items.length, skipped, policies: usedPolicies } });
    return { id, actions: items.length, skipped, problems };
  });
  return json(run, 201);
});

type RunRow = { id: string; source: string; created_by: string; created_at: unknown; actions: number; skipped: number; first_at: unknown; last_at: unknown; policies: unknown };
const formatRun = (r: RunRow) => ({ id: r.id, source: r.source, created_by: r.created_by, created_at: r.created_at, actions: r.actions, skipped: r.skipped, first_at: r.first_at, last_at: r.last_at, policies: r.policies });

export const listReplays = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const rows = await asCaller(db, caller, async (tx) => (await tx.query<RunRow>("SELECT * FROM replay_runs ORDER BY created_at DESC LIMIT $1", [MAX_RUNS_LISTED])).rows);
  return json({ data: rows.map(formatRun) });
});

export const getReplay = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const { id } = await ctx.params;
  const out = await asCaller(db, caller, async (tx) => {
    const run = (await tx.query<RunRow>("SELECT * FROM replay_runs WHERE id = $1", [id])).rows[0];
    if (!run) throw new ApiError("not_found", `No replay ${id} here.`);
    const items = (await tx.query<{ seq: number; occurred_at: unknown; agent_id: string; action: string; amount: string | number | null; customer: string | null; outcome: string; reason: string; why: string[]; policy_id: string | null; policy_version: number | null; to_name: string | null }>("SELECT seq, occurred_at, agent_id, action, amount, customer, outcome, reason, why, policy_id, policy_version, to_name FROM replay_items WHERE run_id = $1 ORDER BY seq", [id])).rows;
    return { ...formatRun(run), items: items.map((i) => ({ ...i, amount: i.amount === null ? null : Number(i.amount) })) };
  });
  return json(out);
});
