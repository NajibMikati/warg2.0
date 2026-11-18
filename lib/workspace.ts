/**
 * The workspace's directory: people, agents, vendors, action types, and what is waiting on someone. Kept apart from
 * lib/data, so the shell and every 3.0 screen load without Warg 2.0's demo records. lib/data re-exports these.
 */
import { liveData } from "./live";
import { actionTypeById, actionTypes, vendorById, vendors } from "./mock/registry";
import { waitingActions } from "./mock/actions";
import { notifications } from "./mock/notifications";
import { policyById } from "./mock/policies";
import { agentById, agents } from "./mock/agents";
import { CURRENT_USER_ID, userById, users, workspace } from "./mock/people";
import type { ActionTypeId, Agent, User, VendorId } from "./types";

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

export function listNotifications() {
  return notifications;
}

/** A policy's name, without computing its record. */
export function getPolicyName(id: string) {
  return liveData()?.policies.find((p) => p.id === id)?.name ?? policyById[id]?.name;
}
