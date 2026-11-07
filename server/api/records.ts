import { randomBytes } from "node:crypto";
import { z } from "zod";
import { actionTypes, vendors } from "@/lib/mock/registry";
import type { Tx } from "@/server/db/client";
import { asCaller, authenticate, PERSON_SCOPE } from "./auth";
import { parse, readJson } from "./checks";
import { ApiError, endpoint, json } from "./http";
import { appendEvent, verifyRecord } from "./ledger";

type IdCtx = { params: Promise<{ id: string }> };

const iso = (v: unknown) => new Date(v as string | Date).toISOString();
const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

/* ---------------------------------------------------------------- Lists */

function page(req: Request) {
  const q = new URL(req.url).searchParams;
  const limitText = q.get("limit");
  const limit = limitText === null ? 20 : Number(limitText);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new ApiError("invalid_request", "limit must be an integer from 1 to 100.", "limit");
  const cursorText = q.get("cursor");
  let after: string | undefined;
  if (cursorText !== null) {
    after = cursorText.startsWith("cur_") ? Buffer.from(cursorText.slice(4), "base64url").toString() : "";
    if (!after) throw new ApiError("invalid_request", "cursor must be a `next_cursor` from an earlier page.", "cursor");
  }
  return { q, limit, after };
}

/** Asks for one extra row to learn whether another page exists. Ids sort by time, so the id alone is the position. */
function listOf<T extends { id: string }>(rows: T[], limit: number, format: (r: T) => unknown) {
  const more = rows.length > limit;
  const shown = more ? rows.slice(0, limit) : rows;
  return json({ object: "list", data: shown.map(format), has_more: more, next_cursor: more ? `cur_${Buffer.from(shown[shown.length - 1]!.id).toString("base64url")}` : null });
}

/* ---------------------------------------------------------------- Actions */

export type ActionRow = { id: string; agent_id: string; type: string; amount: unknown; currency: string | null; customer: string | null; summary: string; status: string; reason: string; assigned_to: string | null; assigned_for: string | null; decision_id: string | null; timeout_at: unknown; metadata: unknown; created_at: unknown; mode: string };
export const formatAction = (r: ActionRow) => ({ id: r.id, object: "action", type: r.type, agent: r.agent_id, amount: num(r.amount), currency: r.currency, customer: r.customer, summary: r.summary, status: r.status, reason: r.reason, assigned_to: r.assigned_to, assigned_for: r.assigned_for, decision: r.decision_id, timeout_at: r.timeout_at ? iso(r.timeout_at) : null, metadata: r.metadata, created_at: iso(r.created_at), livemode: r.mode === "live" });
const ACTION_STATUSES = ["waiting", "approved", "rejected", "blocked", "reversed"];

export const listActions = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, "records:read", "other");
  const { q, limit, after } = page(req);
  const status = q.get("status");
  if (status !== null && !ACTION_STATUSES.includes(status)) throw new ApiError("invalid_request", `status must be one of ${ACTION_STATUSES.join(", ")}.`, "status");
  const rows = await asCaller(db, caller, async (tx) => (await tx.query<ActionRow>("SELECT * FROM actions WHERE ($1::text IS NULL OR status = $1) AND ($2::text IS NULL OR agent_id = $2) AND ($3::text IS NULL OR id < $3) ORDER BY id DESC LIMIT $4", [status, q.get("agent"), after ?? null, limit + 1])).rows);
  return listOf(rows, limit, formatAction);
});

export const getAction = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, "records:read", "other");
  const { id } = await ctx.params;
  const row = await asCaller(db, caller, async (tx) => (await tx.query<ActionRow>("SELECT * FROM actions WHERE id = $1", [id])).rows[0]);
  if (!row) throw new ApiError("not_found", `No action ${id} in this workspace.`);
  return json(formatAction(row));
});

/* ---------------------------------------------------------------- Decisions */

