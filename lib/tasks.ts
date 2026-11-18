/**
 * The door to Warg 3.0's data: tasks, their cases and verdicts. Like lib/data, components never import lib/mock. The demo
 * reads Fieldstone's cases; a signed-in workspace reads its own through /v1/tasks (components/tasks/use-tasks). Either way
 * every grade and verdict comes from the same engine, server/core/grade.ts.
 */
import { demoCases, demoTasks, type DemoCase } from "./mock/tasks";
import { gradeCase, lowerBound, verdictFor, type Case, type Grade, type GradeField, type Step, type Verdict } from "@/server/core/grade";
import { answer, earned, underLimit, type Ladder, type Level, type Limit } from "@/server/core/ladder";
import { builderNote, dataset, learn, sentence, type Difference, type Learned } from "@/server/core/learn";
import { runReport, type RunReport } from "@/server/core/run";
import { NOW } from "./clock";

export type { Grade, GradeField, Step, Verdict, Ladder, Level, Limit };
export { LEVEL_NAMES, LEVELS } from "@/server/core/ladder";
export { MAX_IMPORT_CASES } from "@/server/core/grade";

export type TaskView = {
  id: string;
  name: string;
  bar: number;
  fields: GradeField[];
  verdict: Verdict;
  /** Demo only: what the task is, and where its cases and outcomes are read from. */
  noun?: string;
  reads?: { cases: string; outcomes: string };
  agent?: string;
  /** Demo only: the agent the task tests. */
  agentId?: string;
  /** Where the workflow is on the autonomy ladder, as the API sends it. */
  autonomy: Autonomy;
};

export type Autonomy = { level: Level; limit: Limit | null; changed_at: string | null; changed_by: string | null; under_limit: Verdict | null };

/** A write held for a person, as the API sends it, with the case's words added for the screen. */
export type HoldView = { id: string; task_id: string; case_id: string; step: number; action: string; fields: Step["fields"]; status: "pending" | "approved" | "rejected"; reason: string | null; decided_by: string | null; decided_at: string | null; created_at: string; ref?: string; title?: string };

export type CaseView = {
  id: string;
  taskId: string;
  ref: string;
  title?: string;
  source: "past" | "live";
  openedAt?: string;
  closedAt?: string;
  team: Step[];
  ai: Step[];
  outcome?: Case["outcome"];
  grade: Grade;
};

const byTask = new Map<string, DemoCase[]>();
for (const c of demoCases) byTask.set(c.taskId, [...(byTask.get(c.taskId) ?? []), c]);

/**
 * Where Fieldstone's workflows stand on the ladder: refunds under $200 on their own, because the cases under it are
 * proven; IT access with a person approving each grant; the other two still in shadow.
 */
const DEMO_LADDER: Record<string, Ladder & { changed_at: string; changed_by: string }> = {
  tsk_refunds: { level: "limit", limit: { field: "amount", max: 20_000 }, changed_at: "2026-10-12T14:20:00Z", changed_by: "usr_maya" },
  tsk_access: { level: "approve", limit: null, changed_at: "2026-10-09T10:05:00Z", changed_by: "usr_tom" },
};

/** A workflow's ladder with the verdict under its limit, computed by the engine from the demo's cases. */
export function demoAutonomy(taskId: string, ladder: Ladder, changed: { at: string | null; by: string | null }): Autonomy {
  const task = demoTasks.find((t) => t.id === taskId)!;
  const limit = ladder.limit ?? null;
  const under = limit ? verdictFor(task, (byTask.get(taskId) ?? []).filter((c) => underLimit(limit, c.outcome))) : null;
  return { level: ladder.level, limit, changed_at: changed.at, changed_by: changed.by, under_limit: under };
}

/** Whether the demo's evidence supports a level, with the same rule the API applies. */
export function demoEarned(taskId: string, level: Level, limit: Limit | null) {
  const task = demoTasks.find((t) => t.id === taskId)!;
  const cases = byTask.get(taskId) ?? [];
  return earned(level, verdictFor(task, cases), limit ? verdictFor(task, cases.filter((c) => underLimit(limit, c.outcome))) : null);
}

/** The demo's held writes: each open live case's latest agent step that the workflow's level would hold for a person. */
export function demoHolds(taskId: string, ladder: Ladder): HoldView[] {
  return (byTask.get(taskId) ?? [])
    .filter((c) => c.source === "live" && !c.outcome && c.ai.length)
    .map((c) => ({ c, step: c.ai[c.ai.length - 1]! }))
    .filter(({ step }) => answer(ladder, step) === "held")
    .sort((a, b) => a.c.openedAt.localeCompare(b.c.openedAt))
    .map(({ c, step }) => ({ id: `hld_${c.id.slice(4)}`, task_id: taskId, case_id: c.id, step: c.ai.length, action: step.action, fields: step.fields, status: "pending" as const, reason: null, decided_by: null, decided_at: null, created_at: c.openedAt, ref: c.ref, title: c.title }));
}

