import { NOW } from "../clock";
import type { Action, ActorRef, Decision, DecisionStatus, TimelineEvent } from "../types";
import { waitingActions } from "./actions";
import { authorityChain, defaultAuthority } from "./authority";
import { userById } from "./people";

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
  /** For types with no amount limit: the share a policy decides on its own (count limits, approved audiences). */
  autoShare?: number;
  reasons: { approve: string[]; reject: string[]; changed: string[] };
  system: string;
};

/** The customer pool. About one in ten customers is "regular" and gets a much richer history (ADDENDUM-02 A1.5). */
const FIRST = ["Marcus", "Ana", "Lena", "Omar", "Grace", "Priscilla", "Theo", "Mina", "Jorge", "Hannah", "Kwame", "Isla", "Ravi", "Sofia", "Caleb", "Yara", "Felix", "Noor", "Owen", "Beatriz", "Elliot", "Fatima", "Gus", "Ines", "Jules", "Kira", "Luca", "Maeve", "Nadia", "Oscar", "Paloma", "Quinn", "Rosa", "Samir", "Tessa", "Uma", "Victor", "Wren", "Ximena", "Yusuf", "Zoe", "Amara", "Bruno", "Clara", "Dmitri", "Esme", "Farah", "Gideon", "Hugo", "Ivy", "Jonah", "Keiko", "Leon", "Mila", "Nico", "Olivia", "Pedro", "Rhea", "Silas", "Tariq"];
const LAST = ["Bell", "Ruiz", "Ford", "Haddad", "Liu", "Odum", "Laurent", "Sato", "Alvarez", "Weiss", "Mensah", "Brennan", "Iyer", "Marino", "Hart", "Nasser", "Brandt", "Siddiqui", "Gallagher", "Costa", "Park", "Zahra", "Lindqvist", "Duarte", "Moreau", "Novak", "Romano", "Doyle", "Petrova", "Lindgren", "Reyes", "Albright", "Delgado", "Okoro", "Varga", "Kowalski", "Ferreira", "Nakamura", "Abbott", "Quinlan", "Ashworth", "Bianchi", "Castillo", "Dubois", "Eriksen", "Fontaine", "Grieve", "Halvorsen", "Ibarra", "Jansen", "Kaur", "Lombardi", "Moss", "Nyberg", "Orr", "Pham", "Rahman", "Sorensen", "Tan", "Underwood"];
const SHOWCASE = ["Marcus Bell", "Ana Ruiz", "Omar Haddad", "Grace Liu", "Sofia Marino", "Hannah Weiss", "Alexandria Konstantinidou-Whitfield"];
/** Lena Ford is new: her store credit in Approvals is the first thing any agent has done for her. */
const NEW_CUSTOMERS = new Set(["Lena Ford", "Dana Whitfield"]);

