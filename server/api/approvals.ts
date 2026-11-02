import { z } from "zod";
import { covers, nextInChain } from "@/server/core/decide";
import { newId } from "@/server/core/ids";
import { getDb, type Tx } from "@/server/db/client";
import { asCaller, authenticate, PERSON_SCOPE, type Caller, type Mode } from "./auth";
import { loadChain, parse, readJson } from "./checks";
import { ApiError, endpoint, json } from "./http";
import { appendEvent } from "./ledger";
import { formatAction, formatDecision, type ActionRow, type DecisionRow } from "./records";

type IdCtx = { params: Promise<{ id: string }> };

/** How long a person's decision can be undone. An agent is told to wait this long before acting on it. */
export const UNDO_SECONDS = 10;

async function actionOr404(tx: Tx, id: string) {
  const row = (await tx.query<ActionRow>("SELECT * FROM actions WHERE id = $1 FOR UPDATE", [id])).rows[0];
  if (!row) throw new ApiError("not_found", `No action ${id} in this workspace.`);
  return row;
}

async function authorityOf(tx: Tx, caller: Caller) {
  const { rows } = await tx.query<{ action_type: string; max_amount: unknown }>("SELECT action_type, max_amount FROM authority WHERE workspace_id = $1 AND person_id = $2", [caller.workspaceId, caller.person!.id]);
  return Object.fromEntries(rows.map((r) => [r.action_type, r.max_amount === null ? null : Number(r.max_amount)]));
}

const decideBody = z
  .strictObject({
    outcome: z.enum(["approve", "reject", "change"], { error: "outcome must be approve, reject or change." }),
    reason: z.string({ error: "Every decision needs a reason." }).trim().min(1, "Every decision needs a reason.").max(500, "reason can be up to 500 characters."),
    amount: z.number({ error: "amount must be a positive integer, in cents." }).int("amount must be a positive integer, in cents.").positive("amount must be a positive integer, in cents.").max(Number.MAX_SAFE_INTEGER).optional(),
    description: z.string().trim().min(1).max(500).optional(),
  })
  .refine((b) => b.outcome === "change" || (b.amount === undefined && b.description === undefined), { message: "amount and description only apply to change.", path: ["outcome"] })
  .refine((b) => b.outcome !== "change" || b.amount !== undefined || b.description !== undefined, { message: "A change needs a new amount or a description of the new version.", path: ["amount"] });

/**
 * A person decides a waiting action. The server checks everything: who is asking, that their authority covers this
 * action at this size (the changed size, for a change), and that nobody decided first. The row lock means two people
 * deciding at once get one decision and one `already_decided`.
 */
export const decideAction = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const { id } = await ctx.params;
  const body = parse(decideBody, await readJson(req));
  const out = await asCaller(db, caller, async (tx) => {
    const action = await actionOr404(tx, id);
    if (action.status !== "waiting") throw new ApiError("already_decided", `This action is already ${action.status}.`);
    const size = body.amount ?? (action.amount === null ? null : Number(action.amount));
    if (body.outcome !== "reject" && !covers(await authorityOf(tx, caller), action.type, size)) throw new ApiError("forbidden", "Your approval authority does not cover this action at this size.");
    if (body.outcome === "reject" && !covers(await authorityOf(tx, caller), action.type, null)) throw new ApiError("forbidden", "Your approval authority does not cover this kind of action.");

    const now = new Date();
    const finalAt = new Date(now.getTime() + UNDO_SECONDS * 1000);
    const decisionId = newId("dec");
    const instead = body.outcome === "change" ? { ...(body.amount !== undefined ? { amount: body.amount } : {}), ...(body.description ? { description: body.description } : {}) } : null;
    const onBehalf = action.assigned_to === caller.person!.id ? action.assigned_for : null;
    const { hash } = await appendEvent(tx, caller, { type: "decision.made", subject: decisionId, occurredAt: now, payload: { action: id, outcome: body.outcome, decided_by: { kind: "user", id: caller.person!.id, name: caller.person!.name, on_behalf_of: onBehalf ?? undefined }, reason: body.reason, instead: instead ?? undefined, final_at: finalAt.toISOString() } });
    const decision = (
      await tx.query<DecisionRow>(
        "INSERT INTO decisions (workspace_id, mode, id, action_id, outcome, decided_by_kind, decided_by_id, on_behalf_of, reason, why, instead, decided_at, final_at, hash) VALUES ($1, $2, $3, $4, $5, 'user', $6, $7, $8, '[]'::jsonb, $9::jsonb, $10, $11, $12) RETURNING *",
        [caller.workspaceId, caller.mode, decisionId, id, body.outcome, caller.person!.id, onBehalf, body.reason, instead ? JSON.stringify(instead) : null, now, finalAt, hash],
      )
    ).rows[0]!;
    await tx.query("UPDATE actions SET status = $1, decision_id = $2, timeout_at = NULL WHERE id = $3", [body.outcome === "reject" ? "rejected" : "approved", decisionId, id]);
    return decision;
  });
  return json(formatDecision(out));
});

