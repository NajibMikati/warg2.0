import { createHash } from "node:crypto";
import { z } from "zod";
import { gradeCase, gradeColumns, MAX_IMPORT_CASES, verdictFromTally, type Case, type GradeField, type Step, type Tally } from "@/server/core/grade";
import { newId } from "@/server/core/ids";
import { answer as ladderAnswer, earned, LEVELS, stepDown, type Ladder, type Level, type Limit } from "@/server/core/ladder";
import type { Tx } from "@/server/db/client";
import { asCaller, authenticate, PERSON_SCOPE, type Caller } from "./auth";
import { parse, readJson, storable } from "./checks";
import { ApiError, endpoint, json } from "./http";
import { appendEvent } from "./ledger";

/**
 * Warg 3.0's API: tasks, their cases, and the verdict. Nothing here reaches a customer or a live system. The AI's actions
 * arrive at /v1/cases/{id}/actions, are recorded on the case's AI track, and are answered with a realistic reply marked
 * as captured. Warg never forwards them anywhere.
 */

export { MAX_IMPORT_CASES };
const MAX_BODY = 8 * 1024 * 1024;
/** A track holds up to this many steps, reads and model calls included. */
const MAX_STEPS = 500;
/** One span's input or output, as JSON, is cut to this many characters. */
const MAX_SPAN_JSON = 16 * 1024;
const MAX_CASES_SHOWN = 50;

type IdCtx = { params: Promise<{ id: string }> };

const value = z.union([z.string().max(500), z.number().finite(), z.boolean()]);
const fieldMap = z.record(z.string().min(1).max(64), value).refine((m) => Object.keys(m).length <= 40, "A step sets up to 40 fields.");
/**
 * What the agent did around a step, so its work can be read as a trace: what kind of step it was, what went in and out,
 * how long it took, and for a model call, which model and how many tokens. None of it is graded: only `fields` are.
 */
const spanJson = z.unknown().refine((v) => JSON.stringify(v ?? null).length <= MAX_SPAN_JSON, `A span's input or output is up to ${MAX_SPAN_JSON / 1024} KB of JSON.`);
const spanExtras = {
  kind: z.enum(["llm", "read", "write"]).optional(),
  input: spanJson.optional(),
  output: spanJson.optional(),
  ms: z.number().finite().min(0).max(86_400_000).optional(),
  model: z.string().min(1).max(80).optional(),
  tokens: z.strictObject({ in: z.number().int().min(0), out: z.number().int().min(0) }).optional(),
  cost: z.number().finite().min(0).max(10_000).optional(),
  text: z.string().max(4000).optional(),
};
const step = z.strictObject({ action: z.string().min(1).max(64), fields: fieldMap.default({}), ...spanExtras });
/** A captured step may carry the caller's key for it, so a retry after a timeout is recorded once. */
const capturedStep = step.extend({ key: z.string().min(1).max(128).optional() });
const track = z.array(step).max(MAX_STEPS, `A track holds up to ${MAX_STEPS} steps.`);
const outcome = z.strictObject({ fields: fieldMap, changed: z.string().min(1).max(200).optional() });

const gradeField = z.discriminatedUnion("kind", [
  z.strictObject({ name: z.string().min(1).max(64), kind: z.literal("exact") }),
  z.strictObject({ name: z.string().min(1).max(64), kind: z.literal("amount"), tolerance: z.number().finite().min(0) }),
]);
const newTask = z.strictObject({
  name: z.string().trim().min(1, "name is required.").max(120),
  bar: z.number().gt(0, "bar is a rate between 0 and 1, such as 0.97.").lt(1, "bar is a rate between 0 and 1, such as 0.97."),
  fields: z.array(gradeField).min(1, "A task is graded on at least one field.").max(20),
});
const newCase = z.strictObject({
  id: z.string().min(1).max(128),
  opened_at: z.iso.datetime({ offset: true }).optional(),
  closed_at: z.iso.datetime({ offset: true }).optional(),
  team: track.default([]),
  ai: track.default([]),
  outcome: outcome.optional(),
});
const importBody = z.strictObject({
  source: z.enum(["past", "live"]).default("past"),
  cases: z.array(newCase).min(1, "There are no cases to import.").max(MAX_IMPORT_CASES, `One import holds up to ${MAX_IMPORT_CASES} cases. Split the file.`),
});

