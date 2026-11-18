import { gradeCase } from "./grade";
import type { MetricCase, MetricTask } from "./metrics";

/**
 * The fleet: every agent at work, read from the cases it worked. How busy it is, how often it is right beside the team,
 * what it costs, which model versions it has run on and how each did. Pure, so the demo and a signed-in workspace see
 * the same figures from the same cases.
 */

type Span = { kind?: "llm" | "read" | "write"; fields: Record<string, unknown>; model?: string; cost?: number; at?: string; ms?: number; answer?: "captured" | "held" | "allowed" };

export type Version = { model: string; first: string; last: string; cases: number; scored: number; right: number; teamRight: number; cost: number };
export type AgentActivity = {
  agent: string;
  workflows: string[];
  /** The latest moment the agent did anything on a case: its last span, or the case opening when spans carry no time. */
  lastActive: string | null;
  /** Cases opened per day over the window, oldest first. */
  daily: number[];
  /** Over the window: */
  cases: number;
  scored: number;
  right: number;
  teamRight: number;
  /** Cases the team got wrong and the agent got right. */
  caught: number;
  captured: number;
  held: number;
  allowed: number;
  cost: number;
  /** Cases in the last day. */
  today: number;
  /** Model versions it ran on, newest first. A case is counted under the model of its first model call. */
  versions: Version[];
};

const DAY = 86_400_000;

export function fleet(tasks: (MetricTask & { agent: string })[], cases: MetricCase[], now: Date, days = 14): AgentActivity[] {
  const end = now.getTime();
  const start = end - days * DAY;
  const byTask = new Map(tasks.map((t) => [t.id, t]));
  const out = new Map<string, AgentActivity & { v: Map<string, Version> }>();
  for (const t of tasks) {
    const a = out.get(t.agent) ?? { agent: t.agent, workflows: [] as string[], lastActive: null, daily: Array(days).fill(0), cases: 0, scored: 0, right: 0, teamRight: 0, caught: 0, captured: 0, held: 0, allowed: 0, cost: 0, today: 0, versions: [], v: new Map() };
    a.workflows.push(t.id);
    out.set(t.agent, a);
  }
  for (const c of cases) {
    const task = byTask.get(c.taskId);
    if (!task || !c.openedAt) continue;
    const opened = Date.parse(c.openedAt);
    if (opened > end) continue;
    const a = out.get(task.agent)!;
    const spans = c.ai as Span[];
    const last = spans.reduce<string | null>((m, s) => (s.at && (!m || s.at > m) ? s.at : m), spans.length ? c.openedAt : null);
    if (last && Date.parse(last) <= end && (!a.lastActive || last > a.lastActive)) a.lastActive = last;
    if (opened < start) continue;
    a.daily[Math.min(days - 1, Math.floor((opened - start) / DAY))]!++;
    a.cases++;
    if (end - opened < DAY) a.today++;
    let cost = 0;
    let model: string | undefined;
    for (const s of spans) {
      cost += s.cost ?? 0;
      if (s.kind === "llm" && !model && s.model) model = s.model;
      if (s.answer === "captured") a.captured++;
      else if (s.answer === "held") a.held++;
      else if (s.answer === "allowed") a.allowed++;
    }
    a.cost += cost;
    const g = gradeCase(task, c);
    const scored = g.status === "graded";
    if (scored) {
      a.scored++;
      if (g.ai === "right") a.right++;
      if (g.team === "right") a.teamRight++;
      if (g.ai === "right" && g.team === "wrong") a.caught++;
    }
    if (model) {
      const v = a.v.get(model) ?? { model, first: c.openedAt, last: c.openedAt, cases: 0, scored: 0, right: 0, teamRight: 0, cost: 0 };
      v.cases++;
      v.cost += cost;
      if (c.openedAt < v.first) v.first = c.openedAt;
      if (c.openedAt > v.last) v.last = c.openedAt;
      if (scored) {
        v.scored++;
        if (g.ai === "right") v.right++;
        if (g.team === "right") v.teamRight++;
      }
      a.v.set(model, v);
    }
  }
  return [...out.values()].map(({ v, ...a }) => ({ ...a, cost: Math.round(a.cost * 1e6) / 1e6, versions: [...v.values()].sort((x, y) => y.last.localeCompare(x.last)) }));
}
