/**
 * The only door to data. Components never import from lib/mock directly.
 * Today these read typed mock data; a real API replaces this file without touching components.
 */
import { liveData } from "./live";
import { NOW } from "./clock";
import { actionTypeById, actionTypes, vendorById, vendors } from "./mock/registry";
import { agentById, agents } from "./mock/agents";
import { CURRENT_USER_ID, userById, users, workspace } from "./mock/people";
import { agentReplies, defaultAgentReply, waitingActions } from "./mock/actions";
import { policies, policyById } from "./mock/policies";
import { notifications } from "./mock/notifications";
import { customerContexts } from "./mock/queue-context";
import { defaultControls } from "./mock/controls";
import { seededActivity } from "./mock/activity";
import { authorityChain, defaultAuthority } from "./mock/authority";
import type { ActivityEntry } from "./store";
import { limitSuggestions } from "./mock/agent-stats";
import { commitments, conversations, customerById, customerChecks, customers, dataAccess, reconciliations, signOffs, timelineForCustomer } from "./mock/customers";
import { decisionRows, LIMIT_RAISED_AT, MODEL_CHANGE, movedMoney, RECORD_MONTHS, recovery, timelineFor, type DecisionRow } from "./mock/decisions";
import { agentStatsFrom, limitEvidenceFrom, periodOf, policyStatsFrom, summarizeAudit, typeRecordsFrom, withinDays, type AuditSummary } from "./metrics";

export type { DecisionRow };
import type { ActionTypeId, Agent, AuditPeriod, Customer, CustomerCheck, Policy, PolicyNode, User, VendorId } from "./types";
import { evaluate, impactOf, type Facts } from "./policy-eval";
import { connectionErrors } from "./mock/connection-errors";

export function getWorkspace() {
  const l = liveData();
  if (l) return { ...workspace, id: "live", name: l.workspaceName };
  return workspace;
}

export function getCurrentUser(): User {
  const l = liveData();
  if (l) return l.me;
  return userById[CURRENT_USER_ID]!;
}

export function listUsers() {
  return liveData()?.people ?? users;
}

export function getUser(id: string): User | undefined {
  const l = liveData();
  return l ? l.people.find((p) => p.id === id) : userById[id];
}

export function listAgents() {
  return liveData()?.agents ?? agents;
}

export function getAgent(id: string): Agent | undefined {
  const l = liveData();
  return l ? l.agents.find((a) => a.id === id) : agentById[id];
}

export function listVendors() {
  return vendors;
}

export function getVendor(id: VendorId) {
  return vendorById[id] ?? (liveData() ? { id, name: id === "in_house" ? "In-house" : id.charAt(0).toUpperCase() + id.slice(1), kind: "vendor" as const } : undefined);
}

export function listActionTypes() {
  return actionTypes;
}

export function getActionType(id: ActionTypeId) {
  return actionTypeById[id];
}

export function listWaitingActions() {
  return liveData()?.actions ?? waitingActions;
}

/** Customer check policies and the rule each one checks. */
const ruleOfPolicy: Record<string, CustomerCheck["rule"]> = { pol_return_terms: "required_disclosure", pol_delivery_dates: "forbidden_statement" };
const policyCache = new Map<string, Policy>();
function withStats(p: Omit<Policy, "stats">): Policy {
  let out = policyCache.get(p.id);
  if (!out) {
    out = { ...p, stats: policyStatsFrom(decisionRows, customerChecks, p, ruleOfPolicy[p.id]) };
    policyCache.set(p.id, out);
  }
  return out;
}

/** A real policy's numbers, counted from the workspace's own record. */
function liveStats(p: Omit<Policy, "stats">): Policy {
  return { ...p, stats: policyStatsFrom(liveData()?.records ?? [], [], p) };
}

export function listPolicies() {
  const l = liveData();
  if (l) return l.policies.map(liveStats);
  return policies.map(withStats);
}

export function getPolicy(id: string) {
  const l = liveData();
  if (l) {
    const mine = l.policies.find((p) => p.id === id);
    return mine ? liveStats(mine) : undefined;
  }
  const p = policyById[id];
  return p ? withStats(p) : undefined;
}

/** Kept for call sites that only need the name and version. */
export function getPolicyHeader(id: string) {
  return getPolicy(id);
}

export function listNotifications() {
  return notifications;
}

/** Counts shown in the sidebar. Audits: items that block sign-off (money exceptions, customer flags, overdue commitments). */
export function getNavCounts() {
  const l = liveData();
  if (l) return { approvals: l.actions.length, audits: 0, notifications: 0 };
  return {
    approvals: waitingActions.length,
    audits: auditSummary(currentPeriod()).openItems,
    notifications: notifications.filter((n) => !n.read).length,
  };
}


/** A queue title without the amount, because the amount sits on its own, right-aligned, and never truncates (ADDENDUM-02 A3.10). */
export function queueTitle(a: { summary: string; amount?: number; currency?: string }) {
  if (a.amount == null) return a.summary;
  const m = new Intl.NumberFormat("en-US", { style: "currency", currency: a.currency ?? "USD" }).format(a.amount);
  return a.summary.replace(`for ${m} `, "").replace(`${m} `, "").replace(` ${m}`, "");
}