type TaskRow = {
  id: string;
  name: string;
  bar: string | number;
  fields: GradeField[];
  created_by: string;
  created_at: unknown;
  autonomy: Level;
  limit_field: string | null;
  limit_max: string | number | null;
  autonomy_changed_at: unknown;
  autonomy_changed_by: string | null;
};
export type CaseRow = { id: string; task_id: string; external_id: string; source: string; opened_at: unknown; closed_at: unknown; team: Step[]; ai: Step[]; outcome: Case["outcome"] | null; updated_at: unknown };

const taskOf = (r: TaskRow) => ({
  id: r.id,
  name: r.name,
  bar: Number(r.bar),
  fields: r.fields,
  created_by: r.created_by,
  created_at: r.created_at,
  autonomy: {
    level: r.autonomy ?? "shadow",
    limit: r.limit_field != null && r.limit_max != null ? { field: r.limit_field, max: Number(r.limit_max) } : null,
    changed_at: r.autonomy_changed_at ?? null,
    changed_by: r.autonomy_changed_by ?? null,
  },
});
type TaskOut = ReturnType<typeof taskOf>;
const ladderOf = (t: TaskOut): Ladder => ({ level: t.autonomy.level, limit: t.autonomy.limit });
export const asCase = (r: CaseRow): Case => ({ id: r.id, team: r.team, ai: r.ai, outcome: r.outcome ?? undefined });

async function readBody(req: Request) {
  const text = await req.text();
  if (text.length > MAX_BODY) throw new ApiError("invalid_request", `One import holds up to ${MAX_IMPORT_CASES} cases. Split the file.`);
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new ApiError("invalid_request", "The request body must be valid JSON.");
  }
  if (!storable(raw)) throw new ApiError("invalid_request", "The body contains text that cannot be stored.");
  return raw;
}

export async function loadTask(tx: Tx, id: string, lock = false) {
  const row = (await tx.query<TaskRow>(`SELECT * FROM tasks WHERE id = $1${lock ? " FOR UPDATE" : ""}`, [id])).rows[0];
  if (!row) throw new ApiError("not_found", `No task ${id} here.`);
  return taskOf(row);
}

/**
 * A task's verdict, from two aggregates over the grades kept on its cases. No case's tracks are read, so this costs the
 * same for a hundred cases or a million.
 */
async function verdictOf(tx: Tx, task: Pick<TaskOut, "id" | "bar">, limit?: Limit | null) {
  const n = (v: unknown) => Number(v ?? 0);
  // Under a limit: the cases whose outcome sets the limited field to a number at or under it. The same rule as
  // server/core/ladder.ts's underLimit, in SQL, so the verdict stays one aggregate.
  const under = limit ? " AND jsonb_typeof(outcome->'fields'->$2) = 'number' AND (outcome->'fields'->>$2)::numeric <= $3" : "";
  const args = limit ? [task.id, limit.field, limit.max] : [task.id];
  const totals = (
    await tx.query<{ graded: unknown; open: unknown; ai_right: unknown; team_right: unknown; caught: unknown }>(
      `SELECT count(*) FILTER (WHERE graded) AS graded, count(*) FILTER (WHERE NOT graded) AS open,
              count(*) FILTER (WHERE ai_right) AS ai_right, count(*) FILTER (WHERE team_right) AS team_right,
              count(*) FILTER (WHERE ai_right AND NOT team_right) AS caught
       FROM cases WHERE task_id = $1${under}`,
      args,
    )
  ).rows[0]!;
  const failures = (await tx.query<{ ai_where: string; cases: unknown }>(`SELECT ai_where, count(*) AS cases FROM cases WHERE task_id = $1 AND graded AND NOT ai_right AND ai_where IS NOT NULL${under} GROUP BY ai_where`, args)).rows;
  const tally: Tally = { graded: n(totals.graded), open: n(totals.open), aiRight: n(totals.ai_right), teamRight: n(totals.team_right), aiCaughtTeam: n(totals.caught), failures: failures.map((f) => ({ where: f.ai_where, cases: n(f.cases) })) };
  return verdictFromTally(task, tally);
}