/** Takes a decision back in its first seconds, by the person who made it. The action waits again; both stay on the record. */
export const undoDecision = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const { id } = await ctx.params;
  const row = await asCaller(db, caller, async (tx) => {
    const d = (await tx.query<DecisionRow>("SELECT * FROM decisions WHERE id = $1", [id])).rows[0];
    if (!d) throw new ApiError("not_found", `No decision ${id} in this workspace.`);
    if (d.decided_by_kind !== "user" || d.decided_by_id !== caller.person!.id) throw new ApiError("forbidden", "Only the person who made a decision can undo it.");
    const action = await actionOr404(tx, d.action_id);
    if (action.decision_id !== id) throw new ApiError("already_decided", "This decision has already been undone or replaced.");
    if (new Date() >= new Date((d.final_at ?? d.decided_at) as string)) throw new ApiError("undo_expired", "This decision can no longer be undone.");
    const now = new Date();
    const { hash } = await appendEvent(tx, caller, { type: "decision.undone", subject: id, occurredAt: now, payload: { action: action.id, undone_by: caller.person!.id } });
    await tx.query("INSERT INTO decision_undos (workspace_id, mode, decision_id, action_id, undone_by, undone_at, hash) VALUES ($1, $2, $3, $4, $5, $6, $7)", [caller.workspaceId, caller.mode, id, action.id, caller.person!.id, now, hash]);
    const minutes = (await tx.query<{ approval_timeout_minutes: number }>("SELECT approval_timeout_minutes FROM workspace_settings WHERE workspace_id = $1", [caller.workspaceId])).rows[0]?.approval_timeout_minutes ?? 240;
    return (await tx.query<ActionRow>("UPDATE actions SET status = 'waiting', decision_id = NULL, timeout_at = $1 WHERE id = $2 RETURNING *", [new Date(now.getTime() + minutes * 60_000), action.id])).rows[0]!;
  });
  return json(formatAction(row));
});

/* ---------------------------------------------------------------- Questions to the agent */

type QuestionRow = { id: string; action_id: string; agent_id: string; question: string; asked_by: string; asked_at: unknown; answer: string | null; answered_at: unknown; mode: string };
const formatQuestion = (r: QuestionRow) => ({ id: r.id, object: "question", action: r.action_id, agent: r.agent_id, question: r.question, asked_by: r.asked_by, asked_at: new Date(r.asked_at as string).toISOString(), answer: r.answer, answered_at: r.answered_at ? new Date(r.answered_at as string).toISOString() : null, livemode: r.mode === "live" });

const askBody = z.strictObject({ question: z.string({ error: "question is required." }).trim().min(1, "question is required.").max(1000, "question can be up to 1000 characters.") });
const answerBody = z.strictObject({ answer: z.string({ error: "answer is required." }).trim().min(1, "answer is required.").max(4000, "answer can be up to 4000 characters.") });

/** A person asks the agent something before deciding. It does not stop the clock: they can still decide without an answer. */
export const askQuestion = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const { id } = await ctx.params;
  const body = parse(askBody, await readJson(req));
  const row = await asCaller(db, caller, async (tx) => {
    const action = await actionOr404(tx, id);
    if (action.status !== "waiting") throw new ApiError("already_decided", `This action is already ${action.status}.`);
    const qid = newId("qst");
    const now = new Date();
    await appendEvent(tx, caller, { type: "question.asked", subject: qid, occurredAt: now, payload: { action: id, asked_by: caller.person!.id, question: body.question } });
    return (await tx.query<QuestionRow>("INSERT INTO questions (workspace_id, mode, id, action_id, agent_id, question, asked_by, asked_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *", [caller.workspaceId, caller.mode, qid, id, action.agent_id, body.question, caller.person!.id, now])).rows[0]!;
  });
  return json(formatQuestion(row));
});

