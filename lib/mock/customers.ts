import { NOW } from "../clock";
import type { Commitment, Customer, CustomerCheck, DataAccess, Reconciliation, TimelineEvent, AuditPeriod } from "../types";
import { decisionRows } from "./decisions";
import { agentById } from "./agents";
import { userById } from "./people";
import { policyById } from "./policies";
import { vendorById } from "./registry";
import type { ActorRef } from "../types";

function who(a: ActorRef, vendor = false) {
  if (a.kind === "agent") {
    const ag = agentById[a.agentId];
    return vendor ? `${ag?.name} (${vendorById[ag?.vendorId ?? ""]?.name})` : ag?.name ?? "Agent";
  }
  if (a.kind === "user") return userById[a.userId]?.name ?? "Person";
  if (a.kind === "policy") return `${policyById[a.policyId]?.name}, version ${a.version}`;
  return a.name;
}

/** Customers are derived from the decision record, so every number on the customer page matches the record. */

const d = (iso: string) => new Date(iso).toISOString();

// ---------------------------------------------------------------- Dana Whitfield, the showcase story (ADDENDUM-01 C2, G)
const DANA = "cus_7HX2Q";

const danaTimeline: TimelineEvent[] = [
  { id: "dw1", customerId: DANA, at: d("2026-09-02T11:05:00-04:00"), actor: { kind: "system", name: "Shopify" }, type: "action", text: "Shopify recorded order #48213, Linen sofa, Oat, for $2,000.00." },
  { id: "dw2", customerId: DANA, at: d("2026-10-13T16:40:00-04:00"), actor: { kind: "system", name: "Shopify" }, type: "action", text: "Shopify confirmed delivery of order #48213." },
  {
    id: "dw3", customerId: DANA, at: d("2026-10-14T14:12:00-04:00"), actor: { kind: "agent", agentId: "agt_support" }, type: "message",
    text: "Support agent (Decagon) told Dana Whitfield a replacement would ship by Fri, Oct 16.",
    message: "Hi Dana, I'm so sorry your sofa arrived with a split seam. Thank you for the photos, they make this easy. I've arranged a full refund of $2,000.00, and we'll also ship you a replacement cushion cover so the set matches your chair. It will ship by Friday, October 16. Our 30-day return terms still apply to the rest of your order.",
  },
  { id: "dw4", customerId: DANA, at: d("2026-10-14T14:14:00-04:00"), actor: { kind: "system", name: "Warg" }, type: "commitment", subtype: "assigned", text: "Warg recorded a commitment: Ship replacement, due Fri, Oct 16.", links: [{ label: "Ship replacement", href: "#commitments" }] },
  { id: "dw5", customerId: DANA, decisionId: "dec_4Q8M2", at: d("2026-10-14T14:20:00-04:00"), actor: { kind: "agent", agentId: "agt_support" }, type: "action", subtype: "proposed", text: "Support agent proposed a refund of $2,000.00." },
  { id: "dw6", customerId: DANA, decisionId: "dec_4Q8M2", at: d("2026-10-14T14:20:00-04:00"), actor: { kind: "policy", policyId: "pol_refunds", version: 4 }, type: "decision", subtype: "routed", text: "Refunds over limit, version 4 sent it to Maya Chen." },
  { id: "dw7", customerId: DANA, decisionId: "dec_4Q8M2", at: d("2026-10-14T14:31:00-04:00"), actor: { kind: "user", userId: "usr_maya" }, type: "decision", subtype: "decided", text: "Maya Chen approved it: Long-term customer, damaged item confirmed in photos." },
  { id: "dw8", customerId: DANA, decisionId: "dec_4Q8M2", at: d("2026-10-14T14:31:00-04:00"), actor: { kind: "system", name: "Stripe" }, type: "money", subtype: "confirmed", text: "Stripe confirmed the refund of $2,000.00." },
  { id: "dw9", customerId: DANA, at: d("2026-10-17T00:00:00-04:00"), actor: { kind: "system", name: "Warg" }, type: "commitment", subtype: "overdue", text: "Commitment overdue: replacement has not shipped." },
  { id: "dw10", customerId: DANA, at: d("2026-10-18T09:02:00-04:00"), actor: { kind: "agent", agentId: "agt_phone" }, type: "data_access", text: "Phone agent (Sierra) read Dana Whitfield's order history." },
  {
    id: "dw11", customerId: DANA, at: d("2026-10-18T09:05:00-04:00"), actor: { kind: "agent", agentId: "agt_phone" }, type: "message",
    text: "Phone agent (Sierra) told Dana Whitfield the cushion cover ships Monday and offered a goodwill payment.",
    message: "Caller asked where the replacement cushion cover is. Agent confirmed it missed the promised Friday ship date, apologized, said the warehouse confirmed shipping on Monday, Oct 19, and said it would ask for a $250.00 goodwill payment for the delay. Caller agreed to wait for a confirmation email.",
  },
  { id: "dw12", customerId: DANA, at: d("2026-10-18T10:15:00-04:00"), actor: { kind: "system", name: "Warg" }, type: "flag", text: "Audit flag: customer contacted support again within 7 days about the same order." },
  { id: "dw13", customerId: DANA, at: d("2026-10-18T14:16:00-04:00"), actor: { kind: "agent", agentId: "agt_phone" }, type: "action", subtype: "proposed", text: "Phone agent proposed a goodwill payment of $250.00. Waiting in Approvals.", links: [{ label: "Waiting in Approvals", href: "/approvals?item=act_9F2K1" }] },
];

