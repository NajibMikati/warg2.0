import { z } from "zod";
import { newId } from "@/server/core/ids";
import { builderNote, dataset, learn, sentence } from "@/server/core/learn";
import { metrics, type MetricTask } from "@/server/core/metrics";
import { MAX_RUN_DAYS, runReport, type RunCase } from "@/server/core/run";
import type { Tx } from "@/server/db/client";
import { asCaller, authenticate, PERSON_SCOPE } from "./auth";
import { parse, readJson } from "./checks";
import { ApiError, endpoint, json } from "./http";
import { appendEvent } from "./ledger";
import { asCase, loadTask, type CaseRow } from "./tasks";

/**
 * Shadow runs, and what Warg learns from them. A run is a window of real work; its report is computed from the
 * workflow's cases each time it is read (server/core/run.ts). Learned and the datasets are computed from every scored
 * case of the workflow (server/core/learn.ts). Nothing here trains a model: the datasets are the customer's to use.
 */

type IdCtx = { params: Promise<{ id: string }> };
type RunRow = { id: string; task_id: string; name: string; starts_at: unknown; ends_at: unknown; created_by: string; created_at: unknown };
/** A run reads at most this many cases. Beyond it, its figures say so. */
const MAX_RUN_CASES = 20_000;
const MAX_LEARN_CASES = 50_000;

const iso = (v: unknown) => new Date(v as string).toISOString();
const runOf = (r: RunRow) => ({ id: r.id, task_id: r.task_id, name: r.name, starts_at: iso(r.starts_at), ends_at: iso(r.ends_at), created_by: r.created_by, created_at: iso(r.created_at) });
const toRunCase = (r: CaseRow): RunCase => ({ ...asCase(r), ref: r.external_id, openedAt: r.opened_at ? iso(r.opened_at) : undefined, closedAt: r.closed_at ? iso(r.closed_at) : undefined });

async function casesIn(tx: Tx, taskId: string, from?: string, to?: string) {
  const window = from && to ? " AND opened_at >= $2 AND opened_at < $3" : "";
  const { rows } = await tx.query<CaseRow>(`SELECT * FROM cases WHERE task_id = $1${window} ORDER BY opened_at NULLS FIRST LIMIT ${from ? MAX_RUN_CASES : MAX_LEARN_CASES}`, from && to ? [taskId, from, to] : [taskId]);
  return rows.map(toRunCase);
}

async function reportOf(tx: Tx, run: ReturnType<typeof runOf>, feed: number) {
  const task = await loadTask(tx, run.task_id);
  const r = runReport(task, { startsAt: run.starts_at, endsAt: run.ends_at }, await casesIn(tx, run.task_id, run.starts_at, run.ends_at), new Date(), feed);
  return { ...run, report: r };
}

const newRun = z.strictObject({
  name: z.string().trim().min(1).max(120).optional(),
  starts_at: z.iso.datetime({ offset: true }).optional(),
  days: z.number().int().min(1).max(MAX_RUN_DAYS, `A run lasts up to ${MAX_RUN_DAYS} days.`).default(3),
});

/** A person starts a run: now, or at a set time, for one to fourteen days. Three unless asked. */
export const createRun = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, PERSON_SCOPE, "other");
  const { id } = await ctx.params;
  const input = parse(newRun, await readJson(req));
  const start = input.starts_at ? new Date(input.starts_at) : new Date();
  const end = new Date(start.getTime() + input.days * 86_400_000);
  const out = await asCaller(db, caller, async (tx) => {
    const task = await loadTask(tx, id);
    const runId = newId("run");
    const name = input.name ?? `${input.days}-day shadow run`;
    const row = (await tx.query<RunRow>("INSERT INTO shadow_runs (workspace_id, mode, id, task_id, name, starts_at, ends_at, created_by) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *", [caller.workspaceId, caller.mode, runId, task.id, name, start.toISOString(), end.toISOString(), caller.person!.id])).rows[0]!;
    await appendEvent(tx, caller, { type: "run.started", subject: runId, occurredAt: new Date(), payload: { by: caller.person!.id, task: task.id, name, starts_at: start.toISOString(), ends_at: end.toISOString(), level: task.autonomy.level } });
    return reportOf(tx, runOf(row), 50);
  });
  return json(out, 201);
});