function buildPool() {
  const r = rng(4812);
  const names = new Set<string>(SHOWCASE);
  while (names.size < 2600) {
    const n = `${FIRST[Math.floor(r() * FIRST.length)]} ${LAST[Math.floor(r() * LAST.length)]}`;
    if (!NEW_CUSTOMERS.has(n)) names.add(n);
  }
  const list = [...names];
  // Regulars: the showcase names plus every tenth name. They are picked eight times as often.
  return list.map((name, i) => ({ name, weight: i < SHOWCASE.length || i % 10 === 0 ? 8 : 1 }));
}
const pool = buildPool();
const poolTotal = pool.reduce((s, p) => s + p.weight, 0);
function pickCustomer(r: () => number) {
  let w = r() * poolTotal;
  for (const p of pool) if ((w -= p.weight) < 0) return p.name;
  return pool[0]!.name;
}
const customers = pool.map((p) => p.name);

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
    summary: (_a, s) => `Promise a callback to ${s} within 24 hours`, policyId: "pol_comms", policyVersion: 3, approver: "usr_maya", system: "Sierra", autoShare: 0.62,
    reasons: { approve: ["Team has capacity tomorrow"], reject: ["We cannot confirm this date yet"], changed: ["Promise an email update instead of a call"] },
  },
  {
    agentId: "agt_support", type: "customer_promise", weight: 4, amount: null, subjects: { kind: "customer", names: customers },
    summary: (_a, s) => `Promise ${s} a delivery update by tomorrow`, policyId: "pol_comms", policyVersion: 3, approver: "usr_maya", system: "Decagon", autoShare: 0.7,
    reasons: { approve: ["Warehouse confirmed it can update by then"], reject: ["Carrier has not given a date yet"], changed: ["Promise an update within 48 hours instead"] },
  },
  {
    agentId: "agt_support", type: "goodwill_payment", weight: 6, amount: [25, 250], subjects: { kind: "customer", names: customers },
    summary: (a, s) => `Send ${money(a!)} goodwill payment to ${s}`, policyId: "pol_refunds", policyVersion: 4, approver: "usr_maya", limit: 100, system: "Stripe",
    reasons: { approve: ["Delivery missed twice, gesture is proportionate"], reject: ["No service failure on our side"], changed: ["Give it as store credit instead"] },
  },
  {
    agentId: "agt_phone", type: "goodwill_payment", weight: 3, amount: [20, 200], subjects: { kind: "customer", names: customers },
    summary: (a, s) => `Send ${money(a!)} goodwill payment to ${s}`, policyId: "pol_refunds", policyVersion: 4, approver: "usr_maya", limit: 100, system: "Stripe",
    reasons: { approve: ["Missed callback, a small gesture is fair"], reject: ["Delay was the carrier's, already credited"], changed: ["Send it as store credit instead"] },
  },
  {
    agentId: "agt_sales", type: "discount", weight: 4, amount: [400, 9000], subjects: { kind: "customer", names: ["Brightline Hotels", "Harbor & Pine Inns", "Oakline Offices", "Cedar Row Hospitality", "Northfield Schools", "Juniper Co-working"] },
    summary: (a, s) => `Give ${money(a!)} discount to ${s}`, policyId: "pol_spend", policyVersion: 2, approver: "usr_daniel", limit: 2500, system: "Salesforce",
    reasons: { approve: ["Margin holds and the account is strategic"], reject: ["Discount is above what this deal supports"], changed: ["Match the competing quote, not beat it"] },
  },
  {
    agentId: "agt_procurement", type: "purchase_order", weight: 2, amount: [3200, 64000], subjects: { kind: "supplier", names: ["Arden Textiles", "Mesa Ceramics", "Northwood Timber", "Kiln & Co", "Loom House"] },
    summary: (a, s) => `Place purchase order for ${money(a!)} with ${s}`, policyId: "pol_spend", policyVersion: 2, approver: "usr_priya", limit: 25000, system: "NetSuite",
    reasons: { approve: ["Matches the forecast and an approved supplier"], reject: ["Not in the forecast for this quarter"], changed: ["Split the order across two months"] },
  },
  {
    agentId: "agt_it", type: "access_grant", weight: 8, amount: null, subjects: { kind: "employee", names: ["Sam Ortiz", "Lee Morgan", "Rina Patel", "Diego Flores", "Ava Kim", "Ben Carter"] },
    summary: (_a, s) => `Grant ${["Salesforce", "Gusto payroll", "NetSuite", "Zendesk admin", "Shopify staff"][s.length % 5]} access to ${s}`, policyId: "pol_access", policyVersion: 6, approver: "usr_tom", system: "Okta", autoShare: 0.7,
    reasons: { approve: ["Role requires this access and the manager confirmed"], reject: ["Access is broader than the role needs"], changed: ["Read-only access first"] },
  },
  {
    agentId: "agt_marketing", type: "email_send", weight: 3, amount: null, subjects: { kind: "audience", names: ["Lapsed buyers", "Outdoor furniture buyers", "Newsletter subscribers", "Rug buyers, 90 days"] },
    summary: (_a, s) => `Send campaign email to ${s.toLowerCase()}`, policyId: "pol_comms", policyVersion: 3, approver: "usr_priya", system: "Klaviyo", autoShare: 0.35,
    reasons: { approve: ["Copy and audience are approved"], reject: ["Copy needs another legal review"], changed: ["Send to a test segment first"] },
  },
];