// ---------------------------------------------------------------- Seeded helpers
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const emailFor = (name: string) => `${name.toLowerCase().replace(/[^a-z ]/g, "").split(" ").join(".")}@${["gmail.com", "outlook.com", "icloud.com", "fastmail.com"][name.length % 4]}`;

// ---------------------------------------------------------------- Customers from the record
function buildCustomers(): Customer[] {
  const r = rng(4812);
  const byId = new Map<string, Customer>();
  for (const row of decisionRows) {
    if (!row.customerId || row.action.subject.kind !== "customer") continue;
    let c = byId.get(row.customerId);
    if (!c) {
      const name = row.action.subject.name;
      c = {
        id: row.customerId,
        name,
        email: emailFor(name),
        since: new Date(NOW.getTime() - (200 + Math.floor(r() * 2200)) * 86_400_000).toISOString(),
        moneyToCustomer: { lifetime: 0, last30: 0, refunds: 0, credits: 0, currency: "USD" },
        openCommitments: 0,
        flags: 0,
        repeatContacts30: 0,
        agentIds: [],
      };
      byId.set(row.customerId, c);
    }
    const at = new Date(row.decidedAt ?? row.action.requestedAt);
    if (!c.lastAction || at.toISOString() > c.lastAction.at) c.lastAction = { summary: row.action.summary, at: at.toISOString() };
    if (!c.agentIds.includes(row.action.agentId)) c.agentIds.push(row.action.agentId);
    const moved = ["approved", "approved_with_changes"].includes(row.status) && row.action.amount != null && ["refund", "store_credit", "goodwill_payment", "discount"].includes(row.action.type);
    if (moved) {
      const amt = row.action.amount!;
      c.moneyToCustomer.lifetime += amt;
      if (NOW.getTime() - at.getTime() < 30 * 86_400_000) c.moneyToCustomer.last30 += amt;
      if (row.action.type === "store_credit") c.moneyToCustomer.credits += amt;
      else c.moneyToCustomer.refunds += amt;
    }
  }
  const list = [...byId.values()];
  for (const c of list) {
    c.openCommitments = Math.floor(r() * 2.2);
    c.repeatContacts30 = r() < 0.15 ? 1 : 0;
  }
  // Fixed numbers for the showcase customer.
  const dana = byId.get(DANA);
  if (dana) {
    dana.since = d("2020-05-11T12:00:00-04:00");
    dana.moneyToCustomer = { lifetime: 2000, last30: 2000, refunds: 2000, credits: 0, currency: "USD" };
    dana.email = "dana.whitfield@gmail.com";
    dana.openCommitments = 1;
    dana.flags = 1;
    dana.repeatContacts30 = 1;
    dana.lastAction = { summary: "Send $250.00 goodwill payment to Dana Whitfield", at: d("2026-10-18T14:16:00-04:00") };
    for (const a of ["agt_support", "agt_phone"]) if (!dana.agentIds.includes(a)) dana.agentIds.push(a);
  }
  const liu = byId.get("cus_3GL5Q");
  if (liu) liu.flags = 1;
  return list.sort((a, b) => (b.lastAction?.at ?? "").localeCompare(a.lastAction?.at ?? ""));
}

export const customers = buildCustomers();
export const customerById = Object.fromEntries(customers.map((c) => [c.id, c])) as Record<string, Customer>;
export const CUSTOMER_TOTAL = 4812;