export type DecisionRow = { id: string; action_id: string; outcome: string; decided_by_kind: string; decided_by_id: string | null; on_behalf_of: string | null; final_at: unknown; reason: string; why: unknown; instead: unknown; policy_id: string | null; policy_version: number | null; policy_step: number | null; watch_only: boolean; would_have: unknown; decided_at: unknown; hash: string; mode: string };
export const formatDecision = (r: DecisionRow) => ({ id: r.id, object: "decision", action: r.action_id, outcome: r.outcome, decided_by: { kind: r.decided_by_kind, id: r.decided_by_id, ...(r.on_behalf_of ? { on_behalf_of: r.on_behalf_of } : {}) }, final_at: iso(r.final_at ?? r.decided_at), reason: r.reason, why: r.why, ...(r.instead ? { instead: r.instead } : {}), policy: r.policy_id, policy_version: r.policy_version, policy_step: r.policy_step, watch_only: r.watch_only, ...(r.would_have ? { would_have: r.would_have } : {}), decided_at: iso(r.decided_at), hash: r.hash, livemode: r.mode === "live" });
const OUTCOMES = ["approve", "reject", "change", "safer", "block"];

export const listDecisions = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, "records:read", "other");
  const { q, limit, after } = page(req);
  const outcome = q.get("outcome");
  if (outcome !== null && !OUTCOMES.includes(outcome)) throw new ApiError("invalid_request", `outcome must be one of ${OUTCOMES.join(", ")}.`, "outcome");
  const by = q.get("decided_by");
  if (by !== null && by !== "policy" && by !== "user" && by !== "timeout") throw new ApiError("invalid_request", "decided_by must be policy, user or timeout.", "decided_by");
  const rows = await asCaller(db, caller, async (tx) => (await tx.query<DecisionRow>("SELECT * FROM decisions WHERE ($1::text IS NULL OR outcome = $1) AND ($2::text IS NULL OR decided_by_kind = $2) AND ($3::text IS NULL OR id < $3) ORDER BY id DESC LIMIT $4", [outcome, by, after ?? null, limit + 1])).rows);
  return listOf(rows, limit, formatDecision);
});

export const getDecision = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, "records:read", "other");
  const { id } = await ctx.params;
  const row = await asCaller(db, caller, async (tx) => (await tx.query<DecisionRow>("SELECT * FROM decisions WHERE id = $1", [id])).rows[0]);
  if (!row) throw new ApiError("not_found", `No decision ${id} in this workspace.`);
  return json(formatDecision(row));
});

/* ---------------------------------------------------------------- Agents */

type AgentRow = { id: string; name: string; vendor: string; model: string | null; owner_id: string | null; status: string; watch_only: boolean; limits: Record<string, number> };
const formatAgent = (r: AgentRow) => ({ id: r.id, object: "agent", name: r.name, vendor: r.vendor, model: r.model, owner: r.owner_id, status: r.status, watch_only: r.watch_only, limits: r.limits });

export const listAgents = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, "records:read", "other");
  const { limit, after } = page(req);
  const rows = await asCaller(db, caller, async (tx) => (await tx.query<AgentRow>("SELECT * FROM agents WHERE ($1::text IS NULL OR id > $1) ORDER BY id LIMIT $2", [after ?? null, limit + 1])).rows);
  return listOf(rows, limit, formatAgent);
});

const agentPatch = z.strictObject({
  limits: z.record(z.string().max(64), z.number().int("Each limit must be a whole number.").min(0, "A limit cannot be negative.").max(Number.MAX_SAFE_INTEGER)).optional(),
  watch_only: z.boolean({ error: "watch_only must be true or false." }).optional(),
  status: z.enum(["active", "paused"], { error: "status must be active or paused." }).optional(),
});

async function agentOr404(tx: Tx, id: string) {
  const row = (await tx.query<AgentRow>("SELECT * FROM agents WHERE id = $1 FOR UPDATE", [id])).rows[0];
  if (!row) throw new ApiError("not_found", `No agent ${id} in this workspace.`);
  return row;
}

/**
 * A signed-in person may loosen only what they could approve themselves. Raising a limit lets the agent do alone what
 * they could otherwise have decided, so it needs their authority at the new amount. Resuming an agent or turning on Watch
 * only needs their authority at every limit it holds. Tightening is open to anyone, because stopping must never wait.
 */
