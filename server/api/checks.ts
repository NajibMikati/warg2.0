import { z } from "zod";
import { canonical, sha256 } from "@/server/core/canonical";
import { ACTION_TYPES, MONEY_ACTIONS, decide, summarize, type DecidePerson, type DecidePolicy } from "@/server/core/decide";
import { newId } from "@/server/core/ids";
import type { Tx } from "@/server/db/client";
import { asCaller, authenticate, type Caller } from "./auth";
import { ApiError, endpoint, json } from "./http";
import { appendEvent } from "./ledger";

const MAX_BODY = 64 * 1024;
const MAX_METADATA = 8 * 1024;
const IDEMPOTENCY_HOURS = 24;
const DEFAULT_TIMEOUT_MINUTES = 240;

/** Strings Postgres cannot keep in jsonb: a NUL character or half of a surrogate pair. */
export const storable = (v: unknown): boolean => {
  if (typeof v === "string") return !v.includes("\u0000") && v.isWellFormed();
  if (Array.isArray(v)) return v.every(storable);
  if (v && typeof v === "object") return Object.entries(v).every(([k, x]) => storable(k) && storable(x));
  return true;
};

const checkBody = z.strictObject({
  agent: z.string({ error: "agent is required." }).min(1).max(64),
  action: z.enum(ACTION_TYPES, { error: `action must be one of ${ACTION_TYPES.join(", ")}.` }),
  amount: z.number({ error: "amount must be a positive integer, in cents." }).int("amount must be a positive integer, in cents.").positive("amount must be a positive integer, in cents.").max(Number.MAX_SAFE_INTEGER, "amount is too large.").optional(),
  currency: z.literal("usd", { error: "Only usd is supported for now." }).optional(),
  customer: z.string({ error: "customer must be a string." }).min(1).max(128).optional(),
  metadata: z
    .record(z.string().max(40), z.unknown())
    .refine((m) => Object.keys(m).length <= 20, "metadata can have up to 20 keys.")
    .refine((m) => JSON.stringify(m).length <= MAX_METADATA, "metadata can be up to 8 KB.")
    .optional(),
});

/** The body as JSON, or a 400 that names the problem. */
export async function readJson(req: Request) {
  const text = await req.text();
  if (text.length > MAX_BODY) throw new ApiError("invalid_request", "The request body is too large.");
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new ApiError("invalid_request", "The request body must be valid JSON.");
  }
  if (!storable(body)) throw new ApiError("invalid_request", "The request contains text that cannot be stored: a NUL character or a broken surrogate pair.");
  return body;
}

export function parse<S extends z.ZodType>(schema: S, body: unknown): z.infer<S> {
  const r = schema.safeParse(body);
  if (r.success) return r.data;
  const issue = r.error.issues[0]!;
  const unknownKey = issue.code === "unrecognized_keys" ? issue.keys[0] : undefined;
  const param = unknownKey ?? issue.path.join(".");
  throw new ApiError("invalid_request", unknownKey ? `Unknown parameter: ${unknownKey}.` : issue.message, param || undefined);
}

export async function loadPolicies(tx: Tx, caller: Caller, agentId: string, action: string): Promise<DecidePolicy[]> {
  const { rows } = await tx.query<{ id: string; name: string; version: number; nodes: DecidePolicy["nodes"] }>(
    `SELECT p.id, p.name, v.version, v.nodes
     FROM policies p
     JOIN LATERAL (SELECT version, nodes FROM policy_versions WHERE workspace_id = p.workspace_id AND policy_id = p.id ORDER BY version DESC LIMIT 1) v ON true
     WHERE p.workspace_id = $1 AND p.type = 'action' AND $2 = ANY (p.action_types) AND (cardinality(p.agent_ids) = 0 OR $3 = ANY (p.agent_ids))
     ORDER BY p.id`,
    [caller.workspaceId, action, agentId],
  );
  return rows;
}

