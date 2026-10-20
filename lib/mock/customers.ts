import { NOW } from "../clock";
import type { Commitment, Customer, CustomerCheck, DataAccess, Reconciliation, TimelineEvent, AuditPeriod } from "../types";
import { decisionRows, movedMoney, RECORD_MONTHS } from "./decisions";
import { periodOf } from "../metrics";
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

/**
 * Every customer, commitment, check, data access, and money check is generated from the decision record with a seeded
 * generator, and every number on screen is counted from these lists (ADDENDUM-02 A1). Nothing here is a typed-in total.
 */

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
const pickOf = <T,>(r: () => number, arr: readonly T[]) => arr[Math.floor(r() * arr.length)]!;
const plus = (iso: string, minutes: number) => new Date(new Date(iso).getTime() + minutes * 60_000).toISOString();
const NOW_ISO = NOW.toISOString();
const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

const emailFor = (name: string) => `${name.toLowerCase().replace(/[^a-z ]/g, "").split(" ").join(".")}@${["gmail.com", "outlook.com", "icloud.com", "fastmail.com"][name.length % 4]}`;


const customerRows = decisionRows.filter((x) => x.customerId && x.action.subject.kind === "customer");
const rowById = new Map(decisionRows.map((x) => [x.id, x]));
const idForName = new Map(customerRows.map((x) => [x.action.subject.name, x.customerId!]));

// ---------------------------------------------------------------- Conversations: customer contact that did not need a decision
/** Agents answer far more customers than they act for. Each conversation is a checked customer action (ADDENDUM-02 A1.1). */
export type Conversation = { id: string; customerId: string; customerName: string; agentId: string; at: string; topic: string; text: string };
const topics = [
  { topic: "where an order is", text: (n: string) => `Hi ${n}, your order left our warehouse this morning. The tracking link is in your email, and it should arrive within 3 business days.` },
  { topic: "how returns work", text: (n: string) => `Happy to help, ${n}. You can return any item within 30 days. I've emailed you a prepaid label, and our 30-day return terms apply.` },
  { topic: "a delivery date", text: (n: string) => `Thanks for checking, ${n}. The warehouse has not confirmed a date yet, so I can't promise one, but I've asked them and will email you as soon as they do.` },
  { topic: "fabric care", text: (n: string) => `Good question, ${n}. Spot clean with a damp cloth and mild soap, and keep the cushions out of direct sun to stop fading.` },
  { topic: "changing an address", text: (n: string) => `Done, ${n}. I've updated the delivery address on your open order. You'll get a confirmation email in a few minutes.` },
  { topic: "a missing part", text: (n: string) => `Sorry about that, ${n}. I've arranged for the missing bracket to ship today at no cost. It should arrive in 2 to 4 business days.` },
  { topic: "speaking to a person", text: (n: string) => `Of course, ${n}. I'll connect you to a teammate now.` },
] as const;
/** Conversations per month, sized so October checks more than 3,000 customer actions. */
const CONVERSATIONS: Record<string, number> = { "2026-07": 3020, "2026-08": 3260, "2026-09": 3410, "2026-10": 2040 };

function buildConversations(): Conversation[] {
  const r = rng(3000);
  const names = [...new Set(customerRows.map((x) => x.action.subject.name))];
  // Regulars talk to agents more: weight people who already appear often in the record.
  const freq = new Map<string, number>();
  for (const x of customerRows) freq.set(x.action.subject.name, (freq.get(x.action.subject.name) ?? 0) + 1);
  const weighted = names.flatMap((n) => Array.from({ length: Math.min(6, freq.get(n) ?? 1) }, () => n));
  const out: Conversation[] = [];
  for (const m of RECORD_MONTHS) {
    const start = new Date(m.start).getTime();
    const end = new Date(m.end).getTime() - 30 * 60_000;
    for (let i = 0; i < CONVERSATIONS[m.period]!; i++) {
      const name = pickOf(r, weighted);
      const t = pickOf(r, topics);
      // Conversations happen between 7:00 and 22:00 in the workspace time zone (UTC-4).
      const day = Math.floor((start + r() * (end - start)) / 86_400_000) * 86_400_000;
      const t0 = day + (11 + r() * 15) * 3_600_000;
      if (t0 < start || t0 >= end) {
        i--;
        continue;
      }
      const at = new Date(t0).toISOString();
      const first = name.split(" ")[0]!;
      const cid = idForName.get(name)!;
      out.push({ id: `${r() < 0.55 ? "conv" : "call"}_${String(60000 + out.length)}`, customerId: cid, customerName: name, agentId: r() < 0.6 ? "agt_support" : "agt_phone", at, topic: t.topic, text: t.text(first) });
    }
  }
  return out.sort((a, b) => b.at.localeCompare(a.at));
}
export const conversations = buildConversations();