/** What an agent polls for its open questions, and what a person reads on the case. An agent's own key is enough. */
export const listQuestions = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, ["checks:write", "records:read"], "other");
  const q = new URL(req.url).searchParams;
  const open = q.get("status") === "open";
  const rows = await asCaller(db, caller, async (tx) => (await tx.query<QuestionRow>("SELECT * FROM questions WHERE ($1::text IS NULL OR agent_id = $1) AND ($2::text IS NULL OR action_id = $2) AND ($3 = false OR answer IS NULL) ORDER BY id DESC LIMIT 100", [q.get("agent"), q.get("action"), open])).rows);
  return json({ object: "list", data: rows.map(formatQuestion), has_more: false, next_cursor: null });
});

/** The agent answers, once. The answer joins the case and stays on the record, so a reviewer later sees what was known. */
export const answerQuestion = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, "checks:write", "other");
  const { id } = await ctx.params;
  const body = parse(answerBody, await readJson(req));
  const row = await asCaller(db, caller, async (tx) => {
    const q = (await tx.query<QuestionRow>("SELECT * FROM questions WHERE id = $1 FOR UPDATE", [id])).rows[0];
    if (!q) throw new ApiError("not_found", `No question ${id} in this workspace.`);
    if (q.answer !== null) throw new ApiError("already_decided", "This question has already been answered.");
    const now = new Date();
    await appendEvent(tx, caller, { type: "question.answered", subject: id, occurredAt: now, payload: { action: q.action_id, answer: body.answer, key_id: caller.keyId } });
    return (await tx.query<QuestionRow>("UPDATE questions SET answer = $1, answered_at = $2 WHERE id = $3 RETURNING *", [body.answer, now, id])).rows[0]!;
  });
  return json(formatQuestion(row));
});

/* ---------------------------------------------------------------- Delegation */

const delegationBody = z.strictObject({
  to: z.string({ error: "to is required." }).min(1),
  until: z.iso.datetime({ error: "until must be a date and time, in ISO 8601.", offset: true }),
});

export const getMe = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const me = await asCaller(db, caller, async (tx) => (await tx.query<{ id: string; name: string; email: string; delegate_to: string | null; delegate_until: unknown }>("SELECT id, name, email, delegate_to, delegate_until FROM people WHERE workspace_id = $1 AND id = $2", [caller.workspaceId, caller.person!.id])).rows[0]!);
  const authority = await asCaller(db, caller, (tx) => authorityOf(tx, caller));
  return json({ object: "person", id: me.id, name: me.name, email: me.email, authority, delegation: me.delegate_to ? { to: me.delegate_to, until: new Date(me.delegate_until as string).toISOString() } : null, livemode: caller.mode === "live" });
});

export const setDelegation = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const body = parse(delegationBody, await readJson(req));
  if (body.to === caller.person!.id) throw new ApiError("invalid_request", "You cannot delegate to yourself.", "to");
  if (new Date(body.until) <= new Date()) throw new ApiError("invalid_request", "until must be in the future.", "until");
  await asCaller(db, caller, async (tx) => {
    const target = (await tx.query("SELECT id FROM people WHERE workspace_id = $1 AND id = $2", [caller.workspaceId, body.to])).rows[0];
    if (!target) throw new ApiError("not_found", `No person ${body.to} in this workspace.`, "to");
    await tx.query("UPDATE people SET delegate_to = $1, delegate_until = $2 WHERE workspace_id = $3 AND id = $4", [body.to, body.until, caller.workspaceId, caller.person!.id]);
    await appendEvent(tx, caller, { type: "delegation.set", subject: caller.person!.id, occurredAt: new Date(), payload: { to: body.to, until: body.until } });
  });
  return json({ object: "delegation", to: body.to, until: new Date(body.until).toISOString() });
});