/** A workflow as the API shows it: its verdict, and, when it has a limit, the verdict on the cases under it. */
export async function withVerdicts(tx: Tx, task: TaskOut) {
  const verdict = await verdictOf(tx, task);
  const under = task.autonomy.limit ? await verdictOf(tx, task, task.autonomy.limit) : null;
  return { ...task, verdict, autonomy: { ...task.autonomy, under_limit: under } };
}

/**
 * After any change to a workflow's grades: a level the evidence no longer supports steps down to Approve each, on the
 * record, as `autonomy.stepped_down`. Called inside the same transaction as the change, so the two cannot disagree.
 */
async function holdTheLadder(tx: Tx, caller: Pick<Caller, "workspaceId" | "mode">, taskId: string) {
  const task = await loadTask(tx, taskId, true);
  if (task.autonomy.level === "shadow" || task.autonomy.level === "approve") return;
  const whole = await verdictOf(tx, task);
  const under = task.autonomy.limit ? await verdictOf(tx, task, task.autonomy.limit) : null;
  const next = stepDown(ladderOf(task), whole, under);
  if (!next) return;
  await tx.query("UPDATE tasks SET autonomy = $2, autonomy_changed_at = now(), autonomy_changed_by = 'warg' WHERE id = $1", [taskId, next.level]);
  const reason = earned(task.autonomy.level, whole, under);
  await appendEvent(tx, caller, { type: "autonomy.stepped_down", subject: taskId, occurredAt: new Date(), payload: { from: task.autonomy.level, to: next.level, limit: task.autonomy.limit, reason: reason.ok ? null : reason.reason, lower: (under ?? whole).lower, bar: task.bar } });
}

/** The grade columns for a case, as one row of the update or insert that changed it. */
const graded = (task: Pick<ReturnType<typeof taskOf>, "fields">, c: Case) => gradeColumns(gradeCase(task, c));

export const createTask = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const input = parse(newTask, await readJson(req));
  const names = input.fields.map((f) => f.name);
  if (new Set(names).size !== names.length) throw new ApiError("invalid_request", "Each field is listed once.", "fields");
  const task = await asCaller(db, caller, async (tx) => {
    const id = newId("tsk");
    await tx.query("INSERT INTO tasks (workspace_id, mode, id, name, bar, fields, created_by) VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)", [caller.workspaceId, caller.mode, id, input.name, input.bar, JSON.stringify(input.fields), caller.person!.id]);
    await appendEvent(tx, caller, { type: "task.created", subject: id, occurredAt: new Date(), payload: { changed_by: caller.person!.id, name: input.name, bar: input.bar, fields: input.fields } });
    return loadTask(tx, id);
  });
  return json(task, 201);
});

export const listTasks = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, ["records:read", PERSON_SCOPE], "other");
  const data = await asCaller(db, caller, async (tx) => {
    const tasks = (await tx.query<TaskRow>("SELECT * FROM tasks ORDER BY created_at")).rows.map(taskOf);
    return Promise.all(tasks.map((t) => withVerdicts(tx, t)));
  });
  return json({ data });
});

export const getTask = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, ["records:read", PERSON_SCOPE], "other");
  const { id } = await ctx.params;
  const out = await asCaller(db, caller, async (tx) => {
    const task = await loadTask(tx, id);
    const recent = (await tx.query<CaseRow>("SELECT * FROM cases WHERE task_id = $1 ORDER BY created_at DESC LIMIT $2", [id, MAX_CASES_SHOWN])).rows;
    return { ...(await withVerdicts(tx, task)), cases: recent.map((r) => caseOut(task, r)) };
  });
  return json(out);
});

const caseOut = (task: Pick<ReturnType<typeof taskOf>, "fields">, r: CaseRow) => ({
  id: r.id,
  task_id: r.task_id,
  external_id: r.external_id,
  source: r.source,
  opened_at: r.opened_at,
  closed_at: r.closed_at,
  team: r.team,
  ai: r.ai,
  outcome: r.outcome,
  grade: gradeCase(task, asCase(r)),
});

/**
 * Imports cases into a task: last month's closed cases, with their outcomes already known, or live cases still open. The
 * same case, by its id in the company's system, is never imported twice; a repeat is counted and skipped.
 */
