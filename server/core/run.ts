import { gradeCase, verdictFor, type Case, type Grade, type Step, type Task, type Verdict } from "./grade";

/**
 * A shadow run: a workflow's agent working real cases beside the team for a fixed window, often three days, before
 * anyone decides anything. Pure, like the engine: given the run, its cases and the time, the same report every time.
 *
 * A case belongs to a run when it was opened inside the window. The run's verdict is the engine's verdict on those
 * cases alone; its feed is every event on them up to now, newest first.
 */

export const MAX_RUN_DAYS = 14;

export type Run = { id: string; taskId: string; name: string; startsAt: string; endsAt: string; createdBy: string };
/** A case as a run reads it: the engine's case, with when it opened and closed. Steps may carry when they happened. */
export type RunCase = Case & { ref?: string; title?: string; openedAt?: string; closedAt?: string };
type TimedStep = Step & { at?: string; answer?: "captured" | "held" | "allowed"; kind?: "llm" | "read" | "write" };

export type RunStatus = "scheduled" | "running" | "done";
export type FeedEvent = {
  at: string;
  caseId: string;
  ref?: string;
  title?: string;
  kind: "opened" | "agent_step" | "outcome";
  /** For an agent step: what it tried, and how Warg answered it. */
  action?: string;
  answer?: "captured" | "held" | "allowed";
  /** For an agent step: a read, or an action. Model calls are in the case's trace, not the feed. */
  read?: boolean;
  /** For an outcome: how both sides were graded against it. */
  grade?: Grade;
};
export type RunDay = { date: string; opened: number; graded: number; aiRight: number; aiWrong: number; teamWrong: number };
export type RunReport = {
  status: RunStatus;
  /** How far through the window now is, from 0 to 1. */
  progress: number;
  /** The day of the run now falls on, and how many days it has. */
  day: number;
  days: number;
  cases: number;
  verdict: Verdict;
  byDay: RunDay[];
  /** Graded cases where either side was wrong, newest first: what a person should read. */
  disagreements: string[];
  feed: FeedEvent[];
};

const DAY = 86_400_000;
const ms = (iso: string) => Date.parse(iso);

export function statusOf(run: Pick<Run, "startsAt" | "endsAt">, now: Date): RunStatus {
  const t = now.getTime();
  return t < ms(run.startsAt) ? "scheduled" : t < ms(run.endsAt) ? "running" : "done";
}

/** When each step happened: its own time when recorded, otherwise spread evenly between opening and closing. */
function stepTimes(c: RunCase, now: Date): string[] {
  const steps = c.ai as TimedStep[];
  const from = c.openedAt ? ms(c.openedAt) : now.getTime();
  const to = c.closedAt ? ms(c.closedAt) : Math.max(from, now.getTime());
  const span = Math.min(to - from, 6 * 3_600_000);
  return steps.map((s, i) => s.at ?? new Date(from + ((i + 1) / (steps.length + 1)) * span).toISOString());
}

export function runReport(task: Pick<Task, "bar" | "fields">, run: Pick<Run, "startsAt" | "endsAt">, all: RunCase[], now: Date, feedLimit = 200): RunReport {
  const start = ms(run.startsAt);
  const end = ms(run.endsAt);
  const t = now.getTime();
  const cases = all.filter((c) => c.openedAt && ms(c.openedAt) >= start && ms(c.openedAt) < end && ms(c.openedAt) <= t);
  // Outcomes that have not arrived yet, as of now, are not known yet: a report read on day two shows day two.
  const known = cases.map((c) => (c.closedAt && ms(c.closedAt) > t ? { ...c, outcome: undefined, closedAt: undefined } : c));
  const days = Math.max(1, Math.round((end - start) / DAY));
  const byDay: RunDay[] = Array.from({ length: days }, (_, i) => ({ date: new Date(start + i * DAY).toISOString(), opened: 0, graded: 0, aiRight: 0, aiWrong: 0, teamWrong: 0 }));
  const feed: FeedEvent[] = [];
  const disagreements: { id: string; at: string }[] = [];
  for (const c of known) {
    const d = byDay[Math.min(days - 1, Math.floor((ms(c.openedAt!) - start) / DAY))]!;
    d.opened++;
    const g = gradeCase(task, c);
    if (g.status === "graded") {
      d.graded++;
      if (g.ai === "right") d.aiRight++;
      else d.aiWrong++;
      if (g.team === "wrong") d.teamWrong++;
      if (g.ai === "wrong" || g.team === "wrong") disagreements.push({ id: c.id, at: c.closedAt ?? c.openedAt! });
    }
    const base = { caseId: c.id, ref: c.ref, title: c.title };
    feed.push({ ...base, at: c.openedAt!, kind: "opened" });
    const times = stepTimes(c, now);
    (c.ai as TimedStep[]).forEach((s, i) => {
      if (s.kind === "llm" || ms(times[i]!) > t) return;
      feed.push({ ...base, at: times[i]!, kind: "agent_step", action: s.action, ...(s.kind === "read" ? { read: true } : { answer: s.answer ?? "captured" }) });
    });
    if (c.outcome && c.closedAt) feed.push({ ...base, at: c.closedAt, kind: "outcome", grade: g });
  }
  feed.sort((a, b) => b.at.localeCompare(a.at));
  const status = statusOf(run, now);
  const progress = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return {
    status,
    progress,
    day: status === "scheduled" ? 0 : Math.min(days, Math.floor((Math.min(t, end - 1) - start) / DAY) + 1),
    days,
    cases: known.length,
    verdict: verdictFor(task, known),
    byDay,
    disagreements: disagreements.sort((a, b) => b.at.localeCompare(a.at)).map((x) => x.id),
    feed: feed.slice(0, feedLimit),
  };
}
