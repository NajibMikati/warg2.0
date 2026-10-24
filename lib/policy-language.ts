import type { PolicyNode } from "./types";

/** Fields a condition can test. Generic across action types; each says how its value reads. */
export const conditionFields: Record<string, { label: string; kind: "money" | "number" | "percent" | "text" | "yesno" | "years" }> = {
  amount: { label: "Amount", kind: "money" },
  rate: { label: "Discount", kind: "percent" },
  audience: { label: "Audience", kind: "number" },
  system: { label: "System", kind: "text" },
  message: { label: "Message", kind: "text" },
  customer_tenure_years: { label: "Customer tenure", kind: "years" },
  date_confirmed: { label: "Date confirmed by the order system", kind: "yesno" },
  repeat_contacts: { label: "Repeat contacts in 7 days", kind: "number" },
};

export const operatorLabels: Record<string, string> = {
  gt: "is over",
  gte: "is at least",
  lt: "is under",
  lte: "is at most",
  eq: "is",
  neq: "is not",
  contains: "contains",
  not_contains: "does not contain",
};

export const outcomeLabels: Record<string, string> = {
  approve: "Approve automatically",
  safer: "Approve a safer version",
  route: "Send to a person or team",
  block: "Block",
  flag: "Flag for review",
  block_message: "Block the message",
};

export function formatConditionValue(field: string, value: string) {
  const f = conditionFields[field];
  const n = Number(value);
  switch (f?.kind) {
    case "money":
      return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n || 0);
    case "percent":
      return `${value}%`;
    case "number":
      return new Intl.NumberFormat("en-US").format(n || 0);
    case "years":
      return `${value} ${n === 1 ? "year" : "years"}`;
    default:
      return value;
  }
}

export function conditionText(n: Extract<PolicyNode, { kind: "condition" }>) {
  if (n.field === "date_confirmed") return n.value === "no" ? "The order system has not confirmed the date" : "The order system has confirmed the date";
  const f = conditionFields[n.field]?.label ?? n.field;
  return `${f} ${operatorLabels[n.operator] ?? n.operator} ${formatConditionValue(n.field, n.value)}`;
}

export function outcomeText(n: Extract<PolicyNode, { kind: "outcome" }>) {
  if (n.outcome === "route") return `Send to ${n.target ?? "a person"}`;
  if (n.outcome === "safer") return `Approve a safer version: ${n.target ?? "smaller amount"}`;
  return outcomeLabels[n.outcome] ?? n.outcome;
}

/**
 * The policy as one plain sentence, generated from the nodes so it is always in sync.
 * Pairs each condition with the outcome that follows it.
 */
export function policySentence(nodes: PolicyNode[], noun: string, type: "action" | "customer_check") {
  const plural = noun.endsWith("s") ? noun : `${noun}s`;
  const subject = plural.charAt(0).toUpperCase() + plural.slice(1);
  const parts: string[] = [];
  let pending: string[] = [];
  for (const n of nodes) {
    if (n.kind === "condition") pending.push(conditionPhrase(n));
    if (n.kind === "outcome") {
      const where = pending.length ? ` ${pending.join(" and ")}` : "";
      const verb =
        n.outcome === "route"
          ? `need approval from ${n.target ?? "a person"}`
          : n.outcome === "block"
            ? "are blocked"
            : n.outcome === "approve"
              ? "are approved automatically"
              : n.outcome === "safer"
                ? `are approved as a safer version: ${(n.target ?? "a smaller amount").toLowerCase()}`
                : n.outcome === "flag"
                  ? "are flagged for review"
                  : "are blocked before they are sent";
      parts.push(`${subject}${where} ${verb}.`);
      pending = [];
    }
  }
  if (type === "customer_check" && parts.length === 0) return `Every ${noun} is checked.`;
  return parts.join(" ") || `${subject} are approved automatically.`;
}

function conditionPhrase(n: Extract<PolicyNode, { kind: "condition" }>) {
  if (n.field === "amount") {
    const v = formatConditionValue(n.field, n.value);
    return { gt: `over ${v}`, gte: `of ${v} or more`, lt: `under ${v}`, lte: `of ${v} or less` }[n.operator as "gt"] ?? `where amount ${operatorLabels[n.operator]} ${v}`;
  }
  if (n.field === "customer_tenure_years" && n.operator === "lt") return `to customers of less than ${formatConditionValue(n.field, n.value)}`;
  if (n.field === "message" && n.operator === "not_contains") return `without ${n.value}`;
  if (n.field === "date_confirmed") return n.value === "no" ? "with dates the order system has not confirmed" : "with confirmed dates";
  return `where ${(conditionFields[n.field]?.label ?? n.field).toLowerCase()} ${operatorLabels[n.operator]} ${formatConditionValue(n.field, n.value)}`;
}

/** Word-level diff for the versions view. */
export function diffWords(a: string, b: string) {
  const x = a.split(/(\s+)/);
  const y = b.split(/(\s+)/);
  const dp = Array.from({ length: x.length + 1 }, () => new Array<number>(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) dp[i]![j] = x[i] === y[j] ? dp[i + 1]![j + 1]! + 1 : Math.max(dp[i + 1]![j]!, dp[i]![j + 1]!);
  const out: { t: "same" | "del" | "add"; s: string }[] = [];
  let i = 0;
  let j = 0;
  while (i < x.length && j < y.length) {
    if (x[i] === y[j]) {
      out.push({ t: "same", s: x[i++]! });
      j++;
    } else if (dp[i + 1]![j]! >= dp[i]![j + 1]!) out.push({ t: "del", s: x[i++]! });
    else out.push({ t: "add", s: y[j++]! });
  }
  while (i < x.length) out.push({ t: "del", s: x[i++]! });
  while (j < y.length) out.push({ t: "add", s: y[j++]! });
  return out;
}
