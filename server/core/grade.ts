/**
 * Warg 3.0's engine: whether AI can take over a recurring task, answered from real cases. Pure, like decide.ts: given the
 * same cases it gives the same verdict, with no database or clock, so every rule can be tested on its own.
 *
 * A case has two tracks, the team's and the AI's, each a list of steps in one shared vocabulary of actions. The AI's
 * steps were captured and never sent. Neither track is the right answer: the outcome is, meaning what the business ended
 * up with once the case closed. A refund later reversed, a claim reopened or an access grant revoked changes the outcome,
 * and so counts against whichever side got it wrong, team or AI.
 */

/** One import holds up to this many cases. The API enforces it and the Past cases page states it. */
export const MAX_IMPORT_CASES = 5000;

export type Value = string | number | boolean;

/** One field a task is graded on. An amount matches within its tolerance, in the field's own unit (cents for money). */
export type GradeField = { name: string; kind: "exact" } | { name: string; kind: "amount"; tolerance: number };

export type Task = {
  id: string;
  name: string;
  /** The success rate the company requires, from 0 to 1. Go needs the lowest supported rate to reach it. */
  bar: number;
  fields: GradeField[];
};

/** One step of a track: an action from the shared vocabulary, such as set_reserve or grant_access, and what it set. */
export type Step = { action: string; fields: Record<string, Value> };

export type Case = {
  id: string;
  team: Step[];
  ai: Step[];
  /** What really happened once the case closed. Absent while it is open: an open case is not graded. */
  outcome?: { fields: Record<string, Value>; /** Why the final answer differs from the first one, such as "Refund reversed". */ changed?: string };
};

export type Side = "right" | "wrong";
export type Grade =
  | { status: "open" }
  | {
      status: "graded";
      ai: Side;
      team: Side;
      /** The fields each side got wrong against the outcome. */
      aiMisses: string[];
      teamMisses: string[];
      /** Where the AI went wrong: the first of its steps that set a field wrongly, or the field it never set. */
      where?: string;
    };

const isNumber = (v: Value | undefined): v is number => typeof v === "number" && Number.isFinite(v);

/** What a track decided: every field its steps set, a later step overriding an earlier one. */
export function decisionOf(steps: Step[]): Record<string, Value> {
  const out: Record<string, Value> = {};
  for (const s of steps) Object.assign(out, s.fields);
  return out;
}

function matches(field: GradeField, got: Value | undefined, right: Value | undefined) {
  if (right === undefined) return got === undefined;
  if (got === undefined) return false;
  if (field.kind === "amount") return isNumber(got) && isNumber(right) && Math.abs(got - right) <= field.tolerance;
  return got === right;
}

const missesOf = (fields: GradeField[], steps: Step[], right: Record<string, Value>) => {
  const d = decisionOf(steps);
  return fields.filter((f) => !matches(f, d[f.name], right[f.name])).map((f) => f.name);
};

/** The first AI step that set a graded field to a wrong value; otherwise the first field the AI should have set and did not. */
function whereAiWent(fields: GradeField[], ai: Step[], right: Record<string, Value>, misses: string[]) {
  const missed = new Set(misses);
  for (const s of ai) {
    for (const f of fields) {
      if (missed.has(f.name) && f.name in s.fields && !matches(f, s.fields[f.name], right[f.name])) return s.action;
    }
  }
  return misses[0] ? `missing ${misses[0]}` : undefined;
}

/** Grades one case against its outcome. Both sides are graded the same way, so a team mistake is found as surely as an AI one. */
export function gradeCase(task: Pick<Task, "fields">, c: Case): Grade {
  if (!c.outcome) return { status: "open" };
  const right = c.outcome.fields;
  const aiMisses = missesOf(task.fields, c.ai, right);
  const teamMisses = missesOf(task.fields, c.team, right);
  return {
    status: "graded",
    ai: aiMisses.length ? "wrong" : "right",
    team: teamMisses.length ? "wrong" : "right",
    aiMisses,
    teamMisses,
    where: aiMisses.length ? whereAiWent(task.fields, c.ai, right, aiMisses) : undefined,
  };
}