export const importCases = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, ["checks:write", PERSON_SCOPE], "other");
  const { id } = await ctx.params;
  const input = parse(importBody, await readBody(req));
  const out = await asCaller(db, caller, async (tx) => {
    const task = await loadTask(tx, id);
    const ids = input.cases.map(() => newId("cas"));
    const grades = input.cases.map((c) => graded(task, { id: c.id, team: c.team, ai: c.ai, outcome: c.outcome }));
    const { rows } = await tx.query<{ id: string }>(
      `INSERT INTO cases (workspace_id, mode, id, task_id, external_id, source, opened_at, closed_at, team, ai, outcome, graded, ai_right, team_right, ai_where)
       SELECT $1, $2, cid, $3, ext, $4, op, cl, tm::jsonb, ai::jsonb, oc::jsonb, g, ar, tr, wh
       FROM unnest($5::text[], $6::text[], $7::timestamptz[], $8::timestamptz[], $9::text[], $10::text[], $11::text[], $12::boolean[], $13::boolean[], $14::boolean[], $15::text[]) AS t(cid, ext, op, cl, tm, ai, oc, g, ar, tr, wh)
       ON CONFLICT (workspace_id, mode, task_id, external_id) DO NOTHING
       RETURNING id`,
      [
        caller.workspaceId,
        caller.mode,
        task.id,
        input.source,
        ids,
        input.cases.map((c) => c.id),
        input.cases.map((c) => c.opened_at ?? null),
        input.cases.map((c) => c.closed_at ?? null),
        input.cases.map((c) => JSON.stringify(c.team)),
        input.cases.map((c) => JSON.stringify(c.ai)),
        input.cases.map((c) => (c.outcome ? JSON.stringify(c.outcome) : null)),
        grades.map((g) => g.graded),
        grades.map((g) => g.ai_right),
        grades.map((g) => g.team_right),
        grades.map((g) => g.ai_where),
      ],
    );
    const imported = rows.length;
    await appendEvent(tx, caller, { type: "cases.imported", subject: task.id, occurredAt: new Date(), payload: { by: caller.person?.id ?? caller.keyId, source: input.source, imported, skipped: input.cases.length - imported } });
    if (imported) await holdTheLadder(tx, caller, task.id);
    return { task_id: task.id, imported, skipped: input.cases.length - imported, verdict: await verdictOf(tx, task) };
  });
  return json(out, 201);
});

async function loadCase(tx: Tx, id: string) {
  const row = (await tx.query<CaseRow>("SELECT * FROM cases WHERE id = $1 FOR UPDATE", [id])).rows[0];
  if (!row) throw new ApiError("not_found", `No case ${id} here.`);
  return row;
}

export const getCase = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, ["records:read", PERSON_SCOPE], "other");
  const { id } = await ctx.params;
  const out = await asCaller(db, caller, async (tx) => {
    const row = (await tx.query<CaseRow>("SELECT * FROM cases WHERE id = $1", [id])).rows[0];
    if (!row) throw new ApiError("not_found", `No case ${id} here.`);
    return caseOut(await loadTask(tx, row.task_id), row);
  });
  return json(out);
});

/** A reply as the real system would give it, so the AI carries on as it would live. Marked, so nobody mistakes it. */
export function capturedReply(caseId: string, n: number, s: Step) {
  const ref = createHash("sha256").update(`${caseId}:${n}:${s.action}`).digest("hex").slice(0, 16);
  return { id: `${s.action}_${ref}`, status: "succeeded", ...s.fields };
}

type StoredStep = Step & { key?: string; answer?: "captured" | "allowed" | "held"; hold?: string; at?: string; kind?: "llm" | "read" | "write"; input?: unknown; output?: unknown; ms?: number; model?: string; tokens?: { in: number; out: number }; cost?: number; text?: string };
type HoldRow = { id: string; task_id: string; case_id: string; step_no: number; step: Step; status: "pending" | "approved" | "rejected"; reason: string | null; decided_by: string | null; decided_at: unknown; created_at: unknown };
const holdOut = (h: HoldRow) => ({ id: h.id, task_id: h.task_id, case_id: h.case_id, step: h.step_no, action: h.step.action, fields: h.step.fields, status: h.status, reason: h.reason, decided_by: h.decided_by, decided_at: h.decided_at, created_at: h.created_at });

