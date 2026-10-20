/**
 * The only door to data. Components never import from lib/mock directly.
 * Today these read typed mock data; a real API replaces this file without touching components.
 */
import { NOW } from "./clock";
import { actionTypeById, actionTypes, vendorById, vendors } from "./mock/registry";
import { agentById, agents } from "./mock/agents";
import { CURRENT_USER_ID, userById, users, workspace } from "./mock/people";
import { agentReplies, defaultAgentReply, waitingActions } from "./mock/actions";
import { policies, policyById } from "./mock/policies";
import { notifications } from "./mock/notifications";
import { customerContexts } from "./mock/queue-context";
import { limitSuggestions } from "./mock/agent-stats";
import { commitments, customerById, customerChecks, customers, dataAccess, reconciliations, signOffs, timelineForCustomer } from "./mock/customers";
import { decisionRows, movedMoney, RECORD_MONTHS, timelineFor, type DecisionRow } from "./mock/decisions";
import { agentStatsFrom, limitEvidenceFrom, periodOf, policyStatsFrom, summarizeAudit, typeRecordsFrom, withinDays, type AuditSummary } from "./metrics";

export type { DecisionRow };
import type { ActionTypeId, Agent, AuditPeriod, CustomerCheck, Policy, User, VendorId } from "./types";

export function getWorkspace() {
  return workspace;
}

export function getCurrentUser(): User {
  return userById[CURRENT_USER_ID]!;
}

export function listUsers() {
  return users;
}

export function getUser(id: string) {
  return userById[id];
}

export function listAgents() {
  return agents;
}

export function getAgent(id: string): Agent | undefined {
  return agentById[id];
}

export function listVendors() {
  return vendors;
}

export function getVendor(id: VendorId) {
  return vendorById[id];
}

export function listActionTypes() {
  return actionTypes;
}

export function getActionType(id: ActionTypeId) {
  return actionTypeById[id];
}

export function listWaitingActions() {
  return waitingActions;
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

export function listPolicies() {
  return policies.map(withStats);
}

export function getPolicy(id: string) {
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
  if (a.customerId && !decisionRows.some((x) => x.customerId === a.customerId && x.status !== "waiting" && (x.decidedAt ?? "") < a.requestedAt)) {
    out.push({ kind: "new_customer", label: "New customer" });
  }
  if (a.timesOutAt && new Date(a.timesOutAt).getTime() - NOW.getTime() < 30 * 60_000) out.push({ kind: "times_out", label: "Times out soon" });
  return out;
}

/** What a reviewer needs about the customer: the numbers are counted from the record, the recent lines are authored events. */
export function getCustomerContext(customerId?: string) {
  if (!customerId) return undefined;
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
  return decisionRows;
}

const decisionById = new Map(decisionRows.map((d) => [d.id, d]));
export function getDecision(id: string) {
  return decisionById.get(id);
}

export function getDecisionTimeline(row: DecisionRow) {
  return timelineFor(row);
}


const memo = <T,>(f: (k: string) => T) => {
  const m = new Map<string, T>();
  return (k: string) => (m.has(k) ? m.get(k)! : (m.set(k, f(k)), m.get(k)!));
};

export const getAgentStats = memo((agentId) => agentStatsFrom(decisionRows, agentId));
export const getLimitRows = memo((agentId) => typeRecordsFrom(decisionRows, agentId));

/** A suggestion's evidence is counted from the record, so "You approved 94 of 96" is always true. */
export const getLimitSuggestion = memo((agentId) => {
  const s = limitSuggestions.find((x) => x.agentId === agentId);
  return s ? { ...s, evidence: limitEvidenceFrom(decisionRows, s.agentId, s.actionTypeId, s.from.value, s.to.value, s.evidence.days) } : undefined;
});

export function formatLimit(l: { kind: "amount" | "count"; value: number; currency?: string; period?: string }, noun = "action") {
  if (l.kind === "amount") return `${new Intl.NumberFormat("en-US", { style: "currency", currency: l.currency ?? "USD" }).format(l.value)} per ${noun}`;
  return `${new Intl.NumberFormat("en-US").format(l.value)} ${l.period === "day" ? "per day" : `per ${noun}`}`;
}

export function listCustomers() {
  return customers;
}
export function customerTotal() {
  return customers.length;
}
export function getCustomer(id: string) {
  return customerById[id];
}
export function getCustomerTimeline(id: string) {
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
  return scoped(commitments, (x) => x.madeAt, scope);
}
export function listReconciliations(scope?: string | Scope) {
  return scoped(reconciliations, (x) => x.at, scope);
}
export function listCustomerChecks(scope?: string | Scope) {
  return scoped(customerChecks, (x) => x.at, scope);
}
export function listDataAccess(scope?: string | Scope) {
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
export function escalationFor(a: { policyId: string; assignedTo?: string }) {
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
  return agentReplies[actionId] ?? defaultAgentReply;
}