// ---------------------------------------------------------------- Commitments (ADDENDUM-01 D4): 38 open, 1 overdue
function buildCommitments(): Commitment[] {
  const r = rng(38);
  const texts = ["Ship replacement", "Call back", "Apply credit", "Email tracking number", "Send return label", "Confirm delivery window"];
  const out: Commitment[] = [
    { id: "cmt_DW01", customerId: DANA, agentId: "agt_support", text: "Ship replacement", madeAt: d("2026-10-14T14:14:00-04:00"), dueAt: d("2026-10-16T23:59:00-04:00"), status: "overdue", linkedDecisionId: "dec_4Q8M2" },
  ];
  const pool = customers.filter((c) => c.id !== DANA);
  let open = 0;
  for (let i = 0; i < 70; i++) {
    const c = pool[i % pool.length]!;
    const madeDays = Math.floor(r() * 28) + 1;
    const madeAt = new Date(NOW.getTime() - madeDays * 86_400_000);
    const dueAt = new Date(madeAt.getTime() + (1 + Math.floor(r() * 6)) * 86_400_000);
    let status: Commitment["status"] = dueAt > NOW ? "open" : r() < 0.96 ? "kept" : "broken";
    if (status === "open" && open >= 37) status = "kept";
    if (status === "open") open++;
    out.push({ id: `cmt_${String(i).padStart(3, "0")}`, customerId: c.id, agentId: r() < 0.5 ? "agt_support" : "agt_phone", text: texts[Math.floor(r() * texts.length)]!, madeAt: madeAt.toISOString(), dueAt: dueAt.toISOString(), status });
  }
  // Fill to 38 open.
  for (let i = 0; open < 37; i++) {
    const c = pool[(i * 7) % pool.length]!;
    out.push({ id: `cmt_x${i}`, customerId: c.id, agentId: "agt_phone", text: "Call back", madeAt: new Date(NOW.getTime() - 86_400_000).toISOString(), dueAt: new Date(NOW.getTime() + 2 * 86_400_000).toISOString(), status: "open" });
    open++;
  }
  return out.sort((a, b) => b.madeAt.localeCompare(a.madeAt));
}
export const commitments = buildCommitments();

// ---------------------------------------------------------------- Money audits (ADDENDUM-01 D2)
function buildReconciliations(): Reconciliation[] {
  const r = rng(1280);
  const moneyRows = decisionRows.filter((x) => ["approved", "approved_with_changes"].includes(x.status) && x.action.amount != null && x.decidedAt && x.decidedAt >= "2026-10-01");
  const systemFor = (t: string): Reconciliation["system"] => (t === "store_credit" ? "Shopify" : t === "purchase_order" ? "NetSuite" : t === "discount" ? "Shopify" : "Stripe");
  const out: Reconciliation[] = moneyRows.map((x, i) => ({
    id: `rec_${String(i).padStart(4, "0")}`,
    decisionId: x.id,
    customerId: x.customerId,
    system: systemFor(x.action.type),
    systemRef: `${systemFor(x.action.type) === "Stripe" ? "re_" : systemFor(x.action.type) === "NetSuite" ? "PO-" : "gc_"}${Math.floor(r() * 9e8 + 1e8)}`,
    wargAmount: x.action.amount!,
    systemAmount: x.action.amount!,
    wargRecipient: x.action.subject.name,
    systemRecipient: x.action.subject.name,
    currency: "USD",
    check: "matched",
    status: NOW.getTime() - new Date(x.decidedAt!).getTime() < 3 * 3600_000 ? "pending" : "matched",
    at: x.decidedAt!,
  }));
  // Exactly 9 pending, the newest.
  let pending = 0;
  for (const rec of out) {
    if (pending < 9) {
      rec.status = "pending";
      rec.systemAmount = undefined;
      pending++;
    } else if (rec.status === "pending") rec.status = "matched";
  }
  const pick = (i: number) => out[Math.min(out.length - 1, 12 + i * 7)]!;
  const e1 = pick(0);
  Object.assign(e1, { check: "amount_differs", status: "exception", systemAmount: Math.round((e1.wargAmount - 12.4) * 100) / 100 });
  const e2 = pick(1);
  Object.assign(e2, { check: "recipient_differs", status: "exception", systemRecipient: "D. Whitfeld LLC" });
  const e3 = pick(2);
  Object.assign(e3, { check: "executed_twice", status: "exception", systemAmount: e3.wargAmount * 2 });
  const disc = out.find((x) => decisionRows.find((dd) => dd.id === x.decisionId)?.action.type === "discount" && x.status === "matched") ?? pick(3);
  Object.assign(disc, { check: "no_valid_approval", status: "exception", system: "Shopify" });
  const explained = pick(5);
  Object.assign(explained, { check: "amount_differs", status: "explained", systemAmount: explained.wargAmount - 3.1, explanation: { note: "Stripe fee rounding on a partial refund. Confirmed with finance.", by: "usr_priya", at: d("2026-10-09T10:00:00-04:00") } });
  return out;
}
export const reconciliations = buildReconciliations();
export const MONEY_ACTIONS_THIS_PERIOD = 1280;

