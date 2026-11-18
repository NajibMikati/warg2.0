import { gradeCase, type Step, type Task } from "./grade";

/**
 * Monitoring across every workflow: what the agents did, how well, how fast and at what cost, day by day. Pure, so the
 * demo and the API compute the same figures from the same cases.
 */

type Span = Step & { kind?: "llm" | "read" | "write"; ms?: number; tokens?: { in: number; out: number }; cost?: number; at?: string; answer?: "captured" | "held" | "allowed" };
export type MetricCase = { id: string; taskId: string; openedAt?: string; team: Step[]; ai: Step[]; outcome?: { fields: Record<string, string | number | boolean> } };
export type MetricTask = Pick<Task, "id" | "name" | "bar" | "fields">;

export type Day = {
  date: string;
  /** That day's cases by workflow id: opened, scored, and scored with the agent right. */
  byWorkflow: Record<string, { opened: number; scored: number; right: number }>;
  scored: number;
  aiRight: number;
  aiWrong: number;
  teamWrong: number;
  teamRight: number;
  captured: number;
  held: number;
  allowed: number;
  p50: number | null;
  p95: number | null;
  tokens: number;
  cost: number;
};
export type WorkflowMetrics = { id: string; name: string; cases: number; scored: number; accuracy: number | null; teamAccuracy: number | null; costPerCase: number | null; p50: number | null; modelCalls: number };
export type Metrics = {
  days: Day[];
  /** Team beside agent on the same scored cases: the four ways a case comes out. */
  agreement: { bothRight: number; agentCaught: number; agentMissed: number; bothWrong: number; scored: number };
  totals: { cases: number; scored: number; accuracy: number | null; teamAccuracy: number | null; teamErrorsFound: number; modelCalls: number; reads: number; actions: number; tokens: number; cost: number; costPerCase: number | null; p50: number | null; p95: number | null };
  workflows: WorkflowMetrics[];
  failures: { taskId: string; step: string; cases: number }[];
};

const DAY = 86_400_000;
const pctl = (xs: number[], p: number) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(p * s.length))]!;
};
/** How long the agent took on a case: from its first span to the end of its last, or the sum of their durations. */
function duration(spans: Span[]) {
  const timed = spans.filter((s) => s.at);
  if (timed.length === spans.length && spans.length) {
    const start = Math.min(...timed.map((s) => Date.parse(s.at!)));
    const end = Math.max(...timed.map((s) => Date.parse(s.at!) + (s.ms ?? 0)));
    return end - start;
  }
  const sum = spans.reduce((n, s) => n + (s.ms ?? 0), 0);
  return sum || null;
}