export async function loadChain(tx: Tx, caller: Caller): Promise<DecidePerson[]> {
  const { rows } = await tx.query<{ id: string; name: string; groups: string[]; chain_position: number | null; delegate_to: string | null; delegate_until: unknown; action_type: string | null; max_amount: unknown }>(
    `SELECT p.id, p.name, p.groups, p.chain_position, p.delegate_to, p.delegate_until, a.action_type, a.max_amount
     FROM people p LEFT JOIN authority a ON a.workspace_id = p.workspace_id AND a.person_id = p.id
     WHERE p.workspace_id = $1
     ORDER BY p.chain_position NULLS LAST, p.id`,
    [caller.workspaceId],
  );
  const everyone = new Map<string, DecidePerson & { inChain: boolean; delegateTo?: string }>();
  for (const r of rows) {
    const running = r.delegate_to && (!r.delegate_until || new Date(r.delegate_until as string) > new Date());
    const person = everyone.get(r.id) ?? { id: r.id, name: r.name, groups: r.groups, authority: {}, inChain: r.chain_position !== null, delegateTo: running ? r.delegate_to! : undefined };
    if (r.action_type) person.authority[r.action_type] = r.max_amount === null ? null : Number(r.max_amount);
    everyone.set(r.id, person);
  }
  const chain = [...everyone.values()].filter((p) => p.inChain);
  for (const p of chain) {
    const d = p.delegateTo ? everyone.get(p.delegateTo) : undefined;
    if (d) p.delegate = { id: d.id, name: d.name, authority: d.authority };
  }
  return chain;
}

/** How long a person has to decide, for this workspace. */
async function timeoutMinutes(tx: Tx, caller: Caller) {
  const { rows } = await tx.query<{ approval_timeout_minutes: number }>("SELECT approval_timeout_minutes FROM workspace_settings WHERE workspace_id = $1", [caller.workspaceId]);
  return rows[0]?.approval_timeout_minutes ?? DEFAULT_TIMEOUT_MINUTES;
}

/**
 * Claims the idempotency key for this transaction. If another request holds it, Postgres makes this wait for that
 * request to finish, so a retry racing the original still gets the original's answer rather than a second action.
 */
async function claimKey(tx: Tx, caller: Caller, key: string, requestHash: string): Promise<{ replay?: unknown }> {
  await tx.query("DELETE FROM idempotency_keys WHERE workspace_id = $1 AND mode = $2 AND key = $3 AND created_at < now() - make_interval(hours => $4)", [caller.workspaceId, caller.mode, key, IDEMPOTENCY_HOURS]);
  const claimed = await tx.query("INSERT INTO idempotency_keys (workspace_id, mode, key, request_hash) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING RETURNING key", [caller.workspaceId, caller.mode, key, requestHash]);
  if (claimed.rows.length) return {};
  const { rows } = await tx.query<{ request_hash: string; response: unknown }>("SELECT request_hash, response FROM idempotency_keys WHERE workspace_id = $1 AND mode = $2 AND key = $3", [caller.workspaceId, caller.mode, key]);
  const prior = rows[0]!;
  if (prior.request_hash !== requestHash) throw new ApiError("idempotency_conflict", "This Idempotency-Key was already used with a different body.");
  return { replay: prior.response };
}