const taskViews: TaskView[] = demoTasks.map((t) => {
  const l = DEMO_LADDER[t.id];
  return { ...t, verdict: verdictFor(t, byTask.get(t.id) ?? []), autonomy: demoAutonomy(t.id, l ?? { level: "shadow" }, { at: l?.changed_at ?? null, by: l?.changed_by ?? null }) };
});

const caseView = (c: DemoCase): CaseView => {
  const task = demoTasks.find((t) => t.id === c.taskId)!;
  return { id: c.id, taskId: c.taskId, ref: c.ref, title: c.title, source: c.source, openedAt: c.openedAt, closedAt: c.closedAt, team: c.team, ai: c.ai, outcome: c.outcome, grade: gradeCase(task, c) };
};

export const listDemoTasks = () => taskViews;
export const getDemoTask = (id: string) => taskViews.find((t) => t.id === id);

/** Newest first, like the record. */
export function listDemoCases(taskId?: string): CaseView[] {
  const cases = taskId ? (byTask.get(taskId) ?? []) : demoCases;
  return [...cases].sort((a, b) => b.openedAt.localeCompare(a.openedAt)).map(caseView);
}

export function getDemoCase(id: string) {
  const c = demoCases.find((x) => x.id === id);
  return c ? caseView(c) : undefined;
}

/** How the lowest supported rate moved as cases were graded, one point a week, for the verdict's chart. */
export function demoTrend(taskId: string) {
  const task = demoTasks.find((t) => t.id === taskId);
  if (!task) return [];
  const closed = (byTask.get(taskId) ?? []).filter((c) => c.closedAt).sort((a, b) => a.closedAt!.localeCompare(b.closedAt!));
  const weeks: { week: string; lower: number; rate: number; graded: number }[] = [];
  let right = 0;
  let n = 0;
  let next = closed[0] ? weekEnd(closed[0].closedAt!) : "";
  for (const c of closed) {
    while (c.closedAt! > next) {
      if (n) weeks.push({ week: next.slice(0, 10), lower: lowerBound(right, n, task.bar), rate: right / n, graded: n });
      // The next day is always in the next week: weekEnd is the last second of a Sunday.
      next = weekEnd(new Date(Date.parse(next) + 86_400_000).toISOString());
    }
    const g = gradeCase(task, c);
    if (g.status === "graded") {
      n++;
      if (g.ai === "right") right++;
    }
  }
  if (n) weeks.push({ week: next.slice(0, 10), lower: lowerBound(right, n, task.bar), rate: right / n, graded: n });
  return weeks;
}

function weekEnd(iso: string) {
  const d = new Date(iso);
  const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + ((7 - d.getUTCDay()) % 7), 23, 59, 59));
  return end.toISOString();
}

/** Past-case imports, as the Past cases page lists them: one per task, last month's closed cases. */
export function demoImports() {
  return demoTasks.map((t) => {
    const past = (byTask.get(t.id) ?? []).filter((c) => c.source === "past");
    const verdict = verdictFor(t, past);
    return { taskId: t.id, task: t.name, from: t.reads.cases, outcomes: t.reads.outcomes, cases: past.length, first: past[0]?.openedAt, last: past.at(-1)?.openedAt, importedAt: "2026-10-02T15:10:00Z", verdict };
  });
}

/** Words for the screens. */
export const pct = (x: number, digits = 1) => `${(x * 100).toFixed(digits)}%`;
export const stepLabel = (action: string) => (action.startsWith("missing ") ? `Never set ${action.slice(8)}` : action.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()));

/** One sentence for a verdict, the way a risk team reads it. */
export function verdictSentence(t: Pick<TaskView, "verdict" | "noun" | "name">) {
  const v = t.verdict;
  const noun = t.noun ?? "case";
  if (!v.graded) return "No scored cases yet. Import last month's closed cases to get a first report.";
  const right = `The agent was right on ${v.aiRight.toLocaleString("en-US")} of ${v.graded.toLocaleString("en-US")} ${noun}s (${pct(v.rate)}).`;
  if (v.verdict === "go") return `${right} Proven accuracy is ${pct(v.lower)}, above the ${pct(v.bar, 0)} target.`;
  if (v.needed === null) return `${right} That is below the ${pct(v.bar, 0)} target. Fix the steps where it fails before testing further.`;
  return `${right} Proven accuracy is ${pct(v.lower)}, below the ${pct(v.bar, 0)} target. About ${v.needed.toLocaleString("en-US")} more cases at this rate would reach it.`;
}

