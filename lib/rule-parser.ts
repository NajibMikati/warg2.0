/**
 * Turns one plain-English rule into policy steps: conditions and an outcome. Deterministic, never a guess:
 * whatever it cannot read is returned as `unread` so the editor can say so before anything is added.
 *
 *   "Refunds over $1,000 from customers under a year go to the Controller"
 *   -> If amount is over $1,000.00, If customer tenure is under 1 year, Then send to Controller
 */
import type { ConditionOperator, PolicyNode } from "./types";

export const ROUTE_TARGETS = ["Support leads", "Sales managers", "Controller", "IT admins", "Compliance"];

type Cond = { field: string; operator: ConditionOperator; value: string; from: string };
type Out = { outcome: "approve" | "safer" | "route" | "block" | "flag" | "block_message"; target?: string; from: string };
export type ParsedRule = { conditions: Cond[]; outcome?: Out; unread: string[] };

const NUM = String.raw`\$?\s?(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|m|million)?`;
const money = (n: string, unit?: string) => {
  const v = Number(n.replace(/,/g, "")) * (unit && /^(k|thousand)$/i.test(unit) ? 1000 : unit && /^(m|million)$/i.test(unit) ? 1_000_000 : 1);
  return String(Math.round(v * 100) / 100);
};
const op = (w: string): ConditionOperator => (/^(over|above|more than|greater than|exceeding)$/i.test(w) ? "gt" : /^(at least|from)$/i.test(w) ? "gte" : /^(at most|up to)$/i.test(w) ? "lte" : "lt");

const conditionPatterns: { re: RegExp; make: (m: RegExpMatchArray) => Omit<Cond, "from"> }[] = [
  // Discount rate: "discounts over 20%"
  { re: new RegExp(String.raw`\b(over|above|more than|under|below|less than|at least|at most)\s+(\d+(?:\.\d+)?)\s*(?:%|percent)`, "i"), make: (m) => ({ field: "rate", operator: op(m[1]!), value: m[2]! }) },
  // Audience: "to more than 50,000 customers"
  { re: new RegExp(String.raw`\b(?:to\s+)?(over|above|more than|under|fewer than|less than)\s+(\d[\d,]*)\s+(?:people|customers|recipients|subscribers)`, "i"), make: (m) => ({ field: "audience", operator: op(m[1]!.replace("fewer than", "less than")), value: m[2]!.replace(/,/g, "") }) },
  // Tenure: "customers under a year", "new customers", "customers of more than 2 years"
  { re: /\bnew customers?\b/i, make: () => ({ field: "customer_tenure_years", operator: "lt", value: "1" }) },
  {
    re: /\bcustomers?\s+(?:of|with|for)?\s*(under|less than|below|over|more than|at least)\s+(a|an|one|\d+(?:\.\d+)?)\s+years?\b/i,
    make: (m) => ({ field: "customer_tenure_years", operator: op(m[1]!), value: /^(a|an|one)$/i.test(m[2]!) ? "1" : m[2]! }),
  },
  // Repeat contacts: "who contacted us more than 2 times"
  { re: /\bcontacted\s+(?:us|support)?\s*(more than|over|at least)\s+(\d+)\s+times?\b/i, make: (m) => ({ field: "repeat_contacts", operator: op(m[1]!), value: m[2]! }) },
  // Systems: "access to payroll", "access to NetSuite"
  { re: /\baccess to\s+([a-z][\w-]*)/i, make: (m) => ({ field: "system", operator: "contains", value: m[1]!.toLowerCase() }) },
  // Amount: "over $1,000", "under 500", "at least $2k"
  { re: new RegExp(String.raw`\b(over|above|more than|greater than|exceeding|under|below|less than|at least|at most|up to)\s+${NUM}`, "i"), make: (m) => ({ field: "amount", operator: op(m[1]!), value: money(m[2]!, m[3]) }) },
];