export type QueueMarker = { kind: "over_limit" | "new_customer" | "times_out"; label: string };
/** Context a reviewer should see before opening an item (ADDENDUM-02 A3.12). */
export function queueMarkers(a: { agentId: string; type: string; amount?: number; currency?: string; customerId?: string; requestedAt: string; timesOutAt?: string }): QueueMarker[] {
  const out: QueueMarker[] = [];
  const limit = getLimit(a.agentId, a.type);
  if (limit?.kind === "amount" && a.amount != null && a.amount > limit.value) {
    out.push({ kind: "over_limit", label: `Over limit by ${new Intl.NumberFormat("en-US", { style: "currency", currency: a.currency ?? "USD" }).format(a.amount - limit.value)}` });
  }
  if (!liveData() && a.customerId && !decisionRows.some((x) => x.customerId === a.customerId && x.status !== "waiting" && (x.decidedAt ?? "") < a.requestedAt)) {
    out.push({ kind: "new_customer", label: "New customer" });
  }
  if (a.timesOutAt && new Date(a.timesOutAt).getTime() - NOW.getTime() < 30 * 60_000) out.push({ kind: "times_out", label: "Times out soon" });
  return out;
}

/** What a reviewer needs about the customer: the numbers are counted from the record, the recent lines are authored events. */
export function getCustomerContext(customerId?: string) {
  if (!customerId || liveData()) return undefined;
  const recent = customerContexts[customerId]?.recent;
  const c = customerById[customerId];
  if (!c && !recent) return undefined;
  const mine = commitments.filter((k) => k.customerId === customerId);
  return {
    customerId,
    money90: Math.round(decisionRows.filter((x) => x.customerId === customerId && movedMoney(x) && x.status !== "reversed" && withinDays(x.decidedAt, 90)).reduce((s, x) => s + x.action.amount!, 0) * 100) / 100,
    openCommitments: mine.filter((k) => k.status === "open" || k.status === "overdue").length,
    overdueCommitments: mine.filter((k) => k.status === "overdue").length,
    flags: customerChecks.filter((k) => k.customerId === customerId && k.result === "flagged").length,
    recent: recent ?? [],
  };
}

/** An agent's 30-day track record for one action type, as the review card shows it. */
export function getTrackRecord(agentId: string, actionTypeId: string) {
  const l = liveData();
  if (l) return { rejected: 0, changed: 0, proposed: 0, unchanged: 0, ...l.track[`${agentId}|${actionTypeId}`], bad: 0 };
  const r = getLimitRows(agentId)[actionTypeId];
  return r ? { proposed: r.decided, unchanged: r.approved, changed: r.changed, rejected: r.rejected, bad: r.bad } : { proposed: 0, unchanged: 0, changed: 0, rejected: 0, bad: 0 };
}

export function getLimit(agentId: string, actionTypeId: string) {
  return getAgent(agentId)?.limits.find((l) => l.actionTypeId === actionTypeId);
}

/**
 * "Within policy" for bulk approval: a money action up to twice the agent's automatic limit,
 * from an agent with no bad outcomes for that type in 30 days.
 */
export function isBulkApprovable(action: { agentId: string; type: string; amount?: number }) {
  const limit = getLimit(action.agentId, action.type);
  const record = getTrackRecord(action.agentId, action.type);
  return limit?.kind === "amount" && action.amount != null && action.amount <= limit.value * 2 && record.bad === 0;
}

/** The full decision record, newest first. */
export function listDecisions(): DecisionRow[] {
  return liveData()?.records ?? decisionRows;
}

const decisionById = new Map(decisionRows.map((d) => [d.id, d]));
export function getDecision(id: string) {
  const l = liveData();
  return l ? l.records.find((r) => r.id === id) : decisionById.get(id);
}

export function getDecisionTimeline(row: DecisionRow) {
  return liveData() ? row.timeline : timelineFor(row);
}


const memo = <T,>(f: (k: string) => T) => {
  const m = new Map<string, T>();
  return (k: string) => (m.has(k) ? m.get(k)! : (m.set(k, f(k)), m.get(k)!));
};

const agentStatsMemo = memo((key) => {
  const [agentId, days] = key.split(":");
  return agentStatsFrom(decisionRows, agentId!, Number(days));
});
/** An agent's stats over the last `days` days, counted from the record. */
export const getAgentStats = (agentId: string, days = 30) => {
  const l = liveData();
  return l ? agentStatsFrom(l.records, agentId, days) : agentStatsMemo(`${agentId}:${days}`);
};
const limitRowsMemo = memo((key) => {
  const [agentId, days] = key.split(":");
  return typeRecordsFrom(decisionRows, agentId!, Number(days));
});
/** Per action type, over the last `days` days: the Limits tab and the review card's track record. */
export const getLimitRows = (agentId: string, days = 30) => {
  const l = liveData();
  return l ? typeRecordsFrom(l.records, agentId, days) : limitRowsMemo(`${agentId}:${days}`);
};

