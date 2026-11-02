import { conditionFields } from "@/lib/policy-language";
import { evaluate, holds, rulesOf, type Facts } from "@/lib/policy-eval";
import type { PolicyNode } from "@/lib/types";

/**
 * How Warg answers an action. Pure: given the same inputs it gives the same answer, with no database or clock, so every
 * rule can be tested on its own. The product's own evaluator (lib/policy-eval) decides what a policy says, so the
 * preview in the editor and the real decision cannot disagree. This file adds what a real decision must also get right:
 * limits, who decides, and one rule above the others: when Warg cannot be sure, it never approves.
 */

export const MONEY_ACTIONS = ["refund", "store_credit", "goodwill_payment", "discount", "purchase_order"] as const;
export const ACTION_TYPES = [...MONEY_ACTIONS, "access_grant", "email_send", "customer_promise"] as const;
export type ActionType = (typeof ACTION_TYPES)[number];

export type DecideAgent = { status: "active" | "paused"; watch_only: boolean; limits: Record<string, number> };
export type DecidePolicy = { id: string; name: string; version: number; nodes: PolicyNode[] };
export type DecidePerson = {
  id: string;
  name: string;
  groups: string[];
  authority: Record<string, number | null>;
  /** Someone standing in for this person, while the delegation runs. */
  delegate?: { id: string; name: string; authority: Record<string, number | null> };
};
export type DecideInput = {
  action: ActionType;
  /** In cents, for money actions. */
  amount?: number;
  /** What the agent told Warg in `metadata`. It can add facts; it cannot replace the amount. */
  metadata?: Record<string, unknown>;
  agent: DecideAgent;
  /** The action policies that apply to this agent and action, at their published versions. */
  policies: DecidePolicy[];
  /** Everyone in the approval chain, first asked first. */
  chain: DecidePerson[];
};

export type Outcome = "approve" | "send_to_person" | "safer" | "block";
export type PolicyRef = { id: string; version: number; step?: number };
export type Answer = {
  outcome: Outcome;
  /** A sentence that can be shown to the customer. */
  reason: string;
  /** Every fact that led here, for the record. */
  why: string[];
  policy?: PolicyRef;
  to?: { id: string; name: string; for?: string };
  instead?: { description: string };
};
export type Decision = Answer & { watch_only: boolean; would_have?: Answer };

export const formatCents = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
const isMoney = (a: ActionType) => (MONEY_ACTIONS as readonly string[]).includes(a);

/** What a limit is measured against: the amount for money, the audience for an email, nothing otherwise. */
function measure(input: DecideInput) {
  if (isMoney(input.action)) return input.amount;
  if (input.action === "email_send") {
    const a = input.metadata?.audience;
    return typeof a === "number" ? a : undefined;
  }
  return undefined;
}

function factsOf(input: DecideInput): Facts {
  const facts: Facts = {};
  for (const [k, v] of Object.entries(input.metadata ?? {})) {
    if (typeof v === "string" || typeof v === "number") facts[k] = v;
    else if (typeof v === "boolean") facts[k] = v ? "yes" : "no";
  }
  // Policies state money in dollars; the API speaks cents. Whatever metadata says, the amount is the amount.
  if (input.amount !== undefined) facts.amount = input.amount / 100;
  return facts;
}

/** A fact a condition needs is absent, or is not a number where one is required. */
function unusable(field: string, facts: Facts) {
  const v = facts[field];
  if (v === undefined) return true;
  const kind = conditionFields[field]?.kind;
  return kind !== "text" && kind !== "yesno" && !Number.isFinite(Number(v));
}

type PolicyResult = Answer & { rank: number; target?: string };

/**
 * One policy's answer. A step that needs a fact Warg was not given cannot be ruled out, and it may be the step that
 * would have blocked, so reaching one goes to a person. The product's evaluator treats a missing fact as "no match",
 * which is right for a preview and wrong for money.
 */
function runPolicy(p: DecidePolicy, facts: Facts): PolicyResult {
  const ref = { id: p.id, version: p.version };
  for (const rule of rulesOf(p.nodes)) {
    const missing = rule.conditions.filter((c) => unusable(c.field, facts));
    const known = rule.conditions.filter((c) => !unusable(c.field, facts));
    if (!known.every((c) => holds(c, facts))) continue;
    if (missing.length) {
      const names = missing.map((c) => conditionFields[c.field]?.label ?? c.field).join(", ");
      return { outcome: "send_to_person", rank: 2, reason: "A person needs to review this.", why: [`${p.name} needs a fact it was not given: ${names}.`], policy: { ...ref, step: rule.step } };
    }
    break;
  }
  const v = evaluate(p.nodes, facts);
  const policy = { ...ref, step: v.rule?.step };
  const why = v.why.map((w) => `${p.name}: ${w}`);
  switch (v.outcome) {
    case "block":
    case "block_message":
      return { outcome: "block", rank: 3, reason: `${p.name} does not allow this.`, why, policy };
    case "route":
    case "flag":
      return { outcome: "send_to_person", rank: 2, reason: "A person needs to review this.", why, policy, target: v.rule?.outcome.target };
    case "safer":
      return { outcome: "safer", rank: 1, reason: `${p.name} allows a safer version of this.`, why, policy, instead: { description: v.rule?.outcome.target ?? "A smaller version of this action" } };
    default:
      return { outcome: "approve", rank: 0, reason: `${p.name} allows this.`, why, policy };
  }
}