const outcomePatterns: { re: RegExp; make: (m: RegExpMatchArray) => Omit<Out, "from"> }[] = [
  { re: /\b(?:are|is|get|gets)?\s*(?:blocked|block(?:ed)?|stop(?:ped)?|denied|deny|never (?:run|go through))\b/i, make: () => ({ outcome: "block" }) },
  { re: /\b(?:as|with|give|gets?|receive)\s+(store credit|a smaller amount|credit)(?:\s+instead(?: of cash)?)?/i, make: (m) => ({ outcome: "safer", target: /credit/i.test(m[1]!) ? "Store credit instead of cash" : "A smaller amount" }) },
  { re: /\bflag(?:ged)?\b/i, make: () => ({ outcome: "flag" }) },
  {
    re: /\b(?:go(?:es)? to|send (?:it |them )?to|sent to|routed? to|needs? (?:approval|sign-off) from|approved by|waits? for)\s+(?:the\s+|a\s+|an\s+)?([a-z][a-z ]+?)(?:[.,;]|$)/i,
    make: (m) => {
      const want = m[1]!.trim().toLowerCase().replace(/^(person on |someone on )/, "");
      const t = ROUTE_TARGETS.find((x) => x.toLowerCase() === want || x.toLowerCase().startsWith(want.split(" ")[0]!) || want.includes(x.toLowerCase().split(" ")[0]!));
      return { outcome: "route", target: t ?? m[1]!.trim().replace(/^./, (c) => c.toUpperCase()) };
    },
  },
  { re: /\b(?:approve(?:d)?(?: automatically| on (?:its|their) own)?|auto-?approve(?:d)?|let (?:it|them) through|run on (?:its|their) own)\b/i, make: () => ({ outcome: "approve" }) },
];

const FILLER = new Set(["a", "an", "the", "and", "or", "of", "to", "for", "from", "with", "that", "who", "are", "is", "be", "it", "them", "any", "all", "every", "when", "if", "then", "should", "must", "need", "needs", "go", "goes", "agent", "agents", "support", "phone", "sales", "action", "actions", "refund", "refunds", "credit", "credits", "payment", "payments", "goodwill", "discount", "discounts", "order", "orders", "purchase", "promise", "promises", "email", "emails", "customer", "customers", "on", "by", "in", "into", "proposed", "proposes", "their", "its", "store"]);

/** Parse one rule. `unread` holds the meaningful words no pattern used. */
export function parseRule(text: string): ParsedRule {
  let rest = ` ${text.trim()} `;
  const conditions: Cond[] = [];
  let outcome: Out | undefined;
  for (const p of outcomePatterns) {
    const m = rest.match(p.re);
    if (m) {
      outcome = { ...p.make(m), from: m[0].trim() };
      rest = rest.replace(m[0], " ");
      break;
    }
  }
  for (const p of conditionPatterns) {
    let m = rest.match(p.re);
    while (m) {
      const c = { ...p.make(m), from: m[0].trim() };
      if (!conditions.some((x) => x.field === c.field && x.operator === c.operator)) conditions.push(c);
      rest = rest.replace(m[0], " ");
      m = rest.match(p.re);
    }
  }
  // Keep the conditions in the order they were written.
  conditions.sort((a, b) => text.indexOf(a.from) - text.indexOf(b.from));
  const unread = rest
    .toLowerCase()
    .replace(/[^a-z0-9$%,. -]/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/[.,]+$/, ""))
    .filter((w) => w && !FILLER.has(w));
  return { conditions, outcome, unread };
}

/** The parsed rule as editor nodes, ready to add after the existing steps. */
export function ruleNodes(r: ParsedRule, nextId: () => string): PolicyNode[] {
  if (!r.outcome) return [];
  return [
    ...r.conditions.map((c) => ({ id: nextId(), kind: "condition" as const, field: c.field, operator: c.operator, value: c.value })),
    { id: nextId(), kind: "outcome" as const, outcome: r.outcome.outcome, target: r.outcome.target },
  ];
}
