/**
 * How a policy decides, as code: rules are checked top to bottom and the first one whose conditions all match decides.
 * If none match, the action is approved automatically. Used by the impact preview, the test box, and the rule warnings
 * in the policy editor (ADDENDUM-02 B3.26).
 */
import { conditionFields, conditionText, formatConditionValue, outcomeText } from "./policy-language";
import type { PolicyNode } from "./types";

type Condition = Extract<PolicyNode, { kind: "condition" }>;
type Outcome = Extract<PolicyNode, { kind: "outcome" }>;
export type PolicyRule = { step: number; conditions: Condition[]; outcome: Outcome };
export type Facts = Record<string, number | string | undefined>;

/** The rules in order. `step` counts outcomes from 1, as the canvas numbers them. */
export function rulesOf(nodes: PolicyNode[]): PolicyRule[] {
  const out: PolicyRule[] = [];
  let conds: Condition[] = [];
  for (const n of nodes) {
    if (n.kind === "condition") conds.push(n);
    if (n.kind === "outcome") {
      out.push({ step: out.length + 1, conditions: conds, outcome: n });
      conds = [];
    }
  }
  return out;
}

export function holds(c: Condition, facts: Facts) {
  const v = facts[c.field];
  if (v == null) return false;
  const kind = conditionFields[c.field]?.kind;
  if (kind === "text" || kind === "yesno") {
    const a = String(v).toLowerCase();
    const b = c.value.toLowerCase();
    return c.operator === "contains" ? a.includes(b) : c.operator === "not_contains" ? !a.includes(b) : c.operator === "neq" ? a !== b : a === b;
  }
  const a = Number(v);
  const b = Number(c.value);
  return { gt: a > b, gte: a >= b, lt: a < b, lte: a <= b, eq: a === b, neq: a !== b, contains: false, not_contains: false }[c.operator];
}

function factText(c: Condition, facts: Facts) {
  const v = facts[c.field];
  return `${conditionFields[c.field]?.label ?? c.field} ${formatConditionValue(c.field, String(v))} ${{ gt: "is over", gte: "is at least", lt: "is under", lte: "is at most", eq: "is", neq: "is not", contains: "contains", not_contains: "does not contain" }[c.operator]} ${formatConditionValue(c.field, c.value)}`;
}

export type Verdict = { rule?: PolicyRule; outcome: Outcome["outcome"]; text: string; why: string[] };

/** Which rule fires for these facts, and why, in plain sentences. */
export function evaluate(nodes: PolicyNode[], facts: Facts): Verdict {
  for (const r of rulesOf(nodes)) {
    if (r.conditions.every((c) => holds(c, facts))) {
      return {
        rule: r,
        outcome: r.outcome.outcome,
        text: outcomeText(r.outcome),
        why: r.conditions.length ? r.conditions.map((c) => factText(c, facts)) : ["This step has no conditions, so it matches everything that reaches it."],
      };
    }
  }
  return { outcome: "approve", text: "Approve automatically", why: ["No step matches, so the policy approves it on its own."] };
}

export type Impact = { automatic: number; safer: number; people: number; blocked: number; flagged: number; total: number };

/** What these rules would have done to a set of past actions. */
export function impactOf(nodes: PolicyNode[], facts: Facts[]): Impact {
  const out: Impact = { automatic: 0, safer: 0, people: 0, blocked: 0, flagged: 0, total: facts.length };
  for (const f of facts) {
    const v = evaluate(nodes, f).outcome;
    if (v === "approve") out.automatic++;
    else if (v === "safer") out.safer++;
    else if (v === "route") out.people++;
    else if (v === "block" || v === "block_message") out.blocked++;
    else out.flagged++;
  }
  return out;
}

const ORDER = ["gt", "gte"] as const;