export const createCheck = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, "checks:write", "checks");
  const raw = await readJson(req);
  const body = parse(checkBody, raw);
  if ((MONEY_ACTIONS as readonly string[]).includes(body.action) && body.amount === undefined) throw new ApiError("invalid_request", `amount is required for ${body.action}, in cents.`, "amount");

  const key = req.headers.get("idempotency-key") ?? undefined;
  if (key !== undefined && (key.length < 1 || key.length > 255)) throw new ApiError("invalid_request", "Idempotency-Key must be 1 to 255 characters.", "Idempotency-Key");

  const out = await asCaller(db, caller, async (tx) => {
    if (key) {
      const { replay } = await claimKey(tx, caller, key, sha256(canonical(raw)));
      if (replay) return { response: replay, replayed: true };
    }

    const { rows } = await tx.query<{ id: string; status: "active" | "paused"; watch_only: boolean; limits: Record<string, number> }>("SELECT id, status, watch_only, limits FROM agents WHERE workspace_id = $1 AND id = $2", [caller.workspaceId, body.agent]);
    const agent = rows[0];
    if (!agent) throw new ApiError("not_found", `No agent ${body.agent} in this workspace.`, "agent");

    const [policies, chain] = await Promise.all([loadPolicies(tx, caller, agent.id, body.action), loadChain(tx, caller)]);
    const d = decide({ action: body.action, amount: body.amount, metadata: body.metadata, agent, policies, chain });

    const now = new Date();
    const actionId = newId("act");
    const summary = summarize(body.action, body.amount, body.customer);
    const waiting = d.outcome === "send_to_person";
    const status = waiting ? "waiting" : d.outcome === "block" ? "blocked" : "approved";
    const timeoutAt = waiting ? new Date(now.getTime() + (await timeoutMinutes(tx, caller)) * 60_000) : null;

    await tx.query(
      "INSERT INTO actions (workspace_id, mode, id, agent_id, type, amount, currency, customer, summary, metadata, status, assigned_to, assigned_for, reason, created_at, timeout_at, why, policy_id, policy_version) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11, $12, $13, $14, $15, $16, $17::jsonb, $18, $19)",
      [caller.workspaceId, caller.mode, actionId, agent.id, body.action, body.amount ?? null, body.amount !== undefined ? (body.currency ?? "usd") : null, body.customer ?? null, summary, JSON.stringify(body.metadata ?? {}), status, d.to?.id ?? null, d.to?.for ?? null, d.reason, now, timeoutAt, JSON.stringify(d.why), d.policy?.id ?? null, d.policy?.version ?? null],
    );
    const proposed = await appendEvent(tx, caller, { type: "action.proposed", subject: actionId, occurredAt: now, payload: { agent: agent.id, action: body.action, amount: body.amount, customer: body.customer, metadata: body.metadata, key_id: caller.keyId } });

    let decisionId: string | undefined;
    let hash = proposed.hash;
    if (waiting) {
      hash = (await appendEvent(tx, caller, { type: "action.waiting", subject: actionId, occurredAt: now, payload: { to: d.to, reason: d.reason, why: d.why, policy: d.policy, timeout_at: timeoutAt?.toISOString() } })).hash;
    } else {
      decisionId = newId("dec");
      const outcome = d.outcome === "safer" ? "safer" : d.outcome === "block" ? "block" : "approve";
      const made = await appendEvent(tx, caller, { type: "decision.made", subject: decisionId, occurredAt: now, payload: { action: actionId, outcome, decided_by: { kind: "policy", id: d.policy?.id }, reason: d.reason, why: d.why, policy: d.policy, instead: d.instead, watch_only: d.watch_only, would_have: d.would_have } });
      hash = made.hash;
      await tx.query(
        "INSERT INTO decisions (workspace_id, mode, id, action_id, outcome, decided_by_kind, decided_by_id, reason, why, instead, policy_id, policy_version, policy_step, watch_only, would_have, decided_at, hash) VALUES ($1, $2, $3, $4, $5, 'policy', $6, $7, $8::jsonb, $9::jsonb, $10, $11, $12, $13, $14::jsonb, $15, $16)",
        [caller.workspaceId, caller.mode, decisionId, actionId, outcome, d.policy?.id ?? null, d.reason, JSON.stringify(d.why), d.instead ? JSON.stringify(d.instead) : null, d.policy?.id ?? null, d.policy?.version ?? null, d.policy?.step ?? null, d.watch_only, d.would_have ? JSON.stringify(d.would_have) : null, now, hash],
      );
      await tx.query("UPDATE actions SET decision_id = $1 WHERE id = $2", [decisionId, actionId]);
    }

    const response = {
      id: actionId,
      object: "check",
      outcome: d.outcome,
      reason: d.reason,
      ...(d.to ? { to: d.to.name, to_id: d.to.id } : {}),
      ...(d.instead ? { instead: d.instead } : {}),
      decision: decisionId ?? null,
      ...(timeoutAt ? { timeout_at: timeoutAt.toISOString() } : {}),
      hash,
      ...(d.watch_only ? { watch_only: true, would_have: { outcome: d.would_have!.outcome, reason: d.would_have!.reason, ...(d.would_have!.to ? { to: d.would_have!.to.name } : {}) } } : {}),
      livemode: caller.mode === "live",
    };
    if (key) await tx.query("UPDATE idempotency_keys SET response = $1::jsonb WHERE workspace_id = $2 AND mode = $3 AND key = $4", [JSON.stringify(response), caller.workspaceId, caller.mode, key]);
    return { response, replayed: false };
  });

  return json(out.response, 200, out.replayed ? { "Idempotent-Replayed": "true" } : undefined);
});
