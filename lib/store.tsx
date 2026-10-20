"use client";

import { createContext, useContext, useMemo, useState, useSyncExternalStore } from "react";
import { getCurrentUser, getWorkspace, listAgents } from "./data";
import type { Agent, Policy, Role } from "./types";

/**
 * Client state for the demo product: everything a person changes while using it.
 * It lives in one external store, is saved to localStorage, and syncs across browser tabs,
 * so a decision made in one tab shows in every other tab and survives a reload.
 * A real backend replaces this file; components only use `useAppState()`.
 */

export type LocalDecision = {
  actionId: string;
  status: "approved" | "approved_with_changes" | "rejected";
  reason: string;
  change?: string;
  at: string;
  userId: string;
};

type AgentOverrides = Record<string, { status?: "active" | "paused"; limits?: Record<string, number> }>;

export type Resolution = { note: string; by: string; at: string; assignedTo?: string };

export type SetupStep = "agent" | "policy" | "team" | "slack";

export type Account = { name: string; email: string; company: string; role: string; agentCount: string } | null;

type Data = {
  version: 1;
  decisions: Record<string, LocalDecision>;
  watching: string[];
  delegation: { userId: string; until: string; note?: string } | null;
  agentOverrides: AgentOverrides;
  dismissedSuggestions: string[];
  policyVersions: Record<string, number>;
  publishedPolicies: string[];
  resolutions: Record<string, Resolution>;
  assignments: Record<string, string>;
  signedOff: Record<string, { by: string; at: string; hash: string; preparedBy?: string; preparedAt?: string }>;
  connectedAgents: Agent[];
  invites: { email: string; role: Role }[];
  slackConnected: boolean;
  readNotifications: string[];
  setupDone: SetupStep[];
  setupOpen: boolean;
  tourSeen: boolean;
  account: Account;
  savedViews: { id: string; name: string; filters: Record<string, string[]> }[];
  customPolicies: Policy[];
  /** Questions sent back to agents from Approvals. `askedMs` is wall-clock time, so the reply arrives a few seconds later (ADDENDUM-02 B1.18). */
  asks: Record<string, { question: string; by: string; at: string; askedMs: number }>;
  /** Read-only, time-limited links for external auditors, and every view of them (ADDENDUM-02 B4.29). */
  auditorLinks: AuditorLink[];
  auditorViews: { token: string; at: string; path: string }[];
  /** Two-person sign-off: who prepared each period, and who was asked to sign (B4.31). */
  signPrep: Record<string, { by: string; at: string; signer: string; requestedMs: number }>;
  /** Internal controls each check satisfies, as edited in Settings (B4.32). */
  controlMap: Record<string, { id: string; name: string }>;
};

export type AuditorLink = { token: string; email: string; period: string; createdBy: string; createdAt: string; expiresOn: string; revoked?: boolean };

/** How long an agent takes to answer in the demo. */
export const AGENT_REPLY_MS = 6000;

const KEY = "warg-demo-v1";

function initialData(): Data {
  return {
    version: 1,
    decisions: {},
    watching: listAgents()
      .filter((a) => a.watching)
      .map((a) => a.id),
    delegation: null,
    agentOverrides: {},
    dismissedSuggestions: [],
    policyVersions: {},
    publishedPolicies: [],
    resolutions: {},
    assignments: {},
    signedOff: {},
    connectedAgents: [],
    invites: [{ email: "sam.ortiz@fieldstone.com", role: "auditor" }],
    slackConnected: false,
    readNotifications: ["ntf_4", "ntf_5"],
    setupDone: [],
    setupOpen: false,
    tourSeen: false,
    account: null,
    savedViews: [],
    asks: {},
    auditorLinks: [],
    auditorViews: [],
    signPrep: {},
    controlMap: {},
    customPolicies: [],
  };
}

const SERVER = initialData();
let state: Data = SERVER;
let loaded = false;
const listeners = new Set<() => void>();

function read(): Data {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return initialData();
    const parsed = JSON.parse(raw) as Partial<Data>;
    return parsed.version === 1 ? { ...initialData(), ...parsed } : initialData();
  } catch {
    return initialData();
  }
}

function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  state = read();
  // Another tab changed the demo: take its state.
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    state = e.newValue ? read() : initialData();
    listeners.forEach((l) => l());
  });
}

function update(fn: (d: Data) => Data) {
  ensureLoaded();
  state = fn(state);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage can be full or blocked. The change still applies to this tab.
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  ensureLoaded();
  listeners.add(l);
  return () => listeners.delete(l);
}

function getSnapshot() {
  ensureLoaded();
  return state;
}

/** Clears every change made in the demo, in every tab. */
export function resetDemo() {
  update(() => initialData());
}

const set = <K extends keyof Data>(k: K, v: Data[K] | ((prev: Data[K]) => Data[K])) =>
  update((d) => ({ ...d, [k]: typeof v === "function" ? (v as (p: Data[K]) => Data[K])(d[k]) : v }));