/** A suggestion's evidence is counted from the record, so "You approved 94 of 96" is always true. */
export const getLimitSuggestion = (agentId: string) => (liveData() ? undefined : limitSuggestionMemo(agentId));
const limitSuggestionMemo = memo((agentId) => {
  const s = limitSuggestions.find((x) => x.agentId === agentId);
  return s ? { ...s, evidence: limitEvidenceFrom(decisionRows, s.agentId, s.actionTypeId, s.from.value, s.to.value, s.evidence.days) } : undefined;
});

export function formatLimit(l: { kind: "amount" | "count"; value: number; currency?: string; period?: string }, noun = "action") {
  if (l.kind === "amount") return `${new Intl.NumberFormat("en-US", { style: "currency", currency: l.currency ?? "USD" }).format(l.value)} per ${noun}`;
  return `${new Intl.NumberFormat("en-US").format(l.value)} ${l.period === "day" ? "per day" : `per ${noun}`}`;
}

const formatFirstSeen = (iso: string) => new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/New_York" }).format(new Date(iso));
const MONEY_OUT: Record<string, "refunds" | "credits" | "goodwill"> = { refund: "refunds", store_credit: "credits", goodwill_payment: "goodwill" };

/**
 * A real workspace's customers, counted from its own record: everyone an agent named in a check. Warg holds no customer
 * records of its own yet, so a customer is known by the id the agent sent, and first seen is when an agent first named them.
 */
function liveCustomers(records: DecisionRow[], waiting: { customerId?: string; agentId: string; summary: string; requestedAt: string }[]): Customer[] {
  const seen = new Map<string, Customer>();
  const entry = (id: string): Customer => {
    let c = seen.get(id);
    if (!c) {
      c = { id, name: id, email: "", since: "", moneyToCustomer: { lifetime: 0, last30: 0, refunds: 0, credits: 0, goodwill: 0, currency: "USD" }, openCommitments: 0, flags: 0, repeatContacts30: 0, agentIds: [] };
      seen.set(id, c);
    }
    return c;
  };
  const note = (c: Customer, agentId: string, summary: string, at: string) => {
    if (!c.agentIds.includes(agentId)) c.agentIds.push(agentId);
    if (!c.since || at < c.since) c.since = at;
    if (!c.lastAction || at > c.lastAction.at) c.lastAction = { summary, at };
  };
  for (const a of waiting) if (a.customerId) note(entry(a.customerId), a.agentId, a.summary, a.requestedAt);
  for (const r of records) {
    if (!r.customerId) continue;
    const c = entry(r.customerId);
    note(c, r.action.agentId, r.action.summary, r.action.requestedAt);
    const kind = MONEY_OUT[r.action.type];
    if (kind && r.action.amount != null && (r.status === "approved" || r.status === "approved_with_changes")) {
      c.moneyToCustomer[kind] += r.action.amount;
      c.moneyToCustomer.lifetime += r.action.amount;
      if (withinDays(r.decidedAt, 30)) c.moneyToCustomer.last30 += r.action.amount;
    }
  }
  return [...seen.values()].sort((a, b) => (b.lastAction?.at ?? "").localeCompare(a.lastAction?.at ?? ""));
}

export function listCustomers() {
  const l = liveData();
  return l ? liveCustomers(l.records, l.actions as never) : customers;
}
export function customerTotal() {
  return listCustomers().length;
}
export function getCustomer(id: string) {
  return liveData() ? listCustomers().find((c) => c.id === id) : customerById[id];
}
export function getCustomerTimeline(id: string) {
  const l = liveData();
  if (l) return l.records.filter((r) => r.customerId === id).flatMap((r) => r.timeline ?? []).sort((a, b) => b.at.localeCompare(a.at));
  return timelineForCustomer(id);
}
/** Narrow a list to one customer, one month ("2026-10"), or a range of days ("2026-08-01" to "2026-10-18", inclusive). */
export type Scope = { customerId?: string; period?: string; from?: string; to?: string };
const dayOf = (iso: string) => new Date(new Date(iso).getTime() - 4 * 3_600_000).toISOString().slice(0, 10);
const scoped = <T extends { customerId?: string }>(list: T[], at: (x: T) => string, scope?: string | Scope) => {
  const sc: Scope = typeof scope === "string" ? { customerId: scope } : scope ?? {};
  return list.filter((x) => {
    if (sc.customerId && x.customerId !== sc.customerId) return false;
    if (sc.period && periodOf(at(x)) !== sc.period) return false;
    if (sc.from || sc.to) {
      const d = dayOf(at(x));
      if ((sc.from && d < sc.from) || (sc.to && d > sc.to)) return false;
    }
    return true;
  });
};

/** Commitments belong to the period they were made in. */
export function listCommitments(scope?: string | Scope) {
  if (liveData()) return [];
  return scoped(commitments, (x) => x.madeAt, scope);
}
export function listReconciliations(scope?: string | Scope) {
  if (liveData()) return [];
  return scoped(reconciliations, (x) => x.at, scope);
}
export function listCustomerChecks(scope?: string | Scope) {
  if (liveData()) return [];
  return scoped(customerChecks, (x) => x.at, scope);
}
export function listDataAccess(scope?: string | Scope) {
  if (liveData()) return [];
  return scoped(dataAccess, (x) => x.at, scope);
}

