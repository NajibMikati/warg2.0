import { decisionOf, gradeCase, type Case, type Step, type Task, type Value } from "./grade";

/**
 * What Warg learns from watching: how the team's work differs from the agent's, on cases where the outcome says the
 * team was right. Warg trains no model. It hands the customer three things they own: the patterns, a note for whoever
 * builds the agent, and datasets of outcome-checked work to tune their own agent with. Pure, so every figure is tested.
 */

export type Difference = {
  /** The step where the agent first went wrong, and the field it got wrong there. */
  step: string;
  field: string;
  kind: "amount" | "exact";
  cases: number;
  /** For an amount: how often the agent set it higher or lower than the outcome, and by how much on average. */
  higher?: number;
  lower?: number;
  meanGap?: number;
  /** For an exact field: what the outcome was, and what the agent set instead, most common first. */
  swaps?: { expected: Value | null; got: Value | null; cases: number }[];
  /** Cases where the agent never set the field at all. */
  missing: number;
  examples: string[];
};

export type Learned = {
  /** Scored cases where the team was right and the agent was not: what there is to learn from. */
  teachable: number;
  /** Scored cases where the agent was right and the team was not. */
  teamCaught: number;
  differences: Difference[];
  /** Outcome-checked cases ready for each dataset. */
  datasets: { team: number; corrections: number };
};

const key = (step: string, field: string) => `${step}\u0000${field}`;

export function learn(task: Pick<Task, "fields">, cases: Case[]): Learned {
  const byKey = new Map<string, Difference & { gaps: number[]; swapCounts: Map<string, { expected: Value | null; got: Value | null; cases: number }> }>();
  let teachable = 0;
  let teamCaught = 0;
  let team = 0;
  for (const c of cases) {
    const g = gradeCase(task, c);
    if (g.status !== "graded") continue;
    if (g.team === "right") team++;
    if (g.ai === "right" && g.team === "wrong") teamCaught++;
    if (g.ai !== "wrong" || g.team !== "right") continue;
    teachable++;
    const agent = decisionOf(c.ai);
    const right = c.outcome!.fields;
    const step = g.where?.startsWith("missing ") ? "never set" : (g.where ?? "unknown");
    for (const name of g.aiMisses) {
      const f = task.fields.find((x) => x.name === name)!;
      const k = key(step, name);
      const d = byKey.get(k) ?? { step, field: name, kind: f.kind, cases: 0, missing: 0, examples: [] as string[], gaps: [] as number[], swapCounts: new Map() };
      d.cases++;
      if (d.examples.length < 5) d.examples.push(c.id);
      const got = agent[name];
      if (got === undefined) d.missing++;
      else if (f.kind === "amount" && typeof got === "number" && typeof right[name] === "number") d.gaps.push(got - (right[name] as number));
      else {
        const sk = `${String(right[name])}\u0000${String(got)}`;
        const s = d.swapCounts.get(sk) ?? { expected: right[name] ?? null, got: got ?? null, cases: 0 };
        s.cases++;
        d.swapCounts.set(sk, s);
      }
      byKey.set(k, d);
    }
  }
  const differences = [...byKey.values()]
    .map(({ gaps, swapCounts, ...d }) => {
      const out: Difference = { ...d };
      if (d.kind === "amount" && gaps.length) {
        out.higher = gaps.filter((x) => x > 0).length;
        out.lower = gaps.filter((x) => x < 0).length;
        out.meanGap = Math.round(gaps.reduce((a, b) => a + Math.abs(b), 0) / gaps.length);
      }
      if (swapCounts.size) out.swaps = [...swapCounts.values()].sort((a, b) => b.cases - a.cases).slice(0, 3);
      return out;
    })
    .sort((a, b) => b.cases - a.cases);
  return { teachable, teamCaught, differences, datasets: { team, corrections: teachable } };
}

const words = (s: string) => s.replace(/_/g, " ");
const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(cents / 100);
const value = (v: Value | null) => (v === null ? "nothing" : typeof v === "boolean" ? (v ? "yes" : "no") : String(v));

/** One difference in a sentence, for a person: what the agent does that the team does not. */
export function sentence(d: Difference, fields: Pick<Task, "fields">["fields"]): string {
  const amount = fields.find((x) => x.name === d.field)?.kind === "amount";
  const show = (v: Value | null) => (amount && typeof v === "number" ? money(v) : value(v));
  const at = d.step === "never set" ? "" : `At ${words(d.step)}, `;
  const n = `${d.cases} ${d.cases === 1 ? "case" : "cases"}`;
  const field = words(d.field);
  if (d.missing === d.cases) return `The agent never set ${field} where your team did (${n}).`;
  const lead = (s: string) => (at ? at + s : s.charAt(0).toUpperCase() + s.slice(1));
  if (d.kind === "amount" && d.meanGap != null) {
    const dir = (d.higher ?? 0) >= (d.lower ?? 0) ? "higher" : "lower";
    return lead(`the agent's ${field} is ${dir} than your team's by ${amount ? money(d.meanGap) : d.meanGap.toLocaleString("en-US")} on average (${n}).`);
  }
  const top = d.swaps?.[0];
  if (top && top.expected === null) return lead(`the agent set ${field} to ${show(top.got)} where your team left it unset (${n}).`);
  if (top) return lead(`the agent set ${field} to ${show(top.got)} where your team set ${show(top.expected)} (${n}).`);
  return lead(`the agent's ${field} differs from your team's (${n}).`);
}

/** A note for whoever builds the agent: each difference, and the cases that show it. Plain text, to paste anywhere. */
export function builderNote(name: string, l: Learned, fields: Pick<Task, "fields">["fields"]) {
  if (!l.differences.length) return `${name}: the agent matched the team on every scored case where the team was right. Nothing to change yet.`;
  return [
    `${name}: what the agent does differently from the team, on ${l.teachable} scored cases where the outcome shows the team was right.`,
    "",
    ...l.differences.map((d, i) => `${i + 1}. ${sentence(d, fields)} Examples: ${d.examples.join(", ")}.`),
  ].join("\n");
}

export type DatasetRow =
  | { kind: "team"; case: string; steps: Step[]; outcome: Record<string, Value> }
  | { kind: "correction"; case: string; agent: Step[]; corrected: Step[]; outcome: Record<string, Value>; first_error: string | null };

/**
 * Outcome-checked rows, one per case, as the customer's own training data. `team`: the team's steps on cases the
 * outcome shows were right. `corrections`: the agent's steps beside the team's on cases where only the team was right.
 */
export function dataset(task: Pick<Task, "fields">, cases: (Case & { ref?: string })[], kind: "team" | "corrections"): DatasetRow[] {
  const out: DatasetRow[] = [];
  for (const c of cases) {
    const g = gradeCase(task, c);
    if (g.status !== "graded" || g.team !== "right") continue;
    const team = c.team.map(({ action, fields }) => ({ action, fields }));
    if (kind === "team") out.push({ kind: "team", case: c.ref ?? c.id, steps: team, outcome: c.outcome!.fields });
    else if (g.ai === "wrong") out.push({ kind: "correction", case: c.ref ?? c.id, agent: c.ai.map(({ action, fields }) => ({ action, fields })), corrected: team, outcome: c.outcome!.fields, first_error: g.where ?? null });
  }
  return out;
}
