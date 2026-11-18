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

export function matches(field: GradeField, got: Value | undefined, right: Value | undefined) {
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

/** The rate is at least the lowest supported rate, nineteen times in twenty, however often the verdict is read. */
export const CONFIDENCE = 0.95;

/**
 * How much the confidence sequence's prior weighs, in cases. Its mean is the task's bar, set before any case arrives.
 * Fixed in advance like the bar itself: choosing it after seeing the data would break the guarantee. Simulated at a
 * true rate exactly at the bar, read after every case up to 3,000 (tests/grade.test.ts), it said go wrongly in under 5%
 * of runs; a fixed-sample interval read the same way did in about 30%.
 */
export const PRIOR_WEIGHT = 50;

/** Lanczos approximation of log Γ(x), accurate to about 15 digits: enough for a bound shown to one decimal place. */
const LANCZOS = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
export function logGamma(x: number): number {
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - logGamma(1 - x);
  const y = x - 1;
  let a = LANCZOS[0]!;
  for (let i = 1; i < LANCZOS.length; i++) a += LANCZOS[i]! / (y + i);
  const t = y + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (y + 0.5) * Math.log(t) - t + Math.log(a);
}
const logBeta = (a: number, b: number) => logGamma(a) + logGamma(b) - logGamma(a + b);

/**
 * The lowest success rate the evidence supports, valid at every moment it is read.
 *
 * A verdict is read again each time a case closes. A fixed-sample interval (Wilson's, say) read that way is wrong far
 * more often than it claims, because every reading is another chance to cross the bar by luck. This is a confidence
 * sequence instead (Robbins' beta-binomial mixture; Waudby-Smith and Ramdas, "Estimating means of bounded random
 * variables by betting", JRSS-B 2024): a rate q is ruled out once the mixture likelihood ratio against q reaches 1/α,
 * and by Ville's inequality that happens for a true rate, at any point in time, with probability at most α. It is
 * honest about small samples too: 99.4% on 300 cases supports about 97%, on 30,000 cases about 99.2%.
 */
export function lowerBound(right: number, total: number, bar: number, alpha = 1 - CONFIDENCE): number {
  if (total <= 0) return 0;
  const p = Math.min(1, Math.max(0, right / total));
  const a = Math.max(bar, 1e-6) * PRIOR_WEIGHT;
  const b = Math.max(1 - bar, 1e-6) * PRIOR_WEIGHT;
  const wrong = total - right;
  const mixture = logBeta(a + right, b + wrong) - logBeta(a, b);
  const threshold = Math.log(1 / alpha);
  const logRatio = (q: number) => mixture - (right * Math.log(q) + wrong * Math.log1p(-q));
  const EPS = 1e-12;
  if (p <= EPS || logRatio(EPS) < threshold) return 0;
  // The ratio falls as q rises toward the rate seen, so the bound is where it crosses the threshold.
  let lo = EPS;
  let hi = Math.min(p, 1 - EPS);
  for (let i = 0; i < 64; i++) {
    const mid = (lo + hi) / 2;
    if (logRatio(mid) >= threshold) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** Upper limit for how many more cases Warg will ever say are needed, so the search always ends. */
const MAX_CASES = 10_000_000;

/**
 * How many more graded cases, at the rate seen so far, before the lowest supported rate reaches the bar. Null when no
 * number of cases will do it, because the rate seen is not above the bar: then the AI has to get better, not be tested more.
 */
export function casesNeeded(right: number, total: number, bar: number): number | null {
  if (total > 0 && lowerBound(right, total, bar) >= bar) return 0;
  const p = total > 0 ? right / total : 0;
  if (p <= bar) return null;
  const supports = (n: number) => lowerBound(p * n, n, bar) >= bar;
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

/** What a verdict is made from: counts, which a database can add up without reading a single case. */
export type Tally = { graded: number; open: number; aiRight: number; teamRight: number; aiCaughtTeam: number; failures: { where: string; cases: number }[] };

/** The answer for one task from its counts: go, or not yet with what it would take. */
export function verdictFromTally(task: Pick<Task, "bar">, t: Tally): Verdict {
  const lower = lowerBound(t.aiRight, t.graded, task.bar);
  const go = t.graded > 0 && lower >= task.bar;
  return {
    verdict: go ? "go" : "not_yet",
    graded: t.graded,
    open: t.open,
    aiRight: t.aiRight,
    teamRight: t.teamRight,
    rate: t.graded ? t.aiRight / t.graded : 0,
    lower,
    teamRate: t.graded ? t.teamRight / t.graded : 0,
    bar: task.bar,
    needed: go ? 0 : casesNeeded(t.aiRight, t.graded, task.bar),
    failures: [...t.failures].sort((a, b) => b.cases - a.cases || a.where.localeCompare(b.where)),
    aiCaughtTeam: t.aiCaughtTeam,
  };
}

/** Every case graded and counted: what a verdict is made from. */
export function tallyOf(task: Pick<Task, "fields">, cases: Case[]): Tally {
  const t: Tally = { graded: 0, open: 0, aiRight: 0, teamRight: 0, aiCaughtTeam: 0, failures: [] };
  const fails = new Map<string, number>();
  for (const c of cases) {
    const g = gradeCase(task, c);
    if (g.status === "open") {
      t.open++;
      continue;
    }
    t.graded++;
    if (g.ai === "right") t.aiRight++;
    if (g.team === "right") t.teamRight++;
    if (g.ai === "right" && g.team === "wrong") t.aiCaughtTeam++;
    if (g.ai === "wrong" && g.where) fails.set(g.where, (fails.get(g.where) ?? 0) + 1);
  }
  t.failures = [...fails].map(([where, n]) => ({ where, cases: n }));
  return t;
}

/** The answer for one task from its cases. */
export const verdictFor = (task: Pick<Task, "bar" | "fields">, cases: Case[]): Verdict => verdictFromTally(task, tallyOf(task, cases));

/** A grade as the database keeps it on the case's row. */
export const gradeColumns = (g: Grade) =>
  g.status === "open" ? { graded: false, ai_right: null, team_right: null, ai_where: null } : { graded: true, ai_right: g.ai === "right", team_right: g.team === "right", ai_where: g.ai === "wrong" ? (g.where ?? null) : null };
