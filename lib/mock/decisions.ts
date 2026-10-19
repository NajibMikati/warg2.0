import { NOW } from "../clock";
import type { Action, ActorRef, Decision, DecisionStatus, TimelineEvent } from "../types";
import { waitingActions } from "./actions";

/** Seeded generator so the record is identical on every load, server and client. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const ID_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

type Template = {
  agentId: string;
  type: string;
  weight: number;
  amount: [number, number] | null;
  subjects: { kind: "customer" | "supplier" | "employee" | "audience"; names: string[] };
  summary: (amount: number | undefined, subject: string) => string;
  policyId: string;
  policyVersion: number;
  approver: string;
  limit?: number;
  reasons: { approve: string[]; reject: string[]; changed: string[] };
  system: string;
};

const customers = [
  "Marcus Bell", "Ana Ruiz", "Lena Ford", "Omar Haddad", "Grace Liu", "Priscilla Odum", "Theo Laurent",
  "Mina Sato", "Jorge Alvarez", "Hannah Weiss", "Kwame Mensah", "Isla Brennan", "Ravi Iyer", "Sofia Marino", "Caleb Hart",
  "Yara Nasser", "Felix Brandt", "Noor Siddiqui", "Owen Gallagher", "Alexandria Konstantinidou-Whitfield", "Beatriz Costa",
  "Elliot Park", "Fatima Zahra", "Gus Lindqvist", "Ines Duarte", "Jules Moreau", "Kira Novak", "Luca Romano", "Maeve Doyle",
  "Nadia Petrova", "Oscar Lindgren", "Paloma Reyes", "Quinn Albright", "Rosa Delgado",
];

const templates: Template[] = [
  {
    agentId: "agt_support", type: "refund", weight: 30, amount: [24, 2400], subjects: { kind: "customer", names: customers },
    summary: (a, s) => `Refund ${money(a!)} to ${s}`, policyId: "pol_refunds", policyVersion: 4, approver: "usr_maya", limit: 500, system: "Stripe",
    reasons: {
      approve: ["Damage confirmed in photos", "Return received and resellable", "Long-term customer, item arrived late", "Within policy, evidence confirms the claim"],
      reject: ["Return window closed 3 weeks ago", "Photos show wear, not damage", "Order already refunded once"],
      changed: ["Refund half now, the rest as store credit", "Refund without the shipping fee"],
    },
  },
  {
    agentId: "agt_support", type: "store_credit", weight: 14, amount: [15, 600], subjects: { kind: "customer", names: customers },
    summary: (a, s) => `Issue ${money(a!)} store credit to ${s}`, policyId: "pol_refunds", policyVersion: 4, approver: "usr_maya", limit: 750, system: "Shopify",
    reasons: { approve: ["Credit is the right remedy here"], reject: ["Customer already received credit this month"], changed: ["Lower credit, matches past cases"] },
  },
  {
    agentId: "agt_phone", type: "store_credit", weight: 10, amount: [20, 450], subjects: { kind: "customer", names: customers },
    summary: (a, s) => `Issue ${money(a!)} store credit to ${s}`, policyId: "pol_refunds", policyVersion: 4, approver: "usr_maya", limit: 300, system: "Shopify",
    reasons: { approve: ["Colorway mismatch, credit keeps the sale"], reject: ["No issue found with the order"], changed: ["30% credit instead of 50%"] },
  },
  {
    agentId: "agt_phone", type: "customer_promise", weight: 12, amount: null, subjects: { kind: "customer", names: customers },
    summary: (_a, s) => `Promise a callback to ${s} within 24 hours`, policyId: "pol_comms", policyVersion: 3, approver: "usr_maya", system: "Sierra",
    reasons: { approve: ["Team has capacity tomorrow"], reject: ["We cannot confirm this date yet"], changed: ["Promise an email update instead of a call"] },
  },
  {
    agentId: "agt_support", type: "goodwill_payment", weight: 6, amount: [25, 250], subjects: { kind: "customer", names: customers },
    summary: (a, s) => `Send ${money(a!)} goodwill payment to ${s}`, policyId: "pol_refunds", policyVersion: 4, approver: "usr_maya", limit: 100, system: "Stripe",
    reasons: { approve: ["Delivery missed twice, gesture is proportionate"], reject: ["No service failure on our side"], changed: ["Give it as store credit instead"] },
  },
  {
    agentId: "agt_sales", type: "discount", weight: 9, amount: [400, 18000], subjects: { kind: "customer", names: ["Brightline Hotels", "Harbor & Pine Inns", "Oakline Offices", "Cedar Row Hospitality", "Northfield Schools", "Juniper Co-working"] },
    summary: (a, s) => `Give ${money(a!)} discount to ${s}`, policyId: "pol_spend", policyVersion: 2, approver: "usr_daniel", limit: 2500, system: "Salesforce",
    reasons: { approve: ["Margin holds and the account is strategic"], reject: ["Discount is above what this deal supports"], changed: ["Match the competing quote, not beat it"] },
  },
  {
    agentId: "agt_procurement", type: "purchase_order", weight: 7, amount: [3200, 64000], subjects: { kind: "supplier", names: ["Arden Textiles", "Mesa Ceramics", "Northwood Timber", "Kiln & Co", "Loom House"] },
    summary: (a, s) => `Place purchase order for ${money(a!)} with ${s}`, policyId: "pol_spend", policyVersion: 2, approver: "usr_priya", limit: 25000, system: "NetSuite",
    reasons: { approve: ["Matches the forecast and an approved supplier"], reject: ["Not in the forecast for this quarter"], changed: ["Split the order across two months"] },
  },
  {
    agentId: "agt_it", type: "access_grant", weight: 8, amount: null, subjects: { kind: "employee", names: ["Sam Ortiz", "Lee Morgan", "Rina Patel", "Diego Flores", "Ava Kim", "Ben Carter"] },
    summary: (_a, s) => `Grant ${["Salesforce", "Gusto payroll", "NetSuite", "Zendesk admin", "Shopify staff"][s.length % 5]} access to ${s}`, policyId: "pol_access", policyVersion: 6, approver: "usr_tom", system: "Okta",
    reasons: { approve: ["Role requires this access and the manager confirmed"], reject: ["Access is broader than the role needs"], changed: ["Read-only access first"] },
  },
  {
    agentId: "agt_marketing", type: "email_send", weight: 3, amount: null, subjects: { kind: "audience", names: ["Lapsed buyers", "Outdoor furniture buyers", "Newsletter subscribers", "Rug buyers, 90 days"] },
    summary: (_a, s) => `Send campaign email to ${s.toLowerCase()}`, policyId: "pol_comms", policyVersion: 3, approver: "usr_priya", system: "Klaviyo",
    reasons: { approve: ["Copy and audience are approved"], reject: ["Copy needs another legal review"], changed: ["Send to a test segment first"] },
  },
];

function money(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

function pick<T>(r: () => number, arr: T[]) {
  return arr[Math.floor(r() * arr.length)]!;
}

function makeId(r: () => number, prefix: string) {
  let s = "";
  for (let i = 0; i < 5; i++) s += ID_CHARS[Math.floor(r() * ID_CHARS.length)];
  return `${prefix}_${s}`;
}

function hashHex(r: () => number) {
  let s = "";
  for (let i = 0; i < 64; i++) s += "0123456789abcdef"[Math.floor(r() * 16)];
  return s;
}

export type DecisionRow = Decision & { action: Action };

function customerIdFor(name: string) {
  const known: Record<string, string> = {
    "Dana Whitfield": "cus_7HX2Q", "Marcus Bell": "cus_4MB8L", "Ana Ruiz": "cus_2AR6K", "Lena Ford": "cus_9LF2R",
    "Omar Haddad": "cus_6OH1D", "Grace Liu": "cus_3GL5Q", "Brightline Hotels": "cus_BRT01",
  };
  if (known[name]) return known[name]!;
  let h = 0;
  for (const c of name) h = (h * 33 + c.charCodeAt(0)) >>> 0;
  let s = "";
  for (let i = 0; i < 5; i++) {
    s += ID_CHARS[h % ID_CHARS.length];
    h = Math.floor(h / ID_CHARS.length) + 7 * (i + 1);
  }
  return `cus_${s}`;
}

function build(): DecisionRow[] {
  const r = rng(20261018);
  const total = templates.reduce((s, t) => s + t.weight, 0);
  const rows: DecisionRow[] = [];

  for (let i = 0; i < 403; i++) {
    let w = r() * total;
    const t = templates.find((x) => (w -= x.weight) < 0) ?? templates[0]!;
    const minutesBack = Math.floor(Math.pow(r(), 1.4) * 60 * 24 * 60) + 30;
    const at = new Date(NOW.getTime() - minutesBack * 60_000);
    const amount = t.amount ? Math.round((t.amount[0] + Math.pow(r(), 2.2) * (t.amount[1] - t.amount[0])) * 100) / 100 : undefined;
    const subject = pick(r, t.subjects.names);
    const actionId = makeId(r, "act");
    const id = makeId(r, "dec");
    const overLimit = t.limit != null && amount != null && amount > t.limit;

    let status: DecisionStatus;
    const roll = r();
    if (!overLimit && t.limit != null) status = roll < 0.9 ? "approved" : roll < 0.95 ? "approved_with_changes" : "reversed";
    else status = roll < 0.6 ? "approved" : roll < 0.78 ? "approved_with_changes" : roll < 0.9 ? "rejected" : roll < 0.96 ? "blocked" : "reversed";

    const byPolicy = !overLimit && t.limit != null && status !== "rejected";
    const approverPool = t.approver === "usr_maya" ? ["usr_maya", "usr_maya", "usr_maya", "usr_priya"] : [t.approver];
    const decidedBy: ActorRef =
      status === "blocked" || byPolicy ? { kind: "policy", policyId: t.policyId, version: t.policyVersion } : { kind: "user", userId: pick(r, approverPool) };
    const decidedAt = new Date(at.getTime() + (byPolicy || status === "blocked" ? 1000 : Math.floor(2 + r() * 50) * 60_000));
    const reason =
      status === "blocked"
        ? "Blocked by policy"
        : byPolicy
          ? "Within the automatic limit"
          : status === "rejected"
            ? pick(r, t.reasons.reject)
            : status === "approved_with_changes"
              ? pick(r, t.reasons.changed)
              : pick(r, t.reasons.approve);

    const customerId = t.subjects.kind === "customer" ? customerIdFor(subject) : undefined;
    const action: Action = {
      id: actionId,
      agentId: t.agentId,
      type: t.type,
      summary: t.summary(amount, subject),
      amount,
      currency: amount != null ? "USD" : undefined,
      subject: { kind: t.subjects.kind, id: customerId ?? subject.toLowerCase().replace(/\W+/g, "_"), name: subject },
      customerId,
      fields: [],
      reasoning: "",
      evidence: [],
      reversibility: { reversible: t.type !== "goodwill_payment" && t.type !== "email_send", windowDays: 30, via: t.system },
      requestedAt: at.toISOString(),
      team: "",
      policyId: t.policyId,
      policyVersion: t.policyVersion,
      whyNeedsYou: "",
    };

    const outcomeRoll = r();
    const outcome =
      status === "rejected" || status === "blocked"
        ? undefined
        : minutesBack < 60 * 24 * 2
          ? { status: "pending" as const, note: "Checking for 7 days", checkedAt: NOW.toISOString() }
          : status === "reversed"
            ? { status: "bad" as const, note: "Reversed after the customer disputed it", checkedAt: decidedAt.toISOString() }
            : outcomeRoll < 0.97
              ? { status: "good" as const, note: t.subjects.kind === "customer" ? "No further contact in 7 days" : "Completed as expected", checkedAt: decidedAt.toISOString() }
              : { status: "bad" as const, note: "Customer contacted support again", checkedAt: decidedAt.toISOString() };

    rows.push({
      id,
      actionId,
      action,
      status,
      decidedBy,
      policyId: t.policyId,
      policyVersion: t.policyVersion,
      reason,
      decidedAt: decidedAt.toISOString(),
      customerId,
      outcome,
      timeline: [],
      hash: hashHex(r),
    });
  }

  // The showcase record: Dana Whitfield's refund, approved by Maya Chen (ADDENDUM-01 C2 and G).
  const danaAt = new Date("2026-10-14T14:20:00-04:00");
  rows.push({
    id: "dec_4Q8M2",
    actionId: "act_D4N4W",
    action: {
      id: "act_D4N4W",
      agentId: "agt_support",
      type: "refund",
      summary: "Refund $2,000.00 to Dana Whitfield",
      amount: 2000,
      currency: "USD",
      subject: { kind: "customer", id: "cus_7HX2Q", name: "Dana Whitfield" },
      customerId: "cus_7HX2Q",
      fields: [],
      reasoning: "",
      evidence: [],
      reversibility: { reversible: true, windowDays: 30, via: "Stripe" },
      requestedAt: danaAt.toISOString(),
      team: "Support",
      policyId: "pol_refunds",
      policyVersion: 4,
      whyNeedsYou: "",
    },
    status: "approved",
    decidedBy: { kind: "user", userId: "usr_maya" },
    policyId: "pol_refunds",
    policyVersion: 4,
    reason: "Long-term customer, damaged item confirmed in photos",
    decidedAt: new Date("2026-10-14T14:31:00-04:00").toISOString(),
    customerId: "cus_7HX2Q",
    outcome: { status: "pending", note: "Customer contacted support again about the same order", checkedAt: NOW.toISOString() },
    timeline: [],
    hash: "9f2c41ab7e0d53c86a1b4f2e97d0c3a5b8e16f4d2a907c3e5b1d8f6a24c09e71",
  });

  // Waiting actions appear in the record too.
  for (const a of waitingActions) {
    rows.push({
      id: `dec_${a.id.slice(4)}`,
      actionId: a.id,
      action: a,
      status: "waiting",
      policyId: a.policyId,
      policyVersion: a.policyVersion,
      customerId: a.customerId,
      timeline: [],
      hash: hashHex(r),
    });
  }

  rows.sort((a, b) => (b.decidedAt ?? b.action.requestedAt).localeCompare(a.decidedAt ?? a.action.requestedAt));
  return rows;
}

export const decisionRows: DecisionRow[] = build();

/** Timeline for one record, rendered from typed events so every action type reads the same way. */
export function timelineFor(row: DecisionRow): TimelineEvent[] {
  const a = row.action;
  const agentRef: ActorRef = { kind: "agent", agentId: a.agentId };
  const events: TimelineEvent[] = [
    { id: `${row.id}_1`, decisionId: row.id, at: a.requestedAt, actor: agentRef, type: "action", subtype: "proposed", text: "proposed" },
  ];
  if (row.status === "waiting") {
    events.push({ id: `${row.id}_2`, decisionId: row.id, at: a.requestedAt, actor: { kind: "policy", policyId: row.policyId, version: row.policyVersion }, type: "decision", subtype: "routed", text: "routed" });
    return events;
  }
  if (row.decidedBy?.kind === "user") {
    events.push({ id: `${row.id}_2`, decisionId: row.id, at: a.requestedAt, actor: { kind: "policy", policyId: row.policyId, version: row.policyVersion }, type: "decision", subtype: "routed", text: "routed" });
  }
  events.push({ id: `${row.id}_3`, decisionId: row.id, at: row.decidedAt!, actor: row.decidedBy!, type: "decision", subtype: "decided", text: "decided" });
  if (row.status === "approved" || row.status === "approved_with_changes" || row.status === "reversed") {
    events.push({ id: `${row.id}_4`, decisionId: row.id, at: row.decidedAt!, actor: { kind: "system", name: "Warg" }, type: "money", subtype: "executed", text: "executed" });
  }
  if (row.status === "reversed") {
    events.push({ id: `${row.id}_5`, decisionId: row.id, at: new Date(new Date(row.decidedAt!).getTime() + 3 * 86_400_000).toISOString(), actor: { kind: "user", userId: "usr_maya" }, type: "action", subtype: "reversed", text: "reversed" });
  }
  if (row.outcome && row.outcome.status !== "pending") {
    events.push({ id: `${row.id}_6`, decisionId: row.id, at: new Date(new Date(row.decidedAt!).getTime() + 7 * 86_400_000).toISOString(), actor: { kind: "system", name: "Warg" }, type: "action", subtype: "outcome", text: row.outcome.note });
  }
  return events.filter((e) => new Date(e.at) <= NOW);
}