/**
 * The cases the landing page opens, picked from the demo by what they show rather than by id, so they stay right as the
 * demo changes: a claim where the AI set the reserve wrong, and a refund the team got wrong that was reversed after closing.
 */
export const SHOWCASE = (() => {
  const claims = listDemoCases("tsk_claims");
  const aiWrong = claims.find((c) => c.grade.status === "graded" && c.grade.ai === "wrong" && c.grade.team === "right" && c.grade.where === "set_reserve");
  const refunds = listDemoCases("tsk_refunds");
  const reversed = refunds.find((c) => c.outcome?.changed && c.grade.status === "graded" && c.grade.ai === "right" && c.grade.team === "wrong");
  return { aiWrong: aiWrong!.id, reversed: reversed!.id };
})();

/* ------------------------------------------------------------------------------------------------ Shadow runs, Learned */

export type RunView = { id: string; task_id: string; name: string; starts_at: string; ends_at: string; created_by: string; created_at: string; report: RunReport };
export type LearnedView = Omit<Learned, "differences"> & { differences: (Difference & { sentence: string })[]; note: string };

/** Fieldstone's runs: a three-day run on each workflow this week, and the first one on refunds, done. */
const DEMO_RUNS: Omit<RunView, "report">[] = [
  { id: "run_refunds_2", task_id: "tsk_refunds", name: "3-day shadow run", starts_at: "2026-10-15T22:00:00Z", ends_at: "2026-10-18T22:00:00Z", created_by: "usr_maya", created_at: "2026-10-15T21:58:00Z" },
  { id: "run_refunds_1", task_id: "tsk_refunds", name: "First 3-day run", starts_at: "2026-10-02T13:00:00Z", ends_at: "2026-10-05T13:00:00Z", created_by: "usr_maya", created_at: "2026-10-02T12:55:00Z" },
  { id: "run_access_1", task_id: "tsk_access", name: "3-day shadow run", starts_at: "2026-10-13T13:00:00Z", ends_at: "2026-10-16T13:00:00Z", created_by: "usr_tom", created_at: "2026-10-13T12:40:00Z" },
  { id: "run_invoices_1", task_id: "tsk_invoices", name: "Week of Oct 5", starts_at: "2026-10-05T13:00:00Z", ends_at: "2026-10-12T13:00:00Z", created_by: "usr_priya", created_at: "2026-10-05T12:30:00Z" },
  { id: "run_claims_1", task_id: "tsk_claims", name: "3-day shadow run", starts_at: "2026-10-15T22:00:00Z", ends_at: "2026-10-18T22:00:00Z", created_by: "usr_maya", created_at: "2026-10-15T21:50:00Z" },
];

const demoTaskOf = (id: string) => demoTasks.find((t) => t.id === id)!;

/** A run's report, from the engine, on the demo's cases, at the demo's time. */
export function demoRunReport(run: Omit<RunView, "report">): RunView {
  return { ...run, report: runReport(demoTaskOf(run.task_id), { startsAt: run.starts_at, endsAt: run.ends_at }, byTask.get(run.task_id) ?? [], NOW) };
}
export const listDemoRuns = (taskId: string) => DEMO_RUNS.filter((r) => r.task_id === taskId).map(demoRunReport);
export const getDemoRun = (id: string) => {
  const r = DEMO_RUNS.find((x) => x.id === id);
  return r ? demoRunReport(r) : undefined;
};

export function demoLearned(taskId: string): LearnedView {
  const t = demoTaskOf(taskId);
  const l = learn(t, byTask.get(taskId) ?? []);
  return { ...l, differences: l.differences.map((d) => ({ ...d, sentence: sentence(d, t.fields) })), note: builderNote(t.name, l, t.fields) };
}

export const demoDataset = (taskId: string, kind: "team" | "corrections") => dataset(demoTaskOf(taskId), byTask.get(taskId) ?? [], kind);

/* ------------------------------------------------------------------------------------------------ Traces */

/** One span of the agent's work on a case, as recorded: a model call, a read, or an action. */
export type TraceSpan = Step & {
  kind?: "llm" | "read" | "write";
  input?: unknown;
  output?: unknown;
  ms?: number;
  model?: string;
  tokens?: { in: number; out: number };
  cost?: number;
  text?: string;
  at?: string;
  answer?: "captured" | "held" | "allowed";
};
export const spansOf = (steps: Step[]) => steps as TraceSpan[];
/** The steps that are actions: what is compared with the team and graded. Reads and model calls are trace only. */
export const actionsOf = (steps: Step[]) => spansOf(steps).filter((s) => s.kind !== "llm" && s.kind !== "read");