/** What the agent is told about one write, the same on a retry as the first time. */
export type StepAnswer = { case_id: string; step: number; answer: "captured" | "allowed" | "held"; sent: false; captured: boolean; replayed?: boolean; recorded?: boolean; reply?: ReturnType<typeof capturedReply>; hold?: ReturnType<typeof holdOut> | null };
async function answerOut(tx: Tx, caseId: string, n: number, s: StoredStep): Promise<StepAnswer> {
  const base = { case_id: caseId, step: n, answer: s.answer ?? "captured", sent: false as const, captured: (s.answer ?? "captured") === "captured" };
  if (base.answer === "captured") return { ...base, reply: capturedReply(caseId, n, s) };
  if (base.answer === "held" && s.hold) {
    const h = (await tx.query<HoldRow>("SELECT * FROM holds WHERE id = $1", [s.hold])).rows[0];
    return { ...base, hold: h ? holdOut(h) : null };
  }
  return base;
}

/**
 * The tool proxy's write path. The agent's action is added to the case's agent track and answered by the workflow's
 * level on the autonomy ladder (server/core/ladder.ts): captured with a realistic reply and never sent (shadow), held for
 * a person, or allowed. Warg itself never sends anything: an allowed action is carried out by the agent's own tool.
 */
export const captureAction = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, ["checks:write", PERSON_SCOPE], "checks");
  const { id } = await ctx.params;
  const s = parse(capturedStep, await readJson(req));
  const out = await asCaller(db, caller, (tx) => recordStep(tx, caller, id, s));
  return json(out, 201);
});

/**
 * One step the agent tried, recorded on the case's agent track and answered by the workflow's level. Shared by the API
 * and the MCP proxy, so both answer the same way. A step with a key already recorded gets the same answer again.
 */
export async function recordStep(tx: Tx, caller: Caller, caseId: string, s: StoredStep): Promise<StepAnswer> {
  const row = await loadCase(tx, caseId);
  const track = row.ai as StoredStep[];
  const seen = s.key ? track.findIndex((x) => x.key === s.key) : -1;
  if (seen >= 0) return { ...(await answerOut(tx, caseId, seen + 1, track[seen]!)), replayed: true };
  if (track.length >= MAX_STEPS) throw new ApiError("invalid_request", `A track holds up to ${MAX_STEPS} steps.`);
  const n = track.length + 1;
  // A read or a model call is part of the trace, not an action: recorded as it is, with nothing to grade or hold. Its
  // fields move into its input, so a read can never change what the agent decided.
  if (s.kind === "read" || s.kind === "llm") {
    const span: StoredStep = { ...s, fields: {}, input: s.input ?? (Object.keys(s.fields).length ? s.fields : undefined), at: new Date().toISOString() };
    await tx.query("UPDATE cases SET ai = ai || $2::jsonb, updated_at = now() WHERE id = $1", [caseId, JSON.stringify([span])]);
    return { case_id: caseId, step: n, answer: "allowed", sent: false, captured: false, recorded: true };
  }
  const task = await loadTask(tx, row.task_id);
  const given = ladderAnswer(ladderOf(task), s);
  const stored: StoredStep = { ...s, kind: "write", input: s.input ?? s.fields, answer: given, at: new Date().toISOString() };
  // In shadow, what the agent was told is part of its trace: the reply it carried on with.
  if (given === "captured") stored.output = capturedReply(caseId, n, s);
  if (given === "held") {
    stored.hold = newId("hld");
    await tx.query("INSERT INTO holds (workspace_id, mode, id, task_id, case_id, step_no, step) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)", [caller.workspaceId, caller.mode, stored.hold, task.id, caseId, n, JSON.stringify({ action: s.action, fields: s.fields })]);
  }
  const g = graded(task, { ...asCase(row), ai: [...row.ai, s] });
  await tx.query("UPDATE cases SET ai = ai || $2::jsonb, graded = $3, ai_right = $4, team_right = $5, ai_where = $6, updated_at = now() WHERE id = $1", [caseId, JSON.stringify([stored]), g.graded, g.ai_right, g.team_right, g.ai_where]);
  await appendEvent(tx, caller, { type: "case.action_captured", subject: caseId, occurredAt: new Date(), payload: { step: n, action: s.action, fields: s.fields, answer: given, level: task.autonomy.level, hold: stored.hold ?? null } });
  if (g.graded) await holdTheLadder(tx, caller, task.id);
  return answerOut(tx, caseId, n, stored);
}