/** The open audit period: the month of "now". */
export function currentPeriod() {
  return RECORD_MONTHS[RECORD_MONTHS.length - 1]!.period;
}

const summaries = memo((period) => summarizeAudit(period, listReconciliations({ period }), listCustomerChecks({ period }), listCommitments({ period }), listDataAccess({ period })));
export function auditSummary(period: string): AuditSummary {
  return summaries(period);
}

/** Every period on record, newest first, with its numbers counted and its sign-off if any. */
export function listAuditPeriods(): AuditPeriod[] {
  return [...RECORD_MONTHS].reverse().map((m) => {
    const s = auditSummary(m.period);
    return { period: m.period, moneyMoved: s.money.moved, moneyActions: s.money.actions, customerActionsChecked: s.customers.checked, openItems: s.openItems, resolvedItems: s.resolvedItems, signedOff: signOffs[m.period] };
  });
}

/** The onboarding carousel's copy and illustrative data. */
export * as onboarding from "./mock/onboarding-slides";

// ---------------------------------------------------------------- Approvals upgrades (ADDENDUM-02 B1)

/**
 * Past cases most like this one: same agent and action type, decided, and for money within 40% of the amount.
 * The summary counts every case in that band over 90 days; the list shows the closest five.
 */
export function similarDecisions(a: { id: string; agentId: string; type: string; amount?: number }) {
  if (liveData()) return { total: 0, approved: 0, bad: 0, closest: [] as typeof decisionRows };
  const band = decisionRows.filter((x) => {
    if (x.action.agentId !== a.agentId || x.action.type !== a.type || x.status === "waiting" || x.id === `dec_${a.id.slice(4)}` || !withinDays(x.decidedAt, 90)) return false;
    if (a.amount == null || x.action.amount == null) return true;
    return Math.abs(x.action.amount - a.amount) <= a.amount * 0.4;
  });
  const byPeople = band.filter((x) => x.decidedBy?.kind === "user");
  const approved = byPeople.filter((x) => x.status === "approved" || x.status === "approved_with_changes" || x.status === "reversed");
  const bad = byPeople.filter((x) => x.outcome?.status === "bad").length;
  const closest = [...byPeople]
    .sort((x, y) => (a.amount != null ? Math.abs((x.action.amount ?? 0) - a.amount) - Math.abs((y.action.amount ?? 0) - a.amount) : 0) || (y.decidedAt ?? "").localeCompare(x.decidedAt ?? ""))
    .slice(0, 5);
  return { total: byPeople.length, approved: approved.length, bad, closest };
}

/** Who gets an item if nobody decides before it times out: the policy's escalation, or the next person up. */
export function escalationFor(a: { id?: string; policyId: string; assignedTo?: string }) {
  const l = liveData();
  if (l) return a.id ? l.next[a.id] : undefined;
  const to = getPolicy(a.policyId)?.escalateTo;
  const id = to && to !== a.assignedTo ? to : "usr_jonah";
  return getUser(id);
}

/** "Your cash outflow drops 75%." The concrete effect of approving a safer version (ADDENDUM-02 B1.21). */
export function changeEffect(effect?: { measure: string; before: number; after: number }) {
  if (!effect || effect.before <= 0) return undefined;
  if (effect.after === 0 && effect.measure === "cash outflow") return "No cash leaves the business.";
  const pct = Math.round((1 - effect.after / effect.before) * 100);
  return `Your ${effect.measure} drops ${pct}%.`;
}

/** A customer is long-term after a year with the business. */
export function isLongTermCustomer(customerId?: string) {
  if (liveData()) return false;
  const c = customerId ? customerById[customerId] : undefined;
  return !!c && NOW.getTime() - new Date(c.since).getTime() >= 365 * 86_400_000;
}

/** Other waiting items like this one that a person could approve together (ADDENDUM-02 B1.20). */
export function similarWaiting(a: { id: string; agentId: string; type: string; amount?: number; customerId?: string }, waiting: { id: string; agentId: string; type: string; amount?: number; customerId?: string }[]) {
  if (a.amount == null || !isLongTermCustomer(a.customerId)) return { items: [] as typeof waiting, under: 0 };
  const limit = getLimit(a.agentId, a.type);
  const cap = limit?.kind === "amount" ? limit.value * 2 : a.amount;
  if (a.amount > cap) return { items: [] as typeof waiting, under: 0 };
  const items = waiting.filter((x) => x.id !== a.id && x.agentId === a.agentId && x.type === a.type && x.amount != null && x.amount <= cap && isLongTermCustomer(x.customerId));
  const top = Math.max(a.amount, ...items.map((x) => x.amount!));
  const under = Math.ceil(top / 100) * 100;
  return { items, under };
}

/** The agent's answer to a question asked from Approvals. */
export function agentReply(actionId: string) {
  const l = liveData();
  if (l) return l.answers[actionId] ?? "";
  return agentReplies[actionId] ?? defaultAgentReply;
}

// ---------------------------------------------------------------- The learning loop (ADDENDUM-02 B2)

const WEEK = 7 * 86_400_000;