const actions = {
  decide: (d: LocalDecision) => set("decisions", (p) => ({ ...p, [d.actionId]: d })),
  undoDecision: (id: string) =>
    set("decisions", (p) => {
      const n = { ...p };
      delete n[id];
      return n;
    }),
  toggleWatching: (id: string) => set("watching", (p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])),
  setDelegation: (d: Data["delegation"]) => set("delegation", d),
  setAgentStatus: (id: string, status: "active" | "paused") => set("agentOverrides", (o) => ({ ...o, [id]: { ...o[id], status } })),
  setAgentLimit: (id: string, t: string, value: number) => set("agentOverrides", (o) => ({ ...o, [id]: { ...o[id], limits: { ...o[id]?.limits, [t]: value } } })),
  setSuggestionDismissed: (id: string, d: boolean) => set("dismissedSuggestions", (p) => (d ? [...new Set([...p, id])] : p.filter((x) => x !== id))),
  bumpPolicyVersion: (id: string, v: number) =>
    update((d) => ({ ...d, policyVersions: { ...d.policyVersions, [id]: v }, publishedPolicies: [...new Set([...d.publishedPolicies, id])] })),
  saveView: (v: { id: string; name: string; filters: Record<string, string[]> }) => set("savedViews", (p) => [...p.filter((x) => x.id !== v.id), v]),
  savePolicy: (p: Policy) => set("customPolicies", (list) => [...list.filter((x) => x.id !== p.id), p]),
  updateAccount: (patch: Partial<NonNullable<Account>>) =>
    update((d) => ({ ...d, account: { name: "Priya Raman", email: "priya@fieldstone.com", company: "Fieldstone", role: "Controller", agentCount: "", ...d.account, ...patch } })),
  resolve: (id: string, r: Resolution) => set("resolutions", (p) => ({ ...p, [id]: r })),
  assign: (id: string, userId: string) => set("assignments", (p) => ({ ...p, [id]: userId })),
  signOff: (period: string, v: { by: string; at: string; hash: string; preparedBy?: string; preparedAt?: string }) => set("signedOff", (p) => ({ ...p, [period]: v })),
  connectAgent: (a: Agent) => set("connectedAgents", (p) => [...p.filter((x) => x.id !== a.id), a]),
  addInvites: (inv: { email: string; role: Role }[]) => set("invites", (p) => [...p, ...inv.filter((i) => !p.some((x) => x.email === i.email))]),
  cancelInvite: (email: string) => set("invites", (p) => p.filter((x) => x.email !== email)),
  setSlackConnected: (v: boolean) => set("slackConnected", v),
  markNotificationsRead: (ids: string[]) => set("readNotifications", (p) => [...new Set([...p, ...ids])]),
  completeSetup: (s: SetupStep) => set("setupDone", (p) => (p.includes(s) ? p : [...p, s])),
  setSetupOpen: (v: boolean) => set("setupOpen", v),
  setTourSeen: (v: boolean) => set("tourSeen", v),
  setAccount: (a: Account) => set("account", a),
  askAgent: (actionId: string, q: { question: string; by: string; at: string }) => set("asks", (p) => ({ ...p, [actionId]: { ...q, askedMs: Date.now() } })),
  createAuditorLink: (l: AuditorLink) => set("auditorLinks", (p) => [...p, l]),
  revokeAuditorLink: (token: string) => set("auditorLinks", (p) => p.map((l) => (l.token === token ? { ...l, revoked: true } : l))),
  logAuditorView: (token: string, path: string, at: string) => set("auditorViews", (p) => [...p, { token, path, at }]),
  prepareSignOff: (period: string, v: { by: string; at: string; signer: string }) => set("signPrep", (p) => ({ ...p, [period]: { ...v, requestedMs: Date.now() } })),
  setControl: (key: string, v: { id: string; name: string }) => set("controlMap", (p) => ({ ...p, [key]: v })),
  clearAsk: (actionId: string) =>
    set("asks", (p) => {
      const n = { ...p };
      delete n[actionId];
      return n;
    }),
};

type AppState = Omit<Data, "watching" | "dismissedSuggestions"> &
  typeof actions & {
    watching: Set<string>;
    dismissedSuggestions: Set<string>;
    shortcutsOpen: boolean;
    setShortcutsOpen: (o: boolean) => void;
    tourOpen: boolean;
    setTourOpen: (o: boolean) => void;
  };

const Ctx = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const data = useSyncExternalStore(subscribe, getSnapshot, () => SERVER);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const value = useMemo<AppState>(
    () => ({
      ...data,
      ...actions,
      watching: new Set(data.watching),
      dismissedSuggestions: new Set(data.dismissedSuggestions),
      shortcutsOpen,
      setShortcutsOpen,
      tourOpen,
      setTourOpen,
    }),
    [data, shortcutsOpen, tourOpen],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAppState must be used inside AppStateProvider");
  return v;
}

/** For pages outside the app shell (sign up, onboarding) that still write to the demo. */
export const demoActions = actions;

/** Who is signed in: the account created at sign up, or the seeded controller. */
export function useIdentity() {
  const { account } = useAppState();
  const me = getCurrentUser();
  const ws = getWorkspace();
  return {
    name: account?.name || me.name,
    title: account?.role || me.title,
    email: account?.email || me.email,
    company: account?.company || ws.name,
  };
}

/** Every agent: the seeded ones plus any connected in this demo. */
export function useAgents() {
  const { connectedAgents } = useAppState();
  return useMemo(() => [...listAgents(), ...connectedAgents], [connectedAgents]);
}