/** True when every action matching `later` also matches `earlier` on this condition's field. */
function implies(later: Condition[], earlier: Condition): boolean {
  return later.some((c) => {
    if (c.field !== earlier.field) return false;
    if (c.operator === earlier.operator && c.value === earlier.value) return true;
    const a = Number(c.value);
    const b = Number(earlier.value);
    if (Number.isNaN(a) || Number.isNaN(b)) return false;
    const up = (o: string) => (ORDER as readonly string[]).includes(o);
    if (up(c.operator) && up(earlier.operator)) return earlier.operator === "gt" ? (c.operator === "gt" ? a >= b : a > b) : a >= b;
    if (!up(c.operator) && !up(earlier.operator) && ["lt", "lte"].includes(c.operator) && ["lt", "lte"].includes(earlier.operator)) return earlier.operator === "lt" ? (c.operator === "lt" ? a <= b : a < b) : a <= b;
    return false;
  });
}

export type RuleWarning = { step: number; kind: "unreachable" | "overlap"; text: string };

/** Inline warnings: a rule an earlier one always catches first, and rules that can both match with different outcomes. */
export function warningsFor(nodes: PolicyNode[], noun: string): RuleWarning[] {
  const rules = rulesOf(nodes);
  const out: RuleWarning[] = [];
  const plural = `${noun}s`;
  rules.forEach((r, i) => {
    for (const e of rules.slice(0, i)) {
      if (e.conditions.every((c) => implies(r.conditions, c))) {
        out.push({
          step: r.step,
          kind: "unreachable",
          text: `Step ${r.step} can never run. Every ${noun} where ${r.conditions.map((c) => conditionText(c).replace(/^./, (x) => x.toLowerCase())).join(" and ") || "it applies"} also matches step ${e.step}, which comes first and decides: ${outcomeText(e.outcome).toLowerCase()}. Move step ${r.step} above it.`,
        });
        return;
      }
    }
    for (const e of rules.slice(0, i)) {
      const disjoint = r.conditions.some((c) => e.conditions.some((d) => c.field === d.field && conflict(c, d)));
      // A block that comes first is meant to win, and a narrower step above a broader one is a tier: neither warns.
      const tier = e.outcome.outcome === "block" || r.conditions.every((c) => implies(e.conditions, c));
      if (!disjoint && !tier && e.outcome.outcome !== r.outcome.outcome && e.conditions.length && r.conditions.length) {
        out.push({
          step: r.step,
          kind: "overlap",
          text: `Steps ${e.step} and ${r.step} overlap: ${plural} that match both get step ${e.step}'s outcome, ${outcomeText(e.outcome).toLowerCase()}. Check that this is the order you want.`,
        });
        return;
      }
    }
  });
  return out;
}

/** True when two conditions on one field can never both hold, such as "over $500.00" and "under $100.00". */
function conflict(a: Condition, b: Condition) {
  const x = Number(a.value);
  const y = Number(b.value);
  if (Number.isNaN(x) || Number.isNaN(y)) return a.operator === "eq" && b.operator === "eq" && a.value !== b.value;
  const lower = (c: Condition, v: number) => (c.operator === "gt" || c.operator === "gte" ? v : -Infinity);
  const upper = (c: Condition, v: number) => (c.operator === "lt" || c.operator === "lte" ? v : Infinity);
  return Math.max(lower(a, x), lower(b, y)) >= Math.min(upper(a, x), upper(b, y));
}

/**
 * Where a new rule goes: above the first step that would otherwise catch every case of it, so it can run; at the
 * end when no step does. Returns the new nodes and the step number the rule now has.
 */
export function placeRule(nodes: PolicyNode[], added: PolicyNode[]): { nodes: PolicyNode[]; step: number } {
  const rule = rulesOf(added)[0];
  const existing = rulesOf(nodes);
  const catcher = rule ? existing.find((e) => e.conditions.length > 0 && e.conditions.every((c) => implies(rule.conditions, c))) : undefined;
  if (!catcher) return { nodes: [...nodes, ...added], step: existing.length + 1 };
  // The catching step starts at its first condition: count outcomes until it.
  let seen = 0;
  let at = nodes.length;
  for (let i = 0; i < nodes.length; i++) {
    if (seen === catcher.step - 1 && nodes[i]!.kind === "condition") {
      at = i;
      break;
    }
    if (nodes[i]!.kind === "outcome") seen++;
  }
  return { nodes: [...nodes.slice(0, at), ...added, ...nodes.slice(at)], step: catcher.step };
}
