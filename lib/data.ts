/**
 * The only door to data. Components never import from lib/mock directly.
 * Today these read typed mock data; a real API replaces this file without touching components.
 */
import { actionTypeById, actionTypes, vendorById, vendors } from "./mock/registry";
import { agentById, agents } from "./mock/agents";
import { CURRENT_USER_ID, userById, users, workspace } from "./mock/people";
import { waitingActions } from "./mock/actions";
import { policies, policyById } from "./mock/policies";
import { notifications } from "./mock/notifications";
import { customerContexts, trackRecords } from "./mock/queue-context";
import { agentStats, limitRows, limitSuggestions } from "./mock/agent-stats";
import { auditPeriods, commitments, customerById, customerChecks, customers, CUSTOMER_ACTIONS_CHECKED, CUSTOMER_TOTAL, dataAccess, MONEY_ACTIONS_THIS_PERIOD, reconciliations, timelineForCustomer } from "./mock/customers";
import { decisionRows, timelineFor, type DecisionRow } from "./mock/decisions";

export type { DecisionRow };
import type { ActionTypeId, Agent, User, VendorId } from "./types";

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

export function listPolicies() {
  return policies;
}

export function getPolicy(id: string) {
  return policyById[id];
}

/** Kept for call sites that only need the name and version. */
export function getPolicyHeader(id: string) {
  return policyById[id];
}

export function listNotifications() {
  return notifications;
}

/** Counts shown in the sidebar. Audits: items that block sign-off (money exceptions, customer flags, overdue commitments). */
export function getNavCounts() {
  return {
    approvals: waitingActions.length,
    audits: 4 + 2 + 1,
    notifications: notifications.filter((n) => !n.read).length,
  };
}

export function agentLabel(agent: Agent) {
  return `${agent.name}, ${vendorById[agent.vendorId]?.name ?? ""}`;
}

export function getCustomerContext(customerId?: string) {
  return customerId ? customerContexts[customerId] : undefined;
}

export function getTrackRecord(agentId: string, actionTypeId: string) {
  return trackRecords[`${agentId}:${actionTypeId}`] ?? { proposed: 0, unchanged: 0, changed: 0, rejected: 0, bad: 0 };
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

export function getDecision(id: string) {
  return decisionRows.find((d) => d.id === id);
}

export function getDecisionTimeline(row: DecisionRow) {
  return timelineFor(row);
}

export function listDecisionsForCustomer(customerId: string) {
  return decisionRows.filter((d) => d.customerId === customerId);
}

export function getAgentStats(agentId: string) {
  return agentStats[agentId] ?? { actions: 0, byPolicy: 0, byPeople: 0, approvedUnchanged: 0, decided: 0, bad: 0, reversed: 0 };
}

export function getLimitRows(agentId: string) {
  return limitRows[agentId] ?? {};
}

export function listLimitSuggestions() {
  return limitSuggestions;
}

export function getLimitSuggestion(agentId: string) {
  return limitSuggestions.find((s) => s.agentId === agentId);
}

export function formatLimit(l: { kind: "amount" | "count"; value: number; currency?: string; period?: string }, noun = "action") {
  if (l.kind === "amount") return `${new Intl.NumberFormat("en-US", { style: "currency", currency: l.currency ?? "USD" }).format(l.value)} per ${noun}`;
  return `${new Intl.NumberFormat("en-US").format(l.value)} ${l.period === "day" ? "per day" : `per ${noun}`}`;
}

export function listCustomers() {
  return customers;
}
export function customerTotal() {
  return CUSTOMER_TOTAL;
}
export function getCustomer(id: string) {
  return customerById[id];
}
export function getCustomerTimeline(id: string) {
  return timelineForCustomer(id);
}
export function listCommitments(customerId?: string) {
  return customerId ? commitments.filter((c) => c.customerId === customerId) : commitments;
}
export function listReconciliations(customerId?: string) {
  return customerId ? reconciliations.filter((r) => r.customerId === customerId) : reconciliations;
}
export function listCustomerChecks(customerId?: string) {
  return customerId ? customerChecks.filter((c) => c.customerId === customerId) : customerChecks;
}
export function listDataAccess(customerId?: string) {
  return customerId ? dataAccess.filter((c) => c.customerId === customerId) : dataAccess;
}
export function listAuditPeriods() {
  return auditPeriods;
}
export function auditTotals() {
  return { moneyActions: MONEY_ACTIONS_THIS_PERIOD, customerActionsChecked: CUSTOMER_ACTIONS_CHECKED };
}