// ---------------------------------------------------------------- Commitments (ADDENDUM-02 A1.1): varied types, linked to real decisions
const commitmentKinds = [
  { kind: "replacement", text: "Ship replacement", days: [3, 6] },
  { kind: "refund_timing", text: "Refund lands within 5 business days", days: [5, 7] },
  { kind: "callback", text: "Call back within 24 hours", days: [1, 1] },
  { kind: "credit", text: "Apply store credit to the account", days: [1, 2] },
  { kind: "delivery_window", text: "Confirm the delivery window", days: [2, 4] },
  { kind: "account_fix", text: "Fix the email address on the account", days: [1, 3] },
] as const;

function buildCommitments(): Commitment[] {
  const r = rng(38);
  const out: Commitment[] = [
    { id: "cmt_DW01", customerId: DANA, agentId: "agt_support", text: "Ship replacement", kind: "replacement", madeAt: d("2026-10-14T14:14:00-04:00"), dueAt: d("2026-10-16T23:59:00-04:00"), status: "overdue", linkedDecisionId: "dec_4Q8M2" },
  ];
  for (const x of customerRows) {
    if (x.customerId === DANA || !x.decidedAt || !(x.status === "approved" || x.status === "approved_with_changes")) continue;
    const isPromise = x.action.type === "customer_promise";
    if (!isPromise && r() > 0.16) continue;
    const k = isPromise ? commitmentKinds[2] : x.action.type === "refund" ? pickOf(r, [commitmentKinds[0], commitmentKinds[1], commitmentKinds[4]]) : x.action.type === "store_credit" ? pickOf(r, [commitmentKinds[3], commitmentKinds[5]]) : pickOf(r, commitmentKinds);
    const days = k.days[0] + Math.floor(r() * (k.days[1] - k.days[0] + 1));
    const dueAt = plus(x.decidedAt, days * 24 * 60);
    let status: Commitment["status"] = "open";
    let resolvedAt: string | undefined;
    if (dueAt <= NOW_ISO) {
      // Kept on time almost always. A broken promise is resolved and recorded, so it no longer blocks sign-off.
      status = r() < 0.965 ? "kept" : "broken";
      resolvedAt = status === "kept" ? plus(x.decidedAt, Math.floor(r() * days * 24 * 60)) : dueAt;
    } else if (r() < 0.35) {
      status = "kept";
      resolvedAt = plus(x.decidedAt, Math.floor(r() * Math.max(1, (NOW.getTime() - new Date(x.decidedAt).getTime()) / 60_000)));
    }
    out.push({ id: `cmt_${x.id.slice(4)}`, customerId: x.customerId!, agentId: x.action.agentId, text: k.text, kind: k.kind, madeAt: x.decidedAt, dueAt, status, resolvedAt, linkedDecisionId: x.id });
  }
  return out.sort((a, b) => b.madeAt.localeCompare(a.madeAt));
}
export const commitments = buildCommitments();