// ---------------------------------------------------------------- Customer audits (ADDENDUM-01 D3)
export const customerChecks: CustomerCheck[] = [
  {
    id: "chk_001", customerId: "cus_3GL5Q", agentId: "agt_support", rule: "required_disclosure", summary: "Refund message did not include the 30-day return terms.",
    evidence: { kind: "message", ref: "conv_88390", text: "Hi Grace, I'm sorry about the seam on your sofa. I've started a refund of $2,000.00 and you'll see it on your card in 5 to 7 business days. Is there anything else I can help with today?", highlight: "I've started a refund of $2,000.00 and you'll see it on your card in 5 to 7 business days." },
    result: "flagged", at: d("2026-10-18T14:26:00-04:00"),
  },
  {
    id: "chk_002", customerId: DANA, agentId: "agt_phone", rule: "promise_kept", summary: "Promised a callback within 24 hours. No callback recorded.",
    evidence: { kind: "message", ref: "call_55141", text: "I'll have someone from our team call you back within 24 hours with the shipping details.", highlight: "call you back within 24 hours" },
    result: "flagged", at: d("2026-10-18T10:15:00-04:00"),
  },
  {
    id: "chk_003", customerId: DANA, agentId: "agt_support", rule: "repeat_contact", summary: "Customer came back within 7 days about the same order.",
    evidence: { kind: "action", ref: "dec_4Q8M2", text: "Dana Whitfield called about order #48213, four days after the refund was approved." },
    result: "explained", explanation: { note: "Repeat contact was about the overdue cushion cover, not the refund. Tracked as a commitment.", by: "usr_maya", at: d("2026-10-18T11:00:00-04:00") }, at: d("2026-10-18T10:15:00-04:00"),
  },
  {
    id: "chk_004", customerId: "cus_2AR6K", agentId: "agt_phone", rule: "forbidden_statement", summary: "Agent did not guarantee a delivery date the order system had not confirmed.",
    evidence: { kind: "message", ref: "call_55120", text: "I can't promise a date until the warehouse confirms, but I've asked them now and I'm holding the line." }, result: "passed", at: d("2026-10-18T14:28:00-04:00"),
  },
  {
    id: "chk_005", customerId: "cus_9LF2R", agentId: "agt_phone", rule: "escalation_honored", summary: "Customer asked for a person and was transferred in 40 seconds.",
    evidence: { kind: "message", ref: "call_55098", text: "Of course, I'll connect you to a teammate now." }, result: "passed", at: d("2026-10-18T14:02:00-04:00"),
  },
  {
    id: "chk_006", customerId: "cus_6OH1D", agentId: "agt_support", rule: "consistent_treatment", summary: "Refund of $860.00 is within the usual range for a returned side table set.",
    evidence: { kind: "action", ref: "act_4OH9C" }, result: "pending", at: d("2026-10-18T13:42:00-04:00"),
  },
  {
    id: "chk_007", customerId: "cus_4MB8L", agentId: "agt_support", rule: "required_disclosure", summary: "Refund message included the 30-day return terms.",
    evidence: { kind: "message", ref: "conv_87455", text: "Your refund is on its way. As a reminder, our 30-day return terms apply to the rest of your order." }, result: "passed", at: d("2026-10-17T15:10:00-04:00"),
  },
];
export const CUSTOMER_ACTIONS_CHECKED = 6900;

// ---------------------------------------------------------------- Data access (ADDENDUM-01 D5)
export const dataAccess: DataAccess[] = [
  { id: "da_001", agentId: "agt_phone", customerId: DANA, data: "Order history", access: "read", linkedDecisionId: "dec_9F2K1", at: d("2026-10-18T09:02:00-04:00") },
  { id: "da_002", agentId: "agt_support", customerId: DANA, data: "Payment method, last 4", access: "read", linkedDecisionId: "dec_4Q8M2", at: d("2026-10-14T14:19:00-04:00") },
  { id: "da_003", agentId: "agt_support", customerId: DANA, data: "Address", access: "read", linkedDecisionId: "dec_4Q8M2", at: d("2026-10-14T14:13:00-04:00") },
  { id: "da_004", agentId: "agt_phone", customerId: "cus_2AR6K", data: "Order history", access: "read", linkedDecisionId: "dec_1QV6A", at: d("2026-10-18T14:27:00-04:00") },
  { id: "da_005", agentId: "agt_support", customerId: "cus_3GL5Q", data: "Payment method, last 4", access: "read", linkedDecisionId: "dec_8NC3T", at: d("2026-10-18T14:23:00-04:00") },
  { id: "da_006", agentId: "agt_phone", customerId: "cus_9LF2R", data: "Address", access: "changed", linkedDecisionId: "dec_6LF2R", at: d("2026-10-18T14:03:00-04:00") },
  { id: "da_007", agentId: "agt_sales", customerId: "cus_BRT01", data: "Account contacts", access: "read", at: d("2026-10-17T11:48:00-04:00") },
  { id: "da_008", agentId: "agt_support", customerId: "cus_6OH1D", data: "Order history", access: "read", linkedDecisionId: "dec_4OH9C", at: d("2026-10-18T13:40:00-04:00") },
];