/** Weekly autonomy: the share of an agent's decided actions that policy decided, for the last `weeks` weeks ending now. */
export const getWeeklyAutonomy = (agentId: string) => {
  const l = liveData();
  return l ? weeklyAutonomyFrom(l.records, agentId) : weeklyAutonomyMemo(agentId);
};
const weeklyAutonomyMemo = memo((agentId) => weeklyAutonomyFrom(decisionRows, agentId));
function weeklyAutonomyFrom(rows: DecisionRow[], agentId: string) {
  const weeks = 12;
  const out: { start: string; label: string; value: number; decided: number }[] = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const end = NOW.getTime() - w * WEEK;
    const start = end - WEEK;
    let auto = 0;
    let decided = 0;
    for (const x of rows) {
      if (x.action.agentId !== agentId || x.status === "waiting" || !x.decidedAt) continue;
      const t = new Date(x.decidedAt).getTime();
      if (t < start || t >= end) continue;
      decided++;
      if (x.decidedBy?.kind === "policy") auto++;
    }
    out.push({ start: new Date(start).toISOString(), label: new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" }).format(new Date(start)), value: decided ? auto / decided : 0, decided });
  }
  return out;
}

/** Limit changes on record for an agent, newest last: raised, tightened after a model change, and restored. */
export function getLimitChanges(agentId: string) {
  if (liveData() || agentId !== MODEL_CHANGE.agentId) return [];
  const list = [
    { at: LIMIT_RAISED_AT, label: "Refund limit raised to $500.00", tone: "accent" as const },
    { at: MODEL_CHANGE.at, label: `Model changed, refund limit tightened to $${MODEL_CHANGE.tightened}.00`, tone: "waiting" as const },
  ];
  if (recovery.at) list.push({ at: recovery.at, label: `Refund limit restored to $${MODEL_CHANGE.normal}.00 after ${MODEL_CHANGE.cleanNeeded} clean decisions`, tone: "accent" as const });
  return list;
}

/** Model change protection: what changed after the agent's model moved, counted from its refunds (ADDENDUM-02 B2.23). */
export function getModelChange(agentId: string) {
  if (liveData() || agentId !== MODEL_CHANGE.agentId) return undefined;
  const at = new Date(MODEL_CHANGE.at).getTime();
  const avg = (from: number, to: number) => {
    const xs = decisionRows.filter((x) => x.action.agentId === agentId && x.action.type === MODEL_CHANGE.actionTypeId && x.action.amount != null && new Date(x.action.requestedAt).getTime() >= from && new Date(x.action.requestedAt).getTime() < to);
    return xs.reduce((s, x) => s + x.action.amount!, 0) / Math.max(1, xs.length);
  };
  const before = avg(at - 30 * 86_400_000, at);
  const after = avg(at, NOW.getTime());
  const clean = decisionRows.filter((x) => x.action.agentId === agentId && x.action.type === MODEL_CHANGE.actionTypeId && x.decidedBy?.kind === "user" && x.status === "approved" && x.outcome?.status !== "bad" && x.action.requestedAt >= new Date(MODEL_CHANGE.at).toISOString() && (!recovery.at || (x.decidedAt ?? "") <= recovery.at)).length;
  return { ...MODEL_CHANGE, amountChange: after / before - 1, recoveredAt: recovery.at, clean: Math.min(clean, MODEL_CHANGE.cleanNeeded) };
}

/** Minutes a person spends on one review. A stated assumption, shown wherever time saved appears. */
export const MINUTES_PER_REVIEW = 3;

/** Time saved this week: actions policy decided in the last 7 days, at the review time above (ADDENDUM-02 B2.24). */
export function timeSavedThisWeek(agentId?: string) {
  if (liveData()) return { actions: 0, minutes: 0 };
  const from = NOW.getTime() - WEEK;
  const actions = decisionRows.filter((x) => (!agentId || x.action.agentId === agentId) && x.decidedBy?.kind === "policy" && x.status !== "blocked" && x.decidedAt && new Date(x.decidedAt).getTime() >= from && x.decidedAt <= NOW.toISOString()).length;
  return { actions, minutes: actions * MINUTES_PER_REVIEW };
}

// ---------------------------------------------------------------- Policy impact and testing (ADDENDUM-02 B3.26)

/** The facts a policy can test, read from a past decision and its customer. Unknown facts stay empty and never match. */
export function factsFor(row: DecisionRow): Facts {
  const c = row.customerId ? customerById[row.customerId] : undefined;
  return {
    amount: row.action.amount,
    customer_tenure_years: c ? Math.floor(((NOW.getTime() - new Date(c.since).getTime()) / (365.25 * 86_400_000)) * 10) / 10 : undefined,
    system: row.action.type === "access_grant" ? row.action.summary : undefined,
  };
}

/** Last 30 days of decisions a policy covers: its action types, from the agents it applies to. */
export function policyPast(p: { actionTypeIds: string[]; appliesTo: string[] }) {
  return (liveData()?.records ?? decisionRows).filter((x) => x.status !== "waiting" && p.actionTypeIds.includes(x.action.type) && p.appliesTo.includes(x.action.agentId) && withinDays(x.decidedAt, 30));
}

/** What these rules would have done to the last 30 days, next to what actually happened. */
export function policyImpact(p: { actionTypeIds: string[]; appliesTo: string[] }, nodes: PolicyNode[]) {
  const past = policyPast(p);
  const would = impactOf(nodes, past.map(factsFor));
  const actual = { automatic: past.filter((x) => x.decidedBy?.kind === "policy" && x.status !== "blocked").length, people: past.filter((x) => x.decidedBy?.kind === "user").length, blocked: past.filter((x) => x.status === "blocked").length };
  return { would, actual };
}

// ---------------------------------------------------------------- Customer page (ADDENDUM-02 B3.27)

/** Everything still open for a customer: overdue first, then open promises, flags, and actions waiting in Approvals. */
export function customerOpenItems(customerId: string) {
  const l = liveData();
  if (l) {
    const waiting = (l.actions as unknown as (typeof waitingActions)).filter((x) => x.customerId === customerId);
    return { promises: [] as typeof commitments, flags: [] as typeof customerChecks, waiting, total: waiting.length };
  }
  const promises = commitments.filter((k) => k.customerId === customerId && (k.status === "open" || k.status === "overdue")).sort((a, b) => (a.status === "overdue" ? -1 : 0) - (b.status === "overdue" ? -1 : 0) || a.dueAt.localeCompare(b.dueAt));
  const flags = customerChecks.filter((k) => k.customerId === customerId && k.result === "flagged");
  const waiting = waitingActions.filter((a) => a.customerId === customerId);
  return { promises, flags, waiting, total: promises.length + flags.length + waiting.length };
}

/** One plain paragraph about a customer, written from the record. No pronouns: the name carries it. */
export function customerSummary(customerId: string) {
  if (liveData()) {
    const c = getCustomer(customerId);
    if (!c) return "";
    const n = getCustomerTimeline(customerId).filter((e) => e.type === "decision").length;
    const open = customerOpenItems(customerId).waiting.length;
    return `${c.id} was first named by an agent ${formatFirstSeen(c.since)}. ${n === 1 ? "One action has" : `${n} actions have`} been decided${c.moneyToCustomer.lifetime ? `, with ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(c.moneyToCustomer.lifetime)} approved to them` : ""}. ${open ? `${open === 1 ? "One action waits" : `${open} actions wait`} in Approvals.` : "Nothing is waiting on anyone."}`;
  }
  const c = customerById[customerId];
  if (!c) return "";
  const first = c.name.split(" ")[0];
  const rows = timelineForCustomer(customerId).filter((e) => e.actor.kind === "agent");
  const vendorsUsed = [...new Set(c.agentIds.map((a) => vendorById[agentById[a]?.vendorId ?? ""]?.name).filter(Boolean))];
  const since = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "America/New_York" }).format(new Date(c.since));
  const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
  const m = c.moneyToCustomer;
  const parts = [m.refunds && `${usd(m.refunds)} in refunds`, m.credits && `${usd(m.credits)} in credits`, m.goodwill && `${usd(m.goodwill)} in goodwill`].filter(Boolean) as string[];
  const open = customerOpenItems(customerId);
  const overdue = open.promises.filter((k) => k.status === "overdue").length;
  const s: string[] = [];
  s.push(`${c.name} has been a customer since ${since}.`);
  s.push(
    rows.length
      ? `Agents from ${vendorsUsed.join(" and ")} have acted ${rows.length === 1 ? "once" : `${rows.length} times`} for ${first}${parts.length ? `, giving ${parts.join(", ")}` : ""}.`
      : `No agent has taken an action for ${first} yet.`,
  );
  if (overdue) s.push(`${overdue === 1 ? "One promise is" : `${overdue} promises are`} overdue.`);
  else if (open.promises.length) s.push(`${open.promises.length === 1 ? "One promise is" : `${open.promises.length} promises are`} open and on time.`);
  if (open.flags.length) s.push(`${open.flags.length === 1 ? "One audit flag needs" : `${open.flags.length} audit flags need`} review.`);
  if (open.waiting.length) s.push(`${open.waiting.length === 1 ? `One action waits in Approvals: ${open.waiting[0]!.summary}.` : `${open.waiting.length} actions wait in Approvals.`}`);
  if (!overdue && !open.flags.length && !open.waiting.length) s.push("Nothing is waiting on anyone.");
  return s.join(" ");
}

