import { createHash } from "node:crypto";
import { z } from "zod";
import { gradeCase, gradeColumns, MAX_IMPORT_CASES, verdictFromTally, type Case, type GradeField, type Step, type Tally } from "@/server/core/grade";
import { newId } from "@/server/core/ids";
import type { Tx } from "@/server/db/client";
import { asCaller, authenticate, PERSON_SCOPE } from "./auth";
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
const MAX_STEPS = 100;
const MAX_CASES_SHOWN = 50;

type IdCtx = { params: Promise<{ id: string }> };

const value = z.union([z.string().max(500), z.number().finite(), z.boolean()]);
const fieldMap = z.record(z.string().min(1).max(64), value).refine((m) => Object.keys(m).length <= 40, "A step sets up to 40 fields.");
const step = z.strictObject({ action: z.string().min(1).max(64), fields: fieldMap.default({}) });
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

type TaskRow = { id: string; name: string; bar: string | number; fields: GradeField[]; created_by: string; created_at: unknown };
type CaseRow = { id: string; task_id: string; external_id: string; source: string; opened_at: unknown; closed_at: unknown; team: Step[]; ai: Step[]; outcome: Case["outcome"] | null; updated_at: unknown };

const taskOf = (r: TaskRow) => ({ id: r.id, name: r.name, bar: Number(r.bar), fields: r.fields, created_by: r.created_by, created_at: r.created_at });
const asCase = (r: CaseRow): Case => ({ id: r.id, team: r.team, ai: r.ai, outcome: r.outcome ?? undefined });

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

async function loadTask(tx: Tx, id: string) {
  const row = (await tx.query<TaskRow>("SELECT * FROM tasks WHERE id = $1", [id])).rows[0];
  if (!row) throw new ApiError("not_found", `No task ${id} here.`);
  return taskOf(row);
}

/**
 * A task's verdict, from two aggregates over the grades kept on its cases. No case's tracks are read, so this costs the
 * same for a hundred cases or a million.
 */
async function verdictOf(tx: Tx, task: ReturnType<typeof taskOf>) {
  const n = (v: unknown) => Number(v ?? 0);
  const totals = (
    await tx.query<{ graded: unknown; open: unknown; ai_right: unknown; team_right: unknown; caught: unknown }>(
      `SELECT count(*) FILTER (WHERE graded) AS graded, count(*) FILTER (WHERE NOT graded) AS open,
              count(*) FILTER (WHERE ai_right) AS ai_right, count(*) FILTER (WHERE team_right) AS team_right,
              count(*) FILTER (WHERE ai_right AND NOT team_right) AS caught
       FROM cases WHERE task_id = $1`,
      [task.id],
    )
  ).rows[0]!;
  const failures = (await tx.query<{ ai_where: string; cases: unknown }>("SELECT ai_where, count(*) AS cases FROM cases WHERE task_id = $1 AND graded AND NOT ai_right AND ai_where IS NOT NULL GROUP BY ai_where", [task.id])).rows;
  const tally: Tally = { graded: n(totals.graded), open: n(totals.open), aiRight: n(totals.ai_right), teamRight: n(totals.team_right), aiCaughtTeam: n(totals.caught), failures: failures.map((f) => ({ where: f.ai_where, cases: n(f.cases) })) };
  return verdictFromTally(task, tally);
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
    return Promise.all(tasks.map(async (t) => ({ ...t, verdict: await verdictOf(tx, t) })));
  });
  return json({ data });
});

export const getTask = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, ["records:read", PERSON_SCOPE], "other");
  const { id } = await ctx.params;
  const out = await asCaller(db, caller, async (tx) => {
    const task = await loadTask(tx, id);
    const recent = (await tx.query<CaseRow>("SELECT * FROM cases WHERE task_id = $1 ORDER BY created_at DESC LIMIT $2", [id, MAX_CASES_SHOWN])).rows;
    return { ...task, verdict: await verdictOf(tx, task), cases: recent.map((r) => caseOut(task, r)) };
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

/**
 * The tool proxy's write path. The AI's action is added to the case's AI track and answered realistically. It is never
 * sent: there is no code here, or anywhere in Warg 3.0, that forwards it.
 */
export const captureAction = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, ["checks:write", PERSON_SCOPE], "checks");
  const { id } = await ctx.params;
  const s = parse(capturedStep, await readJson(req));
  const out = await asCaller(db, caller, async (tx) => {
    const row = await loadCase(tx, id);
    // A retry of a step already captured gets the same answer, and the track does not grow.
    const seen = s.key ? (row.ai as (Step & { key?: string })[]).findIndex((x) => x.key === s.key) : -1;
    if (seen >= 0) return { case_id: id, step: seen + 1, captured: true, sent: false, replayed: true, reply: capturedReply(id, seen + 1, row.ai[seen]!) };
    if (row.ai.length >= MAX_STEPS) throw new ApiError("invalid_request", `A track holds up to ${MAX_STEPS} steps.`);
    const n = row.ai.length + 1;
    const task = await loadTask(tx, row.task_id);
    const g = graded(task, { ...asCase(row), ai: [...row.ai, s] });
    await tx.query("UPDATE cases SET ai = ai || $2::jsonb, graded = $3, ai_right = $4, team_right = $5, ai_where = $6, updated_at = now() WHERE id = $1", [id, JSON.stringify([s]), g.graded, g.ai_right, g.team_right, g.ai_where]);
    await appendEvent(tx, caller, { type: "case.action_captured", subject: id, occurredAt: new Date(), payload: { step: n, action: s.action, fields: s.fields } });
    return { case_id: id, step: n, captured: true, sent: false, reply: capturedReply(id, n, s) };
  });
  return json(out, 201);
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
    return result;
  });
  return json(out);
});