/** One-sided 95%: the rate is at least this, nineteen times in twenty. */
export const CONFIDENCE = 0.95;
const Z = 1.6448536269514722;

/**
 * The lowest success rate the evidence supports: the lower end of the Wilson score interval. It is honest about small
 * samples, so 99.4% on 300 cases supports about 98.2%, and the same 99.4% on 30,000 cases supports about 99.3%.
 */
export function lowerBound(right: number, total: number, z = Z): number {
  if (total <= 0) return 0;
  const p = right / total;
  const z2 = z * z;
  const centre = p + z2 / (2 * total);
  const spread = z * Math.sqrt((p * (1 - p)) / total + z2 / (4 * total * total));
  return Math.max(0, (centre - spread) / (1 + z2 / total));
}

/** Upper limit for how many more cases Warg will ever say are needed, so the search always ends. */
const MAX_CASES = 10_000_000;

/**
 * How many more graded cases, at the rate seen so far, before the lowest supported rate reaches the bar. Null when no
 * number of cases will do it, because the rate seen is not above the bar: then the AI has to get better, not be tested more.
 */
export function casesNeeded(right: number, total: number, bar: number): number | null {
  if (total > 0 && lowerBound(right, total) >= bar) return 0;
  const p = total > 0 ? right / total : 0;
  if (p <= bar) return null;
  const supports = (n: number) => lowerBound(p * n, n) >= bar;
  let hi = Math.max(total, 1);
  while (!supports(hi)) {
    hi *= 2;
    if (hi > MAX_CASES) return null;
  }
  let lo = total;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (supports(mid)) hi = mid;
    else lo = mid;
  }
  return hi - total;
}

export type Verdict = {
  verdict: "go" | "not_yet";
  /** Cases with an outcome. Open cases wait. */
  graded: number;
  open: number;
  aiRight: number;
  teamRight: number;
  /** How often the AI was right, and the lowest rate the evidence supports. */
  rate: number;
  lower: number;
  teamRate: number;
  bar: number;
  /** For not yet: more cases at this rate, or null when more cases alone will not get there. */
  needed: number | null;
  /** Where the AI fails, most often first. */
  failures: { where: string; cases: number }[];
  /** Cases the team got wrong and the AI got right: often the most useful finding. */
  aiCaughtTeam: number;
};

/** The answer for one task: go, or not yet with what it would take. */
export function verdictFor(task: Pick<Task, "bar" | "fields">, cases: Case[]): Verdict {
  let graded = 0;
  let aiRight = 0;
  let teamRight = 0;
  let aiCaughtTeam = 0;
  const fails = new Map<string, number>();
  for (const c of cases) {
    const g = gradeCase(task, c);
    if (g.status === "open") continue;
    graded++;
    if (g.ai === "right") aiRight++;
    if (g.team === "right") teamRight++;
    if (g.ai === "right" && g.team === "wrong") aiCaughtTeam++;
    if (g.ai === "wrong" && g.where) fails.set(g.where, (fails.get(g.where) ?? 0) + 1);
  }
  const lower = lowerBound(aiRight, graded);
  const go = graded > 0 && lower >= task.bar;
  return {
    verdict: go ? "go" : "not_yet",
    graded,
    open: cases.length - graded,
    aiRight,
    teamRight,
    rate: graded ? aiRight / graded : 0,
    lower,
    teamRate: graded ? teamRight / graded : 0,
    bar: task.bar,
    needed: go ? 0 : casesNeeded(aiRight, graded, task.bar),
    failures: [...fails].map(([where, n]) => ({ where, cases: n })).sort((a, b) => b.cases - a.cases || a.where.localeCompare(b.where)),
    aiCaughtTeam,
  };
}