/** True when a decision executed and moved money. */
export { movedMoney };

// ---------------------------------------------------------------- Audit controls (ADDENDUM-02 B4.32)
export function listControls() {
  return defaultControls;
}
/** The control a check satisfies, with any rename from Settings applied. */
export function controlFor(key: string, overrides: Record<string, { id: string; name: string }> = {}) {
  const d = defaultControls[key];
  return overrides[key] ?? (d ? { id: d.id, name: d.name } : undefined);
}

// ---------------------------------------------------------------- Admin activity (ADDENDUM-02 C3)
/** Changes to Warg itself: the stored history plus this session's changes, newest first. The 50-clean restore is counted, not typed. */
export function listActivity(session: ActivityEntry[] = []) {
  const l = liveData();
  if (l) return l.settings?.activity ?? [];
  const restored: ActivityEntry[] = recovery.at
    ? [{ id: "log_restore", at: recovery.at, by: "system", kind: "Limit changed", target: "Support agent, refund", before: "$250.00", after: `$500.00 after ${MODEL_CHANGE.cleanNeeded} clean decisions`, from: "Warg, model change protection" }]
    : [];
  return [...seededActivity, ...restored, ...session].sort((a, b) => b.at.localeCompare(a.at));
}

// ---------------------------------------------------------------- Integration health (ADDENDUM-02 B5.35)