function money(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

function pick<T>(r: () => number, arr: T[]) {
  return arr[Math.floor(r() * arr.length)]!;
}

const usedIds = new Set<string>(["dec_4Q8M2", "act_D4N4W"]);
function makeId(r: () => number, prefix: string) {
  for (;;) {
    let s = "";
    for (let i = 0; i < 5; i++) s += ID_CHARS[Math.floor(r() * ID_CHARS.length)];
    const id = `${prefix}_${s}`;
    if (!usedIds.has(id)) {
      usedIds.add(id);
      return id;
    }
  }
}

function hashHex(r: () => number) {
  let s = "";
  for (let i = 0; i < 64; i++) s += "0123456789abcdef"[Math.floor(r() * 16)];
  return s;
}

export type DecisionRow = Decision & { action: Action };

const KNOWN_IDS: Record<string, string> = {
  "Dana Whitfield": "cus_7HX2Q", "Marcus Bell": "cus_4MB8L", "Ana Ruiz": "cus_2AR6K", "Lena Ford": "cus_9LF2R",
  "Omar Haddad": "cus_6OH1D", "Grace Liu": "cus_3GL5Q", "Brightline Hotels": "cus_BRT01", "Sofia Marino": "cus_5SM2A", "Hannah Weiss": "cus_8HW4N",
};
const idByName = new Map<string, string>(Object.entries(KNOWN_IDS));
for (const id of Object.values(KNOWN_IDS)) usedIds.add(id);
const idRng = rng(7);
/** Stable customer ids: the showcase customers keep theirs, everyone else gets a unique seeded id. */
export function customerIdFor(name: string) {
  let id = idByName.get(name);
  if (!id) {
    id = makeId(idRng, "cus");
    idByName.set(name, id);
  }
  return id;
}

/**
 * Months on the record and how many money actions each one executed. October runs to "now" and holds exactly
 * 1,280 money actions, the number the Audits header shows (ADDENDUM-02 A1.1). Dana Whitfield's refund is one of them.
 */
export const RECORD_MONTHS = [
  { period: "2026-07", start: "2026-07-01T00:00:00-04:00", end: "2026-08-01T00:00:00-04:00", moneyActions: 2046 },
  { period: "2026-08", start: "2026-08-01T00:00:00-04:00", end: "2026-09-01T00:00:00-04:00", moneyActions: 2187 },
  { period: "2026-09", start: "2026-09-01T00:00:00-04:00", end: "2026-10-01T00:00:00-04:00", moneyActions: 2241 },
  { period: "2026-10", start: "2026-10-01T00:00:00-04:00", end: NOW.toISOString(), moneyActions: 1280 },
] as const;

export const MONEY_TYPES = ["refund", "store_credit", "goodwill_payment", "discount", "purchase_order"];
export function movedMoney(row: { status: DecisionStatus; action: { amount?: number; type: string } }) {
  return row.action.amount != null && MONEY_TYPES.includes(row.action.type) && (row.status === "approved" || row.status === "approved_with_changes" || row.status === "reversed");
}

/**
 * Stored facts about the support agent (ADDENDUM-02 B2): its refund limit was raised from $300.00 to $500.00 on Sep 7,
 * and on Oct 2 its model changed. Warg then tightened the limit to $250.00 until 50 clean decisions, and restored it.
 * The record is generated under these limits, so the autonomy chart and the banner are counted, not drawn.
 */
export const LIMIT_RAISED_AT = "2026-09-07T09:00:00-04:00";
export const MODEL_CHANGE = { agentId: "agt_support", at: "2026-10-02T06:00:00-04:00", from: "2026-08-14", to: "2026-10-02", actionTypeId: "refund", normal: 500, tightened: 250, cleanNeeded: 50 };
function limitAt(t: Template, at: Date) {
  if (t.agentId !== "agt_support" || t.type !== "refund") return t.limit;
  const iso = at.toISOString();
  if (iso < new Date(LIMIT_RAISED_AT).toISOString()) return 300;
  if (iso < new Date(MODEL_CHANGE.at).toISOString()) return 500;
  return MODEL_CHANGE.tightened;
}

function makeRow(r: () => number, t: Template, at: Date): DecisionRow {
  const raw = t.amount ? t.amount[0] + Math.pow(r(), 2.2) * (t.amount[1] - t.amount[0]) : undefined;
  // After the model change the support agent proposes larger refunds.
  const drift = t.agentId === MODEL_CHANGE.agentId && t.type === MODEL_CHANGE.actionTypeId && at.toISOString() >= new Date(MODEL_CHANGE.at).toISOString() ? 1.38 : 1;
  const amount = raw != null ? Math.round(raw * drift * 100) / 100 : undefined;
  const limit = limitAt(t, at);
  const subject = t.subjects.kind === "customer" && t.subjects.names === customers ? pickCustomer(r) : pick(r, t.subjects.names);
  const actionId = makeId(r, "act");
  const id = makeId(r, "dec");
  const auto = limit != null ? amount != null && amount <= limit : r() < (t.autoShare ?? 0);
  // How far over the limit: just over is almost always approved, far over is often changed or rejected.
  const over = limit != null && amount != null ? amount / limit : 1;

  let status: DecisionStatus;
  const roll = r();
  if (auto) status = roll < 0.93 ? "approved" : roll < 0.995 ? "approved_with_changes" : "reversed";
  else if (over <= 2) status = roll < 0.9 ? "approved" : roll < 0.97 ? "approved_with_changes" : roll < 0.995 ? "rejected" : "reversed";
  else status = roll < 0.58 ? "approved" : roll < 0.78 ? "approved_with_changes" : roll < 0.9 ? "rejected" : roll < 0.98 ? "blocked" : "reversed";

  const byPolicy = auto && status !== "rejected";
  // Only someone with enough authority approves (ADDENDUM-02 C2): above it, the item went up the chain.
  const allowed = (u: string) => {
    const a = defaultAuthority[u];
    return !!a && a.types.includes(t.type) && (a.max == null || amount == null || amount <= a.max);
  };
  const preferred = t.approver === "usr_maya" ? ["usr_maya", "usr_maya", "usr_maya", "usr_priya"] : [t.approver];
  const within = preferred.filter(allowed);
  const approverPool = within.length ? within : [authorityChain.find(allowed) ?? "usr_priya"];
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

  const minutesBack = (NOW.getTime() - at.getTime()) / 60_000;
  const outcomeRoll = r();
  const outcome =
    status === "rejected" || status === "blocked"
      ? undefined
      : minutesBack < 60 * 24 * 2
        ? { status: "pending" as const, note: "Checking for 7 days", checkedAt: NOW.toISOString() }
        : status === "reversed"
          ? { status: "bad" as const, note: "Reversed after the customer disputed it", checkedAt: decidedAt.toISOString() }
          : outcomeRoll < 0.994
            ? { status: "good" as const, note: t.subjects.kind === "customer" ? "No further contact in 7 days" : "Completed as expected", checkedAt: decidedAt.toISOString() }
            : { status: "bad" as const, note: "Customer contacted support again", checkedAt: decidedAt.toISOString() };

  return { id, actionId, action, status, decidedBy, policyId: t.policyId, policyVersion: t.policyVersion, reason, decidedAt: decidedAt.toISOString(), customerId, outcome, timeline: [], hash: hashHex(r) };
}

/** A working-hours time inside [start, end), leaving room for a person to decide before `end`. */
function timeIn(r: () => number, start: number, end: number) {
  for (;;) {
    const day = Math.floor(start / 86_400_000) * 86_400_000 + Math.floor(r() * Math.ceil((end - start) / 86_400_000)) * 86_400_000;
    // 7:00 to 22:00 in the workspace time zone (UTC-4).
    const t = day + (11 + r() * 15) * 3_600_000;
    if (t >= start && t + 60 * 60_000 < end) return new Date(t);
  }
}

/** When the tightened limit was lifted: the time of the 50th clean decision. Counted during the build. */
export const recovery: { at?: string } = {};

function build(): DecisionRow[] {
  const r = rng(20261018);
  const total = templates.reduce((s, t) => s + t.weight, 0);
  const rows: DecisionRow[] = [];

  for (const m of RECORD_MONTHS) {
    const start = new Date(m.start).getTime();
    const end = new Date(m.end).getTime();
    // Dana Whitfield's refund is a fixed October record, so October generates one fewer.
    const target = m.period === "2026-10" ? m.moneyActions - 1 : m.moneyActions;
    let moved = 0;
    while (moved < target) {
      let w = r() * total;
      const t = templates.find((x) => (w -= x.weight) < 0) ?? templates[0]!;
      const row = makeRow(r, t, timeIn(r, start, end));
      if (movedMoney(row)) moved++;
      rows.push(row);
    }
  }

  // Recovery after the model change: once 50 refunds were approved unchanged with no bad outcome, the $500.00 limit returned.
  // Later refunds up to $500.00 that people approved are what the policy would have approved on its own.
  const tightened = rows
    .filter((x) => x.action.agentId === MODEL_CHANGE.agentId && x.action.type === MODEL_CHANGE.actionTypeId && x.action.requestedAt >= new Date(MODEL_CHANGE.at).toISOString())
    .sort((a, b) => (a.decidedAt ?? a.action.requestedAt).localeCompare(b.decidedAt ?? b.action.requestedAt));
  let clean = 0;
  // Count in the order decisions happened. The limit lifts at the 50th clean one.
  for (const x of tightened) {
    if (x.decidedBy?.kind === "user" && x.status === "approved" && x.outcome?.status !== "bad" && ++clean === MODEL_CHANGE.cleanNeeded) {
      recovery.at = x.decidedAt;
      break;
    }
  }
  for (const x of tightened) {
    // Only refunds proposed after the limit lifted were under the restored $500.00 limit.
    if (!recovery.at || x.action.requestedAt <= recovery.at) continue;
    if (x.decidedBy?.kind !== "user" || (x.action.amount ?? 0) > MODEL_CHANGE.normal) continue;
    if (x.status === "rejected") {
      // A refund a person rejected was over the restored limit too.
      const amt = Math.round((MODEL_CHANGE.normal + 40 + (x.action.amount ?? 0)) * 100) / 100;
      Object.assign(x.action, { amount: amt, summary: `Refund ${money(amt)} to ${x.action.subject.name}` });
      continue;
    }
    x.decidedBy = { kind: "policy", policyId: x.policyId, version: x.policyVersion };
    x.status = "approved";
    x.reason = "Within the automatic limit";
    x.decidedAt = new Date(new Date(x.action.requestedAt).getTime() + 1000).toISOString();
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
  if (row.decidedBy?.kind === "user" && row.status !== "rejected") {
    const who = row.decidedBy.userId;
    const a = defaultAuthority[who];
    const limit = a?.max == null ? "any amount" : `up to ${money(a.max)}`;
    events.push({ id: `${row.id}_auth`, decisionId: row.id, at: row.decidedAt!, actor: { kind: "system", name: "Warg" }, type: "decision", subtype: "authority", text: `Authority check passed: ${userById[who]?.name ?? who} can approve ${row.action.type.replace(/_/g, " ")}s of ${limit}.` });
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