const autonomyBody = z.strictObject({
  level: z.enum(LEVELS, { error: `level must be one of ${LEVELS.join(", ")}.` }),
  limit: z.strictObject({ field: z.string().min(1).max(64), max: z.number().finite().min(0, "max must be zero or more.") }).optional(),
});

/**
 * A person moves a workflow on the ladder. Up is refused, with what is missing, unless the evidence supports it now;
 * down is always allowed. The change and the verdict behind it go on the record.
 */
export const setAutonomy = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const { id } = await ctx.params;
  const input = parse(autonomyBody, await readJson(req));
  if (input.level === "limit" && !input.limit) throw new ApiError("invalid_request", "Under a limit needs a limit: a scored field and its most.", "limit");
  const out = await asCaller(db, caller, async (tx) => {
    const task = await loadTask(tx, id, true);
    const limit = input.level === "limit" ? input.limit! : (input.limit ?? task.autonomy.limit);
    if (limit) {
      const f = task.fields.find((x) => x.name === limit.field);
      if (!f) throw new ApiError("invalid_request", `${limit.field} is not a field this workflow is scored on.`, "limit.field");
    }
    const whole = await verdictOf(tx, task);
    const under = limit ? await verdictOf(tx, task, limit) : null;
    const ok = earned(input.level, whole, under);
    if (!ok.ok) throw new ApiError("not_earned", ok.reason, "level");
    await tx.query("UPDATE tasks SET autonomy = $2, limit_field = $3, limit_max = $4, autonomy_changed_at = now(), autonomy_changed_by = $5 WHERE id = $1", [id, input.level, limit?.field ?? null, limit?.max ?? null, caller.person!.id]);
    await appendEvent(tx, caller, { type: "autonomy.changed", subject: id, occurredAt: new Date(), payload: { by: caller.person!.id, from: task.autonomy.level, to: input.level, limit: limit ?? null, lower: (input.level === "limit" ? under : whole)?.lower ?? null, bar: task.bar } });
    return withVerdicts(tx, await loadTask(tx, id));
  });
  return json(out);
});

/** The writes waiting for a person on one workflow, oldest first, and the latest decided. */
export const listHolds = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, ["records:read", PERSON_SCOPE], "other");
  const { id } = await ctx.params;
  const data = await asCaller(db, caller, async (tx) => {
    await loadTask(tx, id);
    const waiting = (await tx.query<HoldRow>("SELECT * FROM holds WHERE task_id = $1 AND status = 'pending' ORDER BY created_at LIMIT 200", [id])).rows;
    const decided = (await tx.query<HoldRow>("SELECT * FROM holds WHERE task_id = $1 AND status <> 'pending' ORDER BY decided_at DESC LIMIT 50", [id])).rows;
    return [...waiting, ...decided].map(holdOut);
  });
  return json({ data });
});

/** One held write. The agent reads this while it waits. */
export const getHold = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, ["checks:write", "records:read", PERSON_SCOPE], "other");
  const { id } = await ctx.params;
  const out = await asCaller(db, caller, async (tx) => {
    const h = (await tx.query<HoldRow>("SELECT * FROM holds WHERE id = $1", [id])).rows[0];
    if (!h) throw new ApiError("not_found", `No hold ${id} here.`);
    return holdOut(h);
  });
  return json(out);
});

const holdDecision = z.strictObject({ decision: z.enum(["approve", "reject"], { error: "decision must be approve or reject." }), reason: z.string().trim().min(1).max(500).optional() });