async function mayLoosen(tx: Tx, person: string, before: AgentRow, limits: Record<string, number>, status: string, watchOnly: boolean) {
  const { rows } = await tx.query<{ action_type: string; max_amount: string | number | null }>("SELECT action_type, max_amount FROM authority WHERE person_id = $1", [person]);
  const covers = (type: string, cents: number) => rows.some((r) => r.action_type === type && (r.max_amount === null || Number(r.max_amount) >= cents));
  for (const [type, cents] of Object.entries(limits)) {
    if (cents > (before.limits[type] ?? 0) && !covers(type, cents)) throw new ApiError("forbidden", `Raising the ${type.replace(/_/g, " ")} limit to this amount needs your approval authority to reach it.`, "limits");
  }
  const loosened = (status === "active" && before.status === "paused") || (watchOnly && !before.watch_only);
  if (loosened && !Object.entries(limits).every(([type, cents]) => covers(type, cents))) throw new ApiError("forbidden", "This needs your approval authority to cover every limit this agent holds.");
}

/** Limits merge: names you send change, names you leave out stay. Every change goes on the record, before and after. */
export const updateAgent = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, ["agents:write", PERSON_SCOPE], "other");
  const { id } = await ctx.params;
  const patch = parse(agentPatch, await readJson(req));
  const after = await asCaller(db, caller, async (tx) => {
    const before = await agentOr404(tx, id);
    const limits = { ...before.limits, ...patch.limits };
    const status = patch.status ?? before.status;
    const watchOnly = patch.watch_only ?? before.watch_only;
    if (caller.person) await mayLoosen(tx, caller.person.id, before, limits, status, watchOnly);
    const updated = (await tx.query<AgentRow>("UPDATE agents SET limits = $1::jsonb, status = $2, watch_only = $3 WHERE id = $4 RETURNING *", [JSON.stringify(limits), status, watchOnly, id])).rows[0]!;
    await appendEvent(tx, caller, { type: "agent.updated", subject: id, occurredAt: new Date(), payload: { key_id: caller.keyId, ...(caller.person ? { changed_by: caller.person.id } : {}), before: { limits: before.limits, status: before.status, watch_only: before.watch_only }, after: { limits, status, watch_only: watchOnly } } });
    return updated;
  });
  return json(formatAgent(after));
});

/* ---------------------------------------------------------------- Connecting an agent */

const AGENT_ID = /^agt_[a-z0-9_]{2,48}$/;
const agentCreate = z.strictObject({
  id: z.string().regex(AGENT_ID, "id must look like agt_returns_agent: lowercase letters, digits and underscores after agt_.").optional(),
  name: z.string({ error: "name is required." }).trim().min(1, "name is required.").max(80, "name can be at most 80 characters."),
  vendor: z.enum(vendors.map((v) => v.id) as [string, ...string[]], { error: `vendor must be one of ${vendors.map((v) => v.id).join(", ")}.` }),
  limits: z
    .partialRecord(z.enum(actionTypes.map((t) => t.id) as [string, ...string[]], { error: "Each limit must be for a Warg action type." }), z.number().int("Each limit must be a whole number.").min(0, "A limit cannot be negative.").max(Number.MAX_SAFE_INTEGER))
    .default({}),
  watch_only: z.boolean({ error: "watch_only must be true or false." }).default(true),
});

/** A new agent's id from its name, with a short random tail so two agents of the same name never collide. */
const newAgentId = (name: string) => `agt_${name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 36) || "agent"}_${randomBytes(3).toString("hex")}`;

/**
 * Connects an agent: from now on its actions are checked against these limits. A new agent starts in Watch only unless
 * told otherwise, so its first actions are recorded and decided without anything being held. A signed-in person must be
 * an owner or admin, and may give it limits only up to their own approval authority; a key needs agents:write.
 */