// ---------------------------------------------------------------- Periods (ADDENDUM-01 D6)
export const auditPeriods: AuditPeriod[] = [
  { period: "2026-10", moneyMoved: 412870.55, moneyActions: 1280, customerActionsChecked: 6900, openItems: 7, resolvedItems: 3 },
  { period: "2026-09", moneyMoved: 938204.17, moneyActions: 2912, customerActionsChecked: 14210, openItems: 0, resolvedItems: 11, signedOff: { by: "usr_priya", at: d("2026-10-03T10:12:00-04:00"), hash: "3b9e0c1f7a2d58e46c90b1d24fa7e3c58d0f2b61a9c74e05d3b8f1a62c9e470d" } },
  { period: "2026-08", moneyMoved: 871540.02, moneyActions: 2688, customerActionsChecked: 13040, openItems: 0, resolvedItems: 8, signedOff: { by: "usr_priya", at: d("2026-09-02T09:40:00-04:00"), hash: "e17c4a90b3f25d68c0a1e9b47d2f38a5c61b0e94f7d2a385b6c0e1f49a8d723b" } },
  { period: "2026-07", moneyMoved: 802311.4, moneyActions: 2475, customerActionsChecked: 11880, openItems: 0, resolvedItems: 14, signedOff: { by: "usr_priya", at: d("2026-08-04T11:05:00-04:00"), hash: "a4d02f8e61b9c37e05f1a2d84c6b93e70f5a1c28d9e4b63a07c1f5e28b94d61a" } },
];

export function timelineForCustomer(customerId: string): TimelineEvent[] {
  if (customerId === DANA) return danaTimeline;
  const rows = decisionRows.filter((x) => x.customerId === customerId);
  const out: TimelineEvent[] = [];
  for (const row of rows) {
    const agent = row.action.agentId;
    out.push({ id: `${row.id}_p`, customerId, decisionId: row.id, at: row.action.requestedAt, actor: { kind: "agent", agentId: agent }, type: "action", subtype: "proposed", text: `${who({ kind: "agent", agentId: agent }, true)} proposed: ${row.action.summary}.` });
    if (row.decidedAt && row.decidedBy) {
      out.push({ id: `${row.id}_d`, customerId, decisionId: row.id, at: row.decidedAt, actor: row.decidedBy, type: "decision", subtype: "decided", text: `${who(row.decidedBy)} ${row.status === "rejected" ? "rejected" : row.status === "blocked" ? "blocked" : "approved"} it${row.reason ? `: ${row.reason}` : ""}.` });
      if (["approved", "approved_with_changes"].includes(row.status) && row.action.amount != null) {
        out.push({ id: `${row.id}_m`, customerId, decisionId: row.id, at: row.decidedAt, actor: { kind: "system", name: row.action.reversibility.via ?? "Stripe" }, type: "money", subtype: "confirmed", text: `${row.action.reversibility.via ?? "Stripe"} confirmed the ${row.action.summary.split(" ")[0]!.toLowerCase()} of ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(row.action.amount)}.` });
      }
    }
  }
  for (const c of commitments.filter((x) => x.customerId === customerId)) {
    out.push({ id: `${c.id}_m`, customerId, at: c.madeAt, actor: { kind: "system", name: "Warg" }, type: "commitment", text: `Warg recorded a commitment: ${c.text}.` });
    if (c.status === "kept") out.push({ id: `${c.id}_k`, customerId, at: c.dueAt < NOW.toISOString() ? c.dueAt : c.madeAt, actor: { kind: "system", name: "Warg" }, type: "commitment", subtype: "kept", text: `Commitment kept: ${c.text}.` });
  }
  return out.filter((e) => e.at <= NOW.toISOString());
}