/** Known problems on a connection, as stored facts. Everything else on the page is counted from the record. */
/** Each connection: status, last event received, events today, and errors with a plain explanation. */
export function integrationHealth(slackConnected: boolean) {
  const today = new Date(NOW.getTime() - 4 * 3_600_000).toISOString().slice(0, 10);
  const day = (iso: string) => new Date(new Date(iso).getTime() - 4 * 3_600_000).toISOString().slice(0, 10);
  const vendorEvents = (vendorId: string) => [
    ...decisionRows.filter((x) => agentById[x.action.agentId]?.vendorId === vendorId).map((x) => x.action.requestedAt),
    ...conversations.filter((c) => agentById[c.agentId]?.vendorId === vendorId).map((c) => c.at),
  ];
  const systemEvents = (system: string) => reconciliations.filter((r) => r.system === system).map((r) => r.at);
  const sources: { name: string; kind: "Agent vendor" | "Payments" | "Commerce" | "Finance" | "Identity" | "Marketing" | "Chat"; events: string[] }[] = [
    { name: "Decagon", kind: "Agent vendor", events: vendorEvents("decagon") },
    { name: "Sierra", kind: "Agent vendor", events: vendorEvents("sierra") },
    { name: "Stripe", kind: "Payments", events: systemEvents("Stripe") },
    { name: "Shopify", kind: "Commerce", events: systemEvents("Shopify") },
    { name: "NetSuite", kind: "Finance", events: systemEvents("NetSuite") },
    { name: "Okta", kind: "Identity", events: decisionRows.filter((x) => x.action.type === "access_grant").map((x) => x.decidedAt ?? x.action.requestedAt) },
    { name: "Klaviyo", kind: "Marketing", events: decisionRows.filter((x) => x.action.type === "email_send").map((x) => x.decidedAt ?? x.action.requestedAt) },
  ];
  const rows = sources.map((s) => {
    const past = s.events.filter((e) => e <= NOW.toISOString()).sort();
    const errors = (connectionErrors[s.name] ?? []).map((e) => ({ ...e, at: new Date(e.at).toISOString() }));
    return { name: s.name, kind: s.kind, status: errors.length ? ("degraded" as "healthy" | "degraded" | "off") : ("healthy" as "healthy" | "degraded" | "off"), lastEvent: past[past.length - 1], today: past.filter((e) => day(e) === today).length, errors };
  });
  return [...rows, { name: "Slack", kind: "Chat" as const, status: slackConnected ? ("healthy" as const) : ("off" as const), lastEvent: undefined as string | undefined, today: 0, errors: [] as typeof rows[number]["errors"] }];
}

// ---------------------------------------------------------------- Approval authority (ADDENDUM-02 C2)

/** A person's approval authority, with any change made in Settings. `max` null means no amount limit. */
export function authorityFor(userId: string, overrides: Record<string, { max: number | null; types: string[] }> = {}) {
  const l = liveData();
  if (l) return l.settings?.authority[userId] ?? { max: 0, types: [] };
  const o = overrides[userId];
  return o ? { max: o.max, types: o.types } : defaultAuthority[userId] ?? { max: 0, types: [] };
}

/** Whether the assignee can approve this item, and if not, who it routes up to. */
export function authorityCheck(a: { type: string; amount?: number; assignedTo?: string }, overrides: Record<string, { max: number | null; types: string[] }> = {}) {
  // The server only assigns an action to someone able to decide it.
  if (!a.assignedTo || liveData()) return { ok: true as const };
  const can = (u: string) => {
    const x = authorityFor(u, overrides);
    return x.types.includes(a.type) && (x.max == null || a.amount == null || a.amount <= x.max);
  };
  if (can(a.assignedTo)) return { ok: true as const };
  const mine = authorityFor(a.assignedTo, overrides);
  const to = authorityChain.find((u) => u !== a.assignedTo && can(u)) ?? "usr_priya";
  return { ok: false as const, over: mine.types.includes(a.type) ? mine.max ?? 0 : 0, routedTo: getUser(to), from: getUser(a.assignedTo) };
}

// ---------------------------------------------------------------- Shadow mode (ADDENDUM-02 C1)

/**
 * What Warg would have done over a range of days if it had been deciding: each action runs through the policy that
 * covers its type and agent, exactly as published. Actions no policy covers would have run on their own.
 */