/** Every case opened in the `days` days up to `now`, bucketed by the day it opened. */
export function metrics(tasks: MetricTask[], cases: MetricCase[], now: Date, days = 30): Metrics {
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) + DAY;
  const start = end - days * DAY;
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const out: Day[] = Array.from({ length: days }, (_, i) => ({ date: new Date(start + i * DAY).toISOString().slice(0, 10), byWorkflow: {}, scored: 0, aiRight: 0, aiWrong: 0, teamWrong: 0, teamRight: 0, captured: 0, held: 0, allowed: 0, p50: null, p95: null, tokens: 0, cost: 0 }));
  const dayDur: number[][] = out.map(() => []);
  const wf = new Map(tasks.map((t) => [t.id, { cases: 0, scored: 0, right: 0, teamRight: 0, cost: 0, durs: [] as number[], llm: 0 }]));
  const fails = new Map<string, number>();
  const agree = { bothRight: 0, agentCaught: 0, agentMissed: 0, bothWrong: 0, scored: 0 };
  const all: number[] = [];
  const totals = { cases: 0, scored: 0, right: 0, teamRight: 0, teamErrorsFound: 0, modelCalls: 0, reads: 0, actions: 0, tokens: 0, cost: 0 };
  for (const c of cases) {
    const task = byId.get(c.taskId);
    if (!task || !c.openedAt) continue;
    const t = Date.parse(c.openedAt);
    if (t < start || t >= end || t > now.getTime()) continue;
    const d = Math.floor((t - start) / DAY);
    const day = out[d]!;
    const w = wf.get(task.id)!;
    const b = (day.byWorkflow[task.id] ??= { opened: 0, scored: 0, right: 0 });
    b.opened++;
    totals.cases++;
    w.cases++;
    const spans = c.ai as Span[];
    for (const s of spans) {
      const kind = s.kind ?? (Object.keys(s.fields).length ? "write" : "read");
      if (kind === "llm") {
        totals.modelCalls++;
        w.llm++;
      } else if (kind === "read") totals.reads++;
      else {
        totals.actions++;
        if (s.answer === "held") day.held++;
        else if (s.answer === "allowed") day.allowed++;
        else if (s.answer === "captured") day.captured++;
      }
      const tok = s.tokens ? s.tokens.in + s.tokens.out : 0;
      day.tokens += tok;
      totals.tokens += tok;
      day.cost += s.cost ?? 0;
      totals.cost += s.cost ?? 0;
      w.cost += s.cost ?? 0;
    }
    const dur = duration(spans);
    if (dur != null) {
      dayDur[d]!.push(dur);
      w.durs.push(dur);
      all.push(dur);
    }
    const g = gradeCase(task, c);
    if (g.status !== "graded") continue;
    day.scored++;
    totals.scored++;
    w.scored++;
    b.scored++;
    if (g.ai === "right") {
      day.aiRight++;
      totals.right++;
      w.right++;
      b.right++;
    } else {
      day.aiWrong++;
      if (g.where) fails.set(`${task.id}\u0000${g.where}`, (fails.get(`${task.id}\u0000${g.where}`) ?? 0) + 1);
    }
    agree.scored++;
    if (g.ai === "right" && g.team === "right") agree.bothRight++;
    else if (g.ai === "right") agree.agentCaught++;
    else if (g.team === "right") agree.agentMissed++;
    else agree.bothWrong++;
    if (g.team === "right") day.teamRight++;
    if (g.team === "wrong") {
      day.teamWrong++;
      if (g.ai === "right") totals.teamErrorsFound++;
    } else {
      totals.teamRight++;
      w.teamRight++;
    }
  }
  out.forEach((day, i) => {
    day.p50 = pctl(dayDur[i]!, 0.5);
    day.p95 = pctl(dayDur[i]!, 0.95);
    day.cost = Math.round(day.cost * 1e6) / 1e6;
  });
  return {
    days: out,
    agreement: agree,
    totals: {
      cases: totals.cases,
      scored: totals.scored,
      accuracy: totals.scored ? totals.right / totals.scored : null,
      teamAccuracy: totals.scored ? totals.teamRight / totals.scored : null,
      teamErrorsFound: totals.teamErrorsFound,
      modelCalls: totals.modelCalls,
      reads: totals.reads,
      actions: totals.actions,
      tokens: totals.tokens,
      cost: Math.round(totals.cost * 1e6) / 1e6,
      costPerCase: totals.cases ? totals.cost / totals.cases : null,
      p50: pctl(all, 0.5),
      p95: pctl(all, 0.95),
    },
    workflows: tasks.map((t) => {
      const w = wf.get(t.id)!;
      return { id: t.id, name: t.name, cases: w.cases, scored: w.scored, accuracy: w.scored ? w.right / w.scored : null, teamAccuracy: w.scored ? w.teamRight / w.scored : null, costPerCase: w.cases ? w.cost / w.cases : null, p50: pctl(w.durs, 0.5), modelCalls: w.llm };
    }),
    failures: [...fails.entries()].map(([k, n]) => ({ taskId: k.split("\u0000")[0]!, step: k.split("\u0000")[1]!, cases: n })).sort((a, b) => b.cases - a.cases).slice(0, 8),
  };
}