export const createAgent = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, ["agents:write", PERSON_SCOPE], "other");
  const body = parse(agentCreate, await readJson(req));
  const limits = body.limits as Record<string, number>;
  const id = body.id ?? newAgentId(body.name);
  const by = caller.person?.id ?? caller.keyId;
  const row = await asCaller(db, caller, async (tx) => {
    if (caller.person) await mayLoosen(tx, caller.person.id, { id, name: body.name, vendor: body.vendor, model: null, owner_id: null, status: "active", watch_only: true, limits: {} }, limits, "active", true);
    const { rows } = await tx.query<{ out: number }>("SELECT warg_connect_agent($1, $2, $3, $4::jsonb, $5, $6) AS out", [id, body.name, body.vendor, JSON.stringify(limits), body.watch_only, by]);
    const out = Number(rows[0]!.out);
    if (out === -1) throw new ApiError("forbidden", caller.person ? "Only an owner or admin of this workspace can connect an agent." : "This key does not have the `agents:write` scope.");
    if (out === 0) throw new ApiError("agent_exists", `An agent ${id} already exists in this workspace.`, "id");
    await appendEvent(tx, caller, { type: "agent.connected", subject: id, occurredAt: new Date(), payload: { key_id: caller.keyId, ...(caller.person ? { connected_by: caller.person.id } : {}), name: body.name, vendor: body.vendor, limits, watch_only: body.watch_only } });
    return (await tx.query<AgentRow>("SELECT * FROM agents WHERE id = $1", [id])).rows[0]!;
  });
  return json(formatAgent(row), 201);
});

type ActivityRow = { first_at: unknown; last_at: unknown; recent: number };

/**
 * One agent, with what it has done: when its first and latest actions arrived, and its first action itself. A new agent
 * shows nothing until its first action, which is how the app notices the agent is really routing through Warg.
 */
export const getAgent = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, "records:read", "other");
  const { id } = await ctx.params;
  const out = await asCaller(db, caller, async (tx) => {
    const agent = (await tx.query<AgentRow & { connected_at: unknown; connected_by: string | null }>("SELECT * FROM agents WHERE id = $1", [id])).rows[0];
    if (!agent) throw new ApiError("not_found", `No agent ${id} in this workspace.`);
    const a = (await tx.query<ActivityRow>("SELECT min(created_at) AS first_at, max(created_at) AS last_at, count(*) FILTER (WHERE created_at > now() - interval '30 days')::int AS recent FROM actions WHERE agent_id = $1", [id])).rows[0]!;
    const first = (await tx.query<ActionRow>("SELECT * FROM actions WHERE agent_id = $1 ORDER BY created_at, id LIMIT 1", [id])).rows[0];
    return { agent, a, first };
  });
  return json({
    ...formatAgent(out.agent),
    connected_at: iso(out.agent.connected_at),
    activity: { first_action_at: out.a.first_at ? iso(out.a.first_at) : null, last_action_at: out.a.last_at ? iso(out.a.last_at) : null, actions_30d: Number(out.a.recent), first_action: out.first ? formatAction(out.first) : null },
  });
});

/* ---------------------------------------------------------------- The record */

type EventRow = { seq: unknown; id: string; workspace_id: string; mode: string; type: string; subject: string; occurred_at: string; payload: unknown; prev_hash: string; hash: string };

/**
 * The record itself, oldest first, so a customer or an auditor can recompute every hash without trusting Warg's word
 * or Warg's code. The position is the event's number, carried in the same cursor every list uses.
 */
export const listRecordEvents = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, "records:read", "other");
  const { limit, after } = page(req);
  const from = after === undefined ? 0 : Number(after);
  if (!Number.isSafeInteger(from) || from < 0) throw new ApiError("invalid_request", "cursor must be a `next_cursor` from an earlier page.", "cursor");
  const rows = await asCaller(db, caller, async (tx) => (await tx.query<EventRow>("SELECT * FROM record_events WHERE seq > $1 ORDER BY seq LIMIT $2", [from, limit + 1])).rows);
  return listOf(rows.map((r) => ({ ...r, id: String(r.seq), event: r.id })), limit, (r) => ({ object: "record_event", workspace_id: r.workspace_id, mode: r.mode, seq: Number(r.seq), id: r.event, type: r.type, subject: r.subject, occurred_at: r.occurred_at, payload: r.payload, prev_hash: r.prev_hash, hash: r.hash }));
});

/** Recomputes every hash from the first event on and reports the first place it stops adding up. */
export const verifyTheRecord = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, "records:read", "other");
  const result = await asCaller(db, caller, (tx) => verifyRecord(tx, caller));
  return json({ object: "record_verification", ...result, checked_at: new Date().toISOString(), livemode: caller.mode === "live" });
});