export function shadowReport(from: string, to: string, agentIds?: string[]) {
  const dayOf = (iso: string) => new Date(new Date(iso).getTime() - 4 * 3_600_000).toISOString().slice(0, 10);
  const l = liveData();
  // A real workspace reports only what it watched: each answer is the one Warg recorded at the time, never worked out later.
  const watched = l ? l.records.filter((x) => x.wouldHave && x.decidedAt && dayOf(x.decidedAt) >= from && dayOf(x.decidedAt) <= to && (!agentIds || agentIds.includes(x.action.agentId))) : [];
  const rows = l ? watched : decisionRows.filter((x) => x.status !== "waiting" && x.decidedAt && dayOf(x.decidedAt) >= from && dayOf(x.decidedAt) <= to && (!agentIds || agentIds.includes(x.action.agentId)));
  const byAgent = new Map<string, { automatic: number; people: number; blocked: number; held: number }>();
  const total = { actions: rows.length, automatic: 0, people: 0, blocked: 0, held: 0 };
  for (const x of rows) {
    const p = l ? undefined : policies.find((q) => q.type === "action" && q.actionTypeIds.includes(x.action.type) && q.appliesTo.includes(x.action.agentId));
    const v = l ? x.wouldHave! : p ? evaluate(p.nodes, factsFor(x)).outcome : "approve";
    const a = byAgent.get(x.action.agentId) ?? { automatic: 0, people: 0, blocked: 0, held: 0 };
    if (v === "approve" || v === "safer") {
      a.automatic++;
      total.automatic++;
    } else if (v === "block" || v === "block_message") {
      a.blocked++;
      total.blocked++;
    } else {
      a.people++;
      total.people++;
    }
    // Money Warg would have held for a person or stopped.
    if (v !== "approve" && v !== "safer" && x.action.amount != null && ["refund", "store_credit", "goodwill_payment", "discount", "purchase_order"].includes(x.action.type)) {
      a.held += x.action.amount;
      total.held += x.action.amount;
    }
    byAgent.set(x.action.agentId, a);
  }
  return { ...total, held: Math.round(total.held * 100) / 100, minutesSaved: total.automatic * MINUTES_PER_REVIEW, byAgent: [...byAgent.entries()].map(([agentId, v]) => ({ agentId, ...v, held: Math.round(v.held * 100) / 100 })) };
}

export type ReplayItem = { agentId: string; type: string; amount?: number; outcome: string };

/** The same figures as the shadow report, from a replay's answers. The two read alike because they mean the same thing. */
export function replaySummary(items: ReplayItem[]) {
  const moved = new Set(["refund", "store_credit", "goodwill_payment", "discount", "purchase_order"]);
  const byAgent = new Map<string, { automatic: number; people: number; blocked: number; held: number }>();
  const total = { actions: items.length, automatic: 0, people: 0, blocked: 0, held: 0 };
  for (const x of items) {
    const a = byAgent.get(x.agentId) ?? { automatic: 0, people: 0, blocked: 0, held: 0 };
    const auto = x.outcome === "approve" || x.outcome === "safer";
    if (auto) {
      a.automatic++;
      total.automatic++;
    } else if (x.outcome === "block") {
      a.blocked++;
      total.blocked++;
    } else {
      a.people++;
      total.people++;
    }
    if (!auto && x.amount != null && moved.has(x.type)) {
      a.held += x.amount;
      total.held += x.amount;
    }
    byAgent.set(x.agentId, a);
  }
  return { ...total, held: Math.round(total.held * 100) / 100, minutesSaved: total.automatic * MINUTES_PER_REVIEW, byAgent: [...byAgent.entries()].map(([agentId, v]) => ({ agentId, ...v, held: Math.round(v.held * 100) / 100 })).sort((a, b) => b.held - a.held) };
}

// ---------------------------------------------------------------- Value report (ADDENDUM-02 C6)

/** One page for the buyer's CFO: last full month and since joining, counted from the record. */
export function valueReport() {
  const months = RECORD_MONTHS.map((m) => m.period);
  const last = months[months.length - 2]!;
  const scope = (inScope: (iso: string) => boolean) => {
    const rows = decisionRows.filter((x) => x.status !== "waiting" && x.decidedAt && inScope(x.decidedAt));
    const auto = rows.filter((x) => x.decidedBy?.kind === "policy" && x.status !== "blocked").length;
    const recs = reconciliations.filter((r) => inScope(r.at));
    const kept = commitments.filter((k) => inScope(k.madeAt) && k.status === "kept").length;
    const broken = commitments.filter((k) => inScope(k.madeAt) && k.status === "broken").length;
    return {
      actions: rows.length,
      automaticShare: rows.length ? auto / rows.length : 0,
      hoursSaved: Math.round((auto * MINUTES_PER_REVIEW) / 60),
      moneyMatched: Math.round(recs.filter((r) => r.status === "matched").reduce((s, r) => s + r.wargAmount, 0) * 100) / 100,
      exceptionsCaught: recs.filter((r) => r.status === "exception" || r.status === "explained").length + customerChecks.filter((c) => inScope(c.at) && (c.result === "flagged" || c.result === "explained")).length,
      promisesKept: kept + broken ? kept / (kept + broken) : 1,
    };
  };
  return { lastPeriod: last, last: scope((iso) => periodOf(iso) === last), since: scope(() => true), joined: RECORD_MONTHS[0]!.start };
}