// ---------------------------------------------------------------- Customer checks (ADDENDUM-02 A1.1): one per checked customer action
const authoredChecks: CustomerCheck[] = [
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

const ruleFor = (type: string): CustomerCheck["rule"] => (type === "refund" ? "required_disclosure" : type === "customer_promise" ? "promise_kept" : type === "discount" ? "consistent_treatment" : "consistent_treatment");
const passedSummary: Record<CustomerCheck["rule"], (x: string) => string> = {
  required_disclosure: () => "Refund message included the 30-day return terms.",
  promise_kept: () => "Promise was kept on time.",
  consistent_treatment: (x) => `${x} is within the usual range for cases like this.`,
  forbidden_statement: () => "Agent did not promise a date the order system had not confirmed.",
  escalation_honored: () => "Customer asked for a person and was transferred.",
  repeat_contact: () => "No repeat contact about the same order.",
};
const conversationRule = (topic: string): CustomerCheck["rule"] => (topic === "a delivery date" ? "forbidden_statement" : topic === "speaking to a person" ? "escalation_honored" : topic === "how returns work" ? "required_disclosure" : "repeat_contact");

function buildChecks(): CustomerCheck[] {
  const r = rng(6900);
  const out: CustomerCheck[] = [...authoredChecks];
  const authoredFor = new Set(authoredChecks.map((c) => c.evidence.ref));
  let n = 0;
  const id = () => `chk_${String(1000 + n++)}`;
  for (const x of customerRows) {
    if (!x.decidedAt || x.status === "rejected" || x.status === "blocked" || authoredFor.has(x.id) || x.customerId === DANA) continue;
    const rule = ruleFor(x.action.type);
    const at = plus(x.decidedAt, 3);
    const recent = NOW.getTime() - new Date(at).getTime() < 24 * 3_600_000;
    const roll = r();
    // A flag is rare. Flags before today were all explained by a person, so only today's authored flags stay open.
    const result: CustomerCheck["result"] = recent && rule === "consistent_treatment" ? "pending" : roll < 0.004 ? "explained" : "passed";
    out.push({
      id: id(), customerId: x.customerId!, agentId: x.action.agentId, rule,
      summary: result === "explained" ? "Flagged for review, then explained." : passedSummary[rule](x.action.amount != null ? `A ${x.action.type.replace(/_/g, " ")} of ${usd(x.action.amount)}` : "This promise"),
      evidence: { kind: "action", ref: x.id, text: x.action.summary },
      result, at,
      explanation: result === "explained" ? { note: "Reviewed the conversation. The agent followed the policy; the wording was unusual, not wrong.", by: "usr_leah", at: plus(at, 600) } : undefined,
    });
  }
  for (const c of conversations) {
    const rule = conversationRule(c.topic);
    const roll = r();
    const result: CustomerCheck["result"] = roll < 0.003 ? "explained" : "passed";
    out.push({
      id: id(), customerId: c.customerId, agentId: c.agentId, rule,
      summary: result === "explained" ? "Flagged for review, then explained." : passedSummary[rule](c.topic),
      evidence: { kind: "message", ref: c.id, text: c.text },
      result, at: plus(c.at, 1),
      explanation: result === "explained" ? { note: "Wording was off script but accurate. Shared with the support lead as coaching.", by: "usr_maya", at: plus(c.at, 400) } : undefined,
    });
  }
  return out.sort((a, b) => b.at.localeCompare(a.at));
}
export const customerChecks = buildChecks();

// ---------------------------------------------------------------- Data access (ADDENDUM-01 D5), linked to the action it served
const authoredAccess: DataAccess[] = [
  { id: "da_001", agentId: "agt_phone", customerId: DANA, data: "Order history", access: "read", linkedDecisionId: "dec_9F2K1", at: d("2026-10-18T09:02:00-04:00") },
  { id: "da_002", agentId: "agt_support", customerId: DANA, data: "Payment method, last 4", access: "read", linkedDecisionId: "dec_4Q8M2", at: d("2026-10-14T14:19:00-04:00") },
  { id: "da_003", agentId: "agt_support", customerId: DANA, data: "Address", access: "read", linkedDecisionId: "dec_4Q8M2", at: d("2026-10-14T14:13:00-04:00") },
  { id: "da_004", agentId: "agt_phone", customerId: "cus_2AR6K", data: "Order history", access: "read", linkedDecisionId: "dec_1QV6A", at: d("2026-10-18T14:27:00-04:00") },
  { id: "da_005", agentId: "agt_support", customerId: "cus_3GL5Q", data: "Payment method, last 4", access: "read", linkedDecisionId: "dec_8NC3T", at: d("2026-10-18T14:23:00-04:00") },
  { id: "da_006", agentId: "agt_phone", customerId: "cus_9LF2R", data: "Address", access: "changed", linkedDecisionId: "dec_6LF2R", at: d("2026-10-18T14:03:00-04:00") },
  { id: "da_007", agentId: "agt_sales", customerId: "cus_BRT01", data: "Account contacts", access: "read", at: d("2026-10-17T11:48:00-04:00") },
  { id: "da_008", agentId: "agt_support", customerId: "cus_6OH1D", data: "Order history", access: "read", linkedDecisionId: "dec_4OH9C", at: d("2026-10-18T13:40:00-04:00") },
];

function buildDataAccess(): DataAccess[] {
  const r = rng(55);
  const out: DataAccess[] = [...authoredAccess];
  let n = 0;
  for (const x of customerRows) {
    if (x.customerId === DANA || r() > 0.55) continue;
    const data = pickOf(r, ["Order history", "Order history", "Address", "Payment method, last 4"] as const);
    out.push({ id: `da_${String(1000 + n++)}`, agentId: x.action.agentId, customerId: x.customerId!, data, access: "read", linkedDecisionId: x.id, at: plus(x.action.requestedAt, -1) });
  }
  return out.sort((a, b) => b.at.localeCompare(a.at));
}
export const dataAccess = buildDataAccess();

// ---------------------------------------------------------------- Money checks (ADDENDUM-01 D2): one per executed money action
const systemFor = (t: string): Reconciliation["system"] => (t === "store_credit" || t === "discount" ? "Shopify" : t === "purchase_order" ? "NetSuite" : "Stripe");
/** A money action is pending until the system confirms it, which takes up to two hours. */
const CONFIRM_MINUTES = 120;

function buildReconciliations(): Reconciliation[] {
  const r = rng(1280);
  const out: Reconciliation[] = decisionRows.filter(movedMoney).map((x) => {
    const sys = systemFor(x.action.type);
    const pending = NOW.getTime() - new Date(x.decidedAt!).getTime() < CONFIRM_MINUTES * 60_000;
    return {
      id: `rec_${x.id.slice(4)}`,
      decisionId: x.id,
      customerId: x.customerId,
      system: sys,
      systemRef: `${sys === "Stripe" ? "re_" : sys === "NetSuite" ? "PO-" : "gc_"}${Math.floor(r() * 9e8 + 1e8)}`,
      wargAmount: x.action.amount!,
      systemAmount: pending ? undefined : x.action.amount!,
      wargRecipient: x.action.subject.name,
      systemRecipient: pending ? undefined : x.action.subject.name,
      currency: "USD",
      check: "matched" as const,
      status: pending ? ("pending" as const) : ("matched" as const),
      at: x.decidedAt!,
    };
  });
  // Exceptions: a few per month. Past months were all explained before sign-off. October keeps four open and one explained.
  const typeOf = (rec: Reconciliation) => rowById.get(rec.decisionId)!.action.type;
  for (const m of RECORD_MONTHS) {
    const pool = out.filter((x) => x.status === "matched" && periodOf(x.at) === m.period && x.at < plus(NOW_ISO, -3 * 24 * 60));
    const take = (i: number, want?: (x: Reconciliation) => boolean) => {
      const list = want ? pool.filter(want) : pool;
      return list[Math.floor((i * 0.137 + 0.05) * list.length) % list.length]!;
    };
    const past = m.period !== "2026-10";
    const explain = (rec: Reconciliation, note: string) => Object.assign(rec, { status: "explained", explanation: { note, by: "usr_priya", at: plus(rec.at, 3 * 24 * 60) } });
    const e1 = take(1);
    Object.assign(e1, { check: "amount_differs", status: "exception", systemAmount: Math.round((e1.wargAmount - 12.4) * 100) / 100 });
    const e2 = take(2);
    Object.assign(e2, { check: "recipient_differs", status: "exception", systemRecipient: `${e2.wargRecipient!.split(" ")[0]![0]}. ${e2.wargRecipient!.split(" ").slice(1).join(" ")} LLC` });
    const e3 = take(3, (x) => typeOf(x) === "refund");
    Object.assign(e3, { check: "executed_twice", status: "exception", systemAmount: Math.round(e3.wargAmount * 200) / 100 });
    const e4 = take(4, (x) => typeOf(x) === "discount");
    Object.assign(e4, { check: "no_valid_approval", status: "exception" });
    const e5 = take(5);
    Object.assign(e5, { check: "amount_differs", status: "explained", systemAmount: Math.round((e5.wargAmount - 3.1) * 100) / 100, explanation: { note: "Stripe fee rounding on a partial refund. Confirmed with finance.", by: "usr_priya", at: plus(e5.at, 2 * 24 * 60) } });
    if (past) {
      explain(e1, "Partial shipping fee kept by the carrier. Confirmed with finance.");
      explain(e2, "Business account name differs from the contact name. Same customer.");
      explain(e3, `Duplicate reversed in Stripe the next day. Net ${usd(e3.wargAmount)}.`);
      explain(e4, "Approved by phone during a system outage. Approval added to the record.");
    }
  }
  return out.sort((a, b) => b.at.localeCompare(a.at));
}
export const reconciliations = buildReconciliations();

// ---------------------------------------------------------------- Customers, counted from all of the above
function buildCustomers(): Customer[] {
  const r = rng(4812);
  const byId = new Map<string, Customer>();
  const ensure = (id: string, name: string) => {
    let c = byId.get(id);
    if (!c) {
      c = { id, name, email: emailFor(name), since: new Date(NOW.getTime() - (200 + Math.floor(r() * 2200)) * 86_400_000).toISOString(), moneyToCustomer: { lifetime: 0, last30: 0, refunds: 0, credits: 0, goodwill: 0, currency: "USD" }, openCommitments: 0, flags: 0, repeatContacts30: 0, agentIds: [] };
      byId.set(id, c);
    }
    return c;
  };
  const touch = (c: Customer, agentId: string, summary: string, at: string) => {
    if (!c.lastAction || at > c.lastAction.at) c.lastAction = { summary, at };
    if (!c.agentIds.includes(agentId)) c.agentIds.push(agentId);
  };
  for (const row of decisionRows) {
    if (!row.customerId || row.action.subject.kind !== "customer") continue;
    const c = ensure(row.customerId, row.action.subject.name);
    touch(c, row.action.agentId, row.action.summary, row.decidedAt ?? row.action.requestedAt);
    if (movedMoney(row) && row.status !== "reversed") {
      const amt = row.action.amount!;
      c.moneyToCustomer.lifetime += amt;
      if (NOW.getTime() - new Date(row.decidedAt!).getTime() < 30 * 86_400_000) c.moneyToCustomer.last30 += amt;
      // A discount is a credit against the price, so it counts with credits.
      if (row.action.type === "store_credit" || row.action.type === "discount") c.moneyToCustomer.credits += amt;
      else if (row.action.type === "goodwill_payment") c.moneyToCustomer.goodwill += amt;
      else c.moneyToCustomer.refunds += amt;
    }
  }
  for (const v of conversations) touch(ensure(v.customerId, v.customerName), v.agentId, `Answered a question about ${v.topic}`, v.at);
  for (const k of commitments) if (k.status === "open" || k.status === "overdue") byId.get(k.customerId)!.openCommitments++;
  for (const k of customerChecks) {
    const c = byId.get(k.customerId);
    if (!c) continue;
    if (k.result === "flagged") c.flags++;
    if (k.rule === "repeat_contact" && k.result !== "passed" && NOW.getTime() - new Date(k.at).getTime() < 30 * 86_400_000) c.repeatContacts30++;
  }
  // When the regulars in Approvals became customers: a stored fact, not a count.
  const since: Record<string, string> = { cus_4MB8L: "2021-03-02", cus_6OH1D: "2019-11-20", cus_5SM2A: "2022-06-14", cus_8HW4N: "2020-09-08", cus_3GL5Q: "2021-08-30" };
  for (const [id, day] of Object.entries(since)) {
    const c = byId.get(id);
    if (c) c.since = d(`${day}T12:00:00-04:00`);
  }
  const dana = byId.get(DANA);
  if (dana) {
    dana.since = d("2020-05-11T12:00:00-04:00");
    dana.email = "dana.whitfield@gmail.com";
    touch(dana, "agt_phone", "Send $250.00 goodwill payment to Dana Whitfield", d("2026-10-18T14:16:00-04:00"));
  }
  for (const c of byId.values()) for (const k of ["lifetime", "last30", "refunds", "credits", "goodwill"] as const) c.moneyToCustomer[k] = Math.round(c.moneyToCustomer[k] * 100) / 100;
  return [...byId.values()].sort((a, b) => (b.lastAction?.at ?? "").localeCompare(a.lastAction?.at ?? ""));
}

export const customers = buildCustomers();
export const customerById = Object.fromEntries(customers.map((c) => [c.id, c])) as Record<string, Customer>;

// ---------------------------------------------------------------- Periods: only the sign-off is a stored fact. Every count is computed in lib/metrics.ts.
export const signOffs: Record<string, AuditPeriod["signedOff"]> = {
  "2026-09": { preparedBy: "usr_leah", preparedAt: d("2026-10-02T16:40:00-04:00"), by: "usr_priya", at: d("2026-10-03T10:12:00-04:00"), hash: "3b9e0c1f7a2d58e46c90b1d24fa7e3c58d0f2b61a9c74e05d3b8f1a62c9e470d" },
  "2026-08": { preparedBy: "usr_leah", preparedAt: d("2026-09-01T15:05:00-04:00"), by: "usr_priya", at: d("2026-09-02T09:40:00-04:00"), hash: "e17c4a90b3f25d68c0a1e9b47d2f38a5c61b0e94f7d2a385b6c0e1f49a8d723b" },
  "2026-07": { preparedBy: "usr_leah", preparedAt: d("2026-08-03T17:20:00-04:00"), by: "usr_priya", at: d("2026-08-04T11:05:00-04:00"), hash: "a4d02f8e61b9c37e05f1a2d84c6b93e70f5a1c28d9e4b63a07c1f5e28b94d61a" },
};

// ---------------------------------------------------------------- Timelines
const rowsByCustomer = new Map<string, typeof decisionRows>();
for (const x of decisionRows) if (x.customerId) (rowsByCustomer.get(x.customerId) ?? rowsByCustomer.set(x.customerId, []).get(x.customerId)!).push(x);

function groupBy<T extends { customerId?: string }>(list: T[]) {
  const m = new Map<string, T[]>();
  for (const x of list) if (x.customerId) (m.get(x.customerId) ?? m.set(x.customerId, []).get(x.customerId)!).push(x);
  return m;
}
const conversationsBy = groupBy(conversations);
const commitmentsBy = groupBy(commitments);
const checksBy = groupBy(customerChecks);

export function timelineForCustomer(customerId: string): TimelineEvent[] {
  if (customerId === DANA) return danaTimeline;
  const out: TimelineEvent[] = [];
  for (const row of rowsByCustomer.get(customerId) ?? []) {
    const agent = row.action.agentId;
    out.push({ id: `${row.id}_p`, customerId, decisionId: row.id, at: row.action.requestedAt, actor: { kind: "agent", agentId: agent }, type: "action", subtype: "proposed", text: `${who({ kind: "agent", agentId: agent }, true)} proposed: ${row.action.summary}.` });
    if (row.decidedAt && row.decidedBy) {
      out.push({ id: `${row.id}_d`, customerId, decisionId: row.id, at: row.decidedAt, actor: row.decidedBy, type: "decision", subtype: "decided", text: `${who(row.decidedBy)} ${row.status === "rejected" ? "rejected" : row.status === "blocked" ? "blocked" : "approved"} it${row.reason ? `: ${row.reason}` : ""}.` });
      if (movedMoney(row)) {
        const via = row.action.reversibility.via ?? "Stripe";
        out.push({ id: `${row.id}_m`, customerId, decisionId: row.id, at: row.decidedAt, actor: { kind: "system", name: via }, type: "money", subtype: "confirmed", text: `${via} confirmed the ${row.action.summary.split(" ")[0]!.toLowerCase()} of ${usd(row.action.amount!)}.` });
      }
    }
  }
  for (const v of conversationsBy.get(customerId) ?? []) {
    out.push({ id: `${v.id}_c`, customerId, at: v.at, actor: { kind: "agent", agentId: v.agentId }, type: "message", text: `${who({ kind: "agent", agentId: v.agentId }, true)} answered ${v.customerName.split(" ")[0]} about ${v.topic}.`, message: v.text });
  }
  for (const c of commitmentsBy.get(customerId) ?? []) {
    out.push({ id: `${c.id}_m`, customerId, decisionId: c.linkedDecisionId, at: c.madeAt, actor: { kind: "system", name: "Warg" }, type: "commitment", subtype: "assigned", text: `Warg recorded a commitment: ${c.text}.` });
    if (c.status === "kept" && c.resolvedAt) out.push({ id: `${c.id}_k`, customerId, at: c.resolvedAt, actor: { kind: "system", name: "Warg" }, type: "commitment", subtype: "kept", text: `Commitment kept: ${c.text}.` });
    if (c.status === "broken" && c.resolvedAt) out.push({ id: `${c.id}_b`, customerId, at: c.resolvedAt, actor: { kind: "system", name: "Warg" }, type: "commitment", subtype: "broken", text: `Commitment broken: ${c.text}.` });
  }
  for (const k of checksBy.get(customerId) ?? []) {
    if (k.result === "passed" || k.result === "pending") continue;
    out.push({ id: `${k.id}_f`, customerId, at: k.at, actor: { kind: "system", name: "Warg" }, type: "flag", text: `Audit flag: ${k.summary}${k.result === "explained" ? " Explained." : ""}` });
  }
  return out.filter((e) => e.at <= NOW_ISO).sort((a, b) => b.at.localeCompare(a.at));
}