export const endDelegation = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  await asCaller(db, caller, async (tx) => {
    await tx.query("UPDATE people SET delegate_to = NULL, delegate_until = NULL WHERE workspace_id = $1 AND id = $2", [caller.workspaceId, caller.person!.id]);
    await appendEvent(tx, caller, { type: "delegation.ended", subject: caller.person!.id, occurredAt: new Date(), payload: {} });
  });
  return json({ object: "delegation", to: null, until: null });
});

/* ---------------------------------------------------------------- Timeouts */

const NOBODY = "No one decided in time.";

async function settleOne(tx: Tx, c: { workspaceId: string; mode: Mode }, id: string): Promise<"escalated" | "rejected" | "skipped"> {
  const caller = { ...c, keyId: "system", scopes: [] } as Caller;
  const action = (await tx.query<ActionRow & { escalated: boolean }>("SELECT * FROM actions WHERE id = $1 FOR UPDATE SKIP LOCKED", [id])).rows[0];
  // Someone decided, or another sweep took it, between the listing and now.
  if (!action || action.status !== "waiting" || !action.timeout_at || new Date(action.timeout_at as string) > new Date()) return "skipped";
  const now = new Date();
  if (!action.escalated) {
    const next = nextInChain(await loadChain(tx, caller), action.type, action.amount === null ? null : Number(action.amount), action.assigned_to);
    if (next) {
      const minutes = (await tx.query<{ approval_timeout_minutes: number }>("SELECT approval_timeout_minutes FROM workspace_settings WHERE workspace_id = $1", [c.workspaceId])).rows[0]?.approval_timeout_minutes ?? 240;
      const timeoutAt = new Date(now.getTime() + minutes * 60_000);
      await appendEvent(tx, c, { type: "action.escalated", subject: id, occurredAt: now, payload: { from: action.assigned_to, to: next, timeout_at: timeoutAt.toISOString() } });
      await tx.query("UPDATE actions SET assigned_to = $1, assigned_for = $2, timeout_at = $3, escalated = true WHERE id = $4", [next.id, next.for ?? null, timeoutAt, id]);
      return "escalated";
    }
  }
  const decisionId = newId("dec");
  const { hash } = await appendEvent(tx, c, { type: "decision.made", subject: decisionId, occurredAt: now, payload: { action: id, outcome: "reject", decided_by: { kind: "timeout" }, reason: NOBODY } });
  await tx.query("INSERT INTO decisions (workspace_id, mode, id, action_id, outcome, decided_by_kind, reason, why, decided_at, final_at, hash) VALUES ($1, $2, $3, $4, 'reject', 'timeout', $5, '[]'::jsonb, $6, $6, $7)", [c.workspaceId, c.mode, decisionId, id, NOBODY, now, hash]);
  await tx.query("UPDATE actions SET status = 'rejected', decision_id = $1, reason = $2, timeout_at = NULL WHERE id = $3", [decisionId, NOBODY, id]);
  return "rejected";
}

/**
 * Settles every action past its time: to the next able person the first time, and rejected the second, or at once if
 * there is no one left. Safe to run on any schedule, as often as you like, and from two places at once.
 */
export async function sweepTimeouts(batch = 200) {
  const db = await getDb();
  const { rows } = await db.query<{ workspace_id: string; mode: Mode; action_id: string }>("SELECT * FROM warg_due_timeouts($1)", [batch]);
  const counts = { escalated: 0, rejected: 0, skipped: 0 };
  for (const r of rows) {
    const c = { workspaceId: r.workspace_id, mode: r.mode };
    // One transaction each, so one bad row cannot hold up the rest.
    counts[await asCaller(db, c, (tx) => settleOne(tx, c, r.action_id))]++;
  }
  return { ...counts, more: rows.length === batch };
}

/** Called on a schedule, with the shared secret. Without a secret set, it refuses everyone. */
export const sweepEndpoint = endpoint(async (req: Request) => {
  const secret = process.env.WARG_CRON_SECRET;
  const { timingSafeEqual, createHash } = await import("node:crypto");
  const digest = (s: string) => createHash("sha256").update(s).digest();
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  if (!secret || !timingSafeEqual(digest(given), digest(secret))) throw new ApiError("unauthorized", "This call needs the scheduler's secret.");
  return json({ object: "sweep", ...(await sweepTimeouts()) });
});