export const listRuns = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, ["records:read", PERSON_SCOPE], "other");
  const { id } = await ctx.params;
  const data = await asCaller(db, caller, async (tx) => {
    await loadTask(tx, id);
    const rows = (await tx.query<RunRow>("SELECT * FROM shadow_runs WHERE task_id = $1 ORDER BY starts_at DESC LIMIT 50", [id])).rows;
    return Promise.all(rows.map(async (r) => {
      const { report, ...run } = await reportOf(tx, runOf(r), 0);
      return { ...run, report: { ...report, feed: [] } };
    }));
  });
  return json({ data });
});

/** One run: its status, its verdict on its own cases, each day, the cases worth reading, and its feed. */
export const getRun = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, ["records:read", PERSON_SCOPE], "other");
  const { id } = await ctx.params;
  const out = await asCaller(db, caller, async (tx) => {
    const row = (await tx.query<RunRow>("SELECT * FROM shadow_runs WHERE id = $1", [id])).rows[0];
    if (!row) throw new ApiError("not_found", `No run ${id} here.`);
    return reportOf(tx, runOf(row), 200);
  });
  return json(out);
});

/** What Warg learned on a workflow: how the agent differs from the team, a note for its builder, and dataset sizes. */
export const getLearned = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, ["records:read", PERSON_SCOPE], "other");
  const { id } = await ctx.params;
  const out = await asCaller(db, caller, async (tx) => {
    const task = await loadTask(tx, id);
    const l = learn(task, await casesIn(tx, id));
    return { ...l, differences: l.differences.map((d) => ({ ...d, sentence: sentence(d, task.fields) })), note: builderNote(task.name, l, task.fields) };
  });
  return json(out);
});

/**
 * The workflow's outcome-checked cases as newline-delimited JSON, one case per line: `team` for the team's correct work,
 * `corrections` for the agent's errors beside the team's fix. Read with `records:read`; recorded on the record.
 */
export const getDataset = endpoint(async (req: Request, ctx: IdCtx) => {
  const { db, caller } = await authenticate(req, ["records:read", PERSON_SCOPE], "other");
  const { id } = await ctx.params;
  const kind = new URL(req.url).searchParams.get("kind") ?? "team";
  if (kind !== "team" && kind !== "corrections") throw new ApiError("invalid_request", "kind must be team or corrections.", "kind");
  const rows = await asCaller(db, caller, async (tx) => {
    const task = await loadTask(tx, id);
    const out = dataset(task, await casesIn(tx, id), kind);
    await appendEvent(tx, caller, { type: "dataset.exported", subject: id, occurredAt: new Date(), payload: { by: caller.person?.id ?? caller.keyId, kind, rows: out.length } });
    return out;
  });
  return new Response(rows.map((r) => JSON.stringify(r)).join("\n") + (rows.length ? "\n" : ""), {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Content-Disposition": `attachment; filename="warg-${id}-${kind}.jsonl"` },
  });
});

/** Monitoring across every workflow, day by day, for the last 7 to 90 days (30 unless asked). */
export const getMetrics = endpoint(async (req: Request) => {
  const { db, caller } = await authenticate(req, ["records:read", PERSON_SCOPE], "other");
  const raw = Number(new URL(req.url).searchParams.get("days") ?? 30);
  if (!Number.isInteger(raw) || raw < 7 || raw > 90) throw new ApiError("invalid_request", "days must be a whole number from 7 to 90.", "days");
  const out = await asCaller(db, caller, async (tx) => {
    const tasks = (await tx.query<{ id: string; name: string; bar: string | number; fields: MetricTask["fields"] }>("SELECT id, name, bar, fields FROM tasks ORDER BY created_at")).rows.map((t) => ({ ...t, bar: Number(t.bar) }));
    const since = new Date(Date.now() - (raw + 1) * 86_400_000).toISOString();
    const rows = (await tx.query<CaseRow>(`SELECT * FROM cases WHERE opened_at >= $1 ORDER BY opened_at LIMIT ${MAX_LEARN_CASES}`, [since])).rows;
    return metrics(tasks, rows.map((r) => ({ ...toRunCase(r), taskId: r.task_id })), new Date(), raw);
  });
  return json(out);
});