/** Whether this authority lets someone decide this action at this size. */
export const covers = (authority: Record<string, number | null>, action: string, amount: number | undefined | null) => {
  const max = authority[action];
  if (max === undefined) return false;
  return max === null || amount === undefined || amount === null || amount <= max;
};

/**
 * Who stands in the chain for an action at this size. A person away with a delegate is replaced by them, who may decide
 * up to the lower of the two authorities. Above that it climbs past them, as for anyone else.
 */
export function eligible(chain: DecidePerson[], action: string, amount: number | undefined | null) {
  return chain.flatMap((p): { person: DecidePerson; to: { id: string; name: string; for?: string } }[] => {
    if (!covers(p.authority, action, amount)) return [];
    if (!p.delegate) return [{ person: p, to: { id: p.id, name: p.name } }];
    return covers(p.delegate.authority, action, amount) ? [{ person: p, to: { id: p.delegate.id, name: p.delegate.name, for: p.id } }] : [];
  });
}

/** The first person allowed to decide: from the named group if there is one, otherwise up the chain. */
function whoDecides(input: DecideInput, target?: string) {
  const able = eligible(input.chain, input.action, input.amount);
  const t = target?.toLowerCase();
  const named = t ? able.find(({ person: p }) => p.id.toLowerCase() === t || p.name.toLowerCase() === t || p.groups.some((g) => g.toLowerCase() === t)) : undefined;
  return (named ?? able[0])?.to;
}

/** Who an action goes to next when its person does not decide in time: the next able person after them, if any. */
export function nextInChain(chain: DecidePerson[], action: string, amount: number | undefined | null, currentId: string | null) {
  const able = eligible(chain, action, amount);
  const at = able.findIndex((e) => e.to.id === currentId || e.person.id === currentId);
  return able.slice(at + 1).find((e) => e.to.id !== currentId)?.to;
}

/** The real answer, before Watch only is considered. */
function answer(input: DecideInput): Answer {
  if (input.agent.status === "paused") return { outcome: "block", reason: "This agent is paused.", why: ["The agent is paused, so nothing it proposes goes ahead."] };

  const facts = factsOf(input);
  // Policies decide first. Across several, the strictest answer stands; among equals, the first in order.
  const results = input.policies.map((p) => runPolicy(p, facts));
  const strictest = results.reduce<PolicyResult | undefined>((a, b) => (!a || b.rank > a.rank ? b : a), undefined);

  const limit = input.agent.limits[input.action];
  const m = measure(input);

  let result: PolicyResult | undefined = strictest;
  // Limits apply to what the policies would let through on its own.
  if (limit !== undefined && (!result || result.outcome === "approve")) {
    if (m === undefined) {
      result = { outcome: "send_to_person", rank: 2, reason: "A person needs to review this.", why: [...(result?.why ?? []), "The agent has a limit for this action, but Warg was not told how large it is."], policy: result?.policy };
    } else if (m > limit) {
      const shown = isMoney(input.action) ? formatCents(limit) : limit.toLocaleString("en-US");
      result = { outcome: "send_to_person", rank: 2, reason: `Over the ${shown} limit.`, why: [...(result?.why ?? []), `${isMoney(input.action) ? formatCents(m) : m.toLocaleString("en-US")} is over the agent's limit of ${shown}.`], policy: result?.policy };
    } else if (!result) {
      const shown = isMoney(input.action) ? formatCents(limit) : limit.toLocaleString("en-US");
      result = { outcome: "approve", rank: 0, reason: `Within the ${shown} limit.`, why: [`Within the agent's limit of ${shown}. No policy applies.`] };
    }
  }

  // Neither a policy nor a limit covers this. Nobody has said it may go ahead, so a person decides.
  if (!result) result = { outcome: "send_to_person", rank: 2, reason: "A person needs to review this.", why: ["No policy or limit covers this action for this agent."] };

  const { rank: _rank, target, ...rest } = result;
  if (rest.outcome !== "send_to_person") return rest;

  const person = whoDecides(input, target);
  if (!person) return { ...rest, outcome: "block", reason: "No one here can approve this.", why: [...rest.why, "No one's approval authority covers this action at this size, so it does not go ahead."] };
  return { ...rest, to: person };
}

/** Watch only records what Warg would have decided and lets the action through. */
export function decide(input: DecideInput): Decision {
  const real = answer(input);
  if (!input.agent.watch_only) return { ...real, watch_only: false };
  return { outcome: "approve", reason: "This agent is in Watch only, so Warg records and does not hold.", why: ["Watch only: every action goes ahead and Warg records what it would have decided."], policy: real.policy, watch_only: true, would_have: real };
}

/** The action in words, for lists and the record. Never includes anything from metadata. */
export function summarize(action: ActionType, amount: number | undefined, customer: string | undefined) {
  const label = { refund: "Refund", store_credit: "Store credit", goodwill_payment: "Goodwill payment", discount: "Discount", purchase_order: "Purchase order", access_grant: "Access grant", email_send: "Email send", customer_promise: "Customer promise" }[action];
  return [label, amount !== undefined ? formatCents(amount) : undefined, customer ? `for ${customer}` : undefined].filter(Boolean).join(" ");
}