/** A person approves or rejects a held write. Once: a second decision gets `409 already_decided`. */
export const decideHold = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const { id } = await ctx.params;
  const input = parse(holdDecision, await readJson(req));
  const out = await asCaller(db, caller, async (tx) => {
    const h = (await tx.query<HoldRow>("SELECT * FROM holds WHERE id = $1 FOR UPDATE", [id])).rows[0];
    if (!h) throw new ApiError("not_found", `No hold ${id} here.`);
    if (h.status !== "pending") throw new ApiError("already_decided", `This was already ${h.status}.`);
    const status = input.decision === "approve" ? "approved" : "rejected";
    const row = (await tx.query<HoldRow>("UPDATE holds SET status = $2, reason = $3, decided_by = $4, decided_at = now() WHERE id = $1 RETURNING *", [id, status, input.reason ?? null, caller.person!.id])).rows[0]!;
    await appendEvent(tx, caller, { type: "hold.decided", subject: id, occurredAt: new Date(), payload: { by: caller.person!.id, case: h.case_id, step: h.step_no, status, reason: input.reason ?? null } });
    return holdOut(row);
  });
  return json(out);
});

/**
 * The outcome reader's write: what the business ended up with. A later outcome replaces an earlier one, so a reopened
 * case or a reversed refund changes the grade at once. Both outcomes stay on the record.
 */
export const setOutcome = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, ["checks:write", PERSON_SCOPE], "other");
  const { id } = await ctx.params;
  const o = parse(outcome, await readJson(req));
  const out = await asCaller(db, caller, async (tx) => {
    const row = await loadCase(tx, id);
    const task = await loadTask(tx, row.task_id);
    const before = gradeCase(task, asCase(row));
    const g = graded(task, { ...asCase(row), outcome: o });
    const updated = (await tx.query<CaseRow>("UPDATE cases SET outcome = $2::jsonb, closed_at = coalesce(closed_at, now()), graded = $3, ai_right = $4, team_right = $5, ai_where = $6, updated_at = now() WHERE id = $1 RETURNING *", [id, JSON.stringify(o), g.graded, g.ai_right, g.team_right, g.ai_where])).rows[0]!;
    const result = caseOut(task, updated);
    await appendEvent(tx, caller, { type: "case.outcome", subject: id, occurredAt: new Date(), payload: { by: caller.person?.id ?? caller.keyId, outcome: o, before: before.status === "graded" ? { ai: before.ai, team: before.team } : null, after: result.grade.status === "graded" ? { ai: result.grade.ai, team: result.grade.team } : null } });
    await holdTheLadder(tx, caller, task.id);
    return result;
  });
  return json(out);
});

const teamBody = z.strictObject({
  fields: fieldMap,
  action: z.string().min(1).max(64).optional(),
  note: z.string().trim().min(1).max(1000).optional(),
});

/**
 * A person logs what they did on a case, in Warg: the decision, in the workflow's own fields. It becomes the case's team
 * track, step by step, with who and when, so the agent is compared with the work people really do. Only a signed-in
 * person can log work: an API key speaks for a system, not for someone on the team.
 */
export const logTeamWork = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const { id } = await ctx.params;
  const input = parse(teamBody, await readJson(req));
  const out = await asCaller(db, caller, async (tx) => {
    const row = await loadCase(tx, id);
    const task = await loadTask(tx, row.task_id);
    if (row.team.length >= MAX_STEPS) throw new ApiError("invalid_request", `A track holds up to ${MAX_STEPS} steps.`);
    const unknown = Object.keys(input.fields).filter((k) => !task.fields.some((f) => f.name === k));
    if (unknown.length) throw new ApiError("invalid_request", `${unknown[0]} is not a field this workflow is scored on.`, "fields");
    const s = { action: input.action ?? "decide", fields: input.fields, by: caller.person!.id, at: new Date().toISOString(), ...(input.note ? { note: input.note } : {}) };
    const g = graded(task, { ...asCase(row), team: [...row.team, s] });
    const updated = (await tx.query<CaseRow>("UPDATE cases SET team = team || $2::jsonb, graded = $3, ai_right = $4, team_right = $5, ai_where = $6, updated_at = now() WHERE id = $1 RETURNING *", [id, JSON.stringify([s]), g.graded, g.ai_right, g.team_right, g.ai_where])).rows[0]!;
    await appendEvent(tx, caller, { type: "case.team_logged", subject: id, occurredAt: new Date(), payload: { by: caller.person!.id, action: s.action, fields: input.fields, note: input.note ?? null } });
    if (g.graded) await holdTheLadder(tx, caller, task.id);
    return caseOut(task, updated);
  });
  return json(out, 201);
});
