"use client";

import { liveData } from "./live";
import { createContext, useContext, useMemo, useState, useSyncExternalStore } from "react";
import { NOW } from "./clock";
import { getCurrentUser, getWorkspace, listAgents, listUsers } from "./workspace";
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
  /** Pause all or incident mode: every agent, or one action type, held until someone resumes (ADDENDUM-02 B5.34). */
  incident: { scope: "all" | string; by: string; at: string; reason: string } | null;
  /** Changes people made to Warg itself, newest last (ADDENDUM-02 C3). Seeded history lives in lib/mock/activity.ts. */
  activity: ActivityEntry[];
  /** Watch only: record what Warg would decide but let everything through (ADDENDUM-02 C1). */
  shadow: { workspace: boolean; agents: string[] };
  /** Approval authority per person, overriding the defaults (ADDENDUM-02 C2). */
  authority: Record<string, { max: number | null; types: string[] }>;
  /** Demo: Fieldstone's full record, or a brand new workspace with one agent and no history (ADDENDUM-02 C4). */
  workspaceMode: "fieldstone" | "new";
  /** Test actions sent from an agent page. Labeled Test, never counted in audits or metrics (ADDENDUM-02 C5). */
  testActions: TestAction[];
};

export type ActivityEntry = { id: string; at: string; by: string; kind: string; target: string; before?: string; after?: string; from: string };
export type TestAction = { id: string; at: string; by: string; agentId: string; type: string; amount?: number; customer: string; verdict: string; why: string[] };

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
    incident: null,
    activity: [],
    shadow: { workspace: false, agents: [] },
    authority: {},
    workspaceMode: "fieldstone",
    testActions: [],
    customPolicies: [],
  };
}

const SERVER = initialData();
let state: Data = SERVER;
let loaded = false;
const listeners = new Set<() => void>();

/**
 * True when the app runs inside the landing page's hero window. There every visitor gets a fresh, private demo:
 * nothing is read from or written to this browser's saved demo, so playing in the hero never changes the app.
 */
const embedded = () => typeof window !== "undefined" && window.self !== window.top;

function read(): Data {
  if (embedded()) return initialData();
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
  if (embedded()) return;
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
    if (!embedded()) localStorage.setItem(KEY, JSON.stringify(state));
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

const agentName = (id: string) => listAgents().find((a) => a.id === id)?.name ?? id;
const userName = (id: string) => listUsers().find((u) => u.id === id)?.name ?? id;
const money = (n?: number) => (n == null ? undefined : new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n));

let activitySeq = 0;
/** The product's clock: changes made in this session read as "now", a second apart so their order holds. */
const nowIso = () => new Date(NOW.getTime() + activitySeq * 1000).toISOString();
/** Every change to Warg itself lands on the activity log: who, when, what changed, and from where. */
const logged = (d: Data, kind: string, target: string, before?: string, after?: string): Data => ({
  ...d,
  activity: [...d.activity, { id: `act_log_${Date.now().toString(36)}_${activitySeq++}`, at: nowIso(), by: getCurrentUser().id, kind, target, before, after, from: "Web app, Brooklyn, NY" }],
});

const actions = {
  decide: (d: LocalDecision) => set("decisions", (p) => ({ ...p, [d.actionId]: d })),
  undoDecision: (id: string) =>
    set("decisions", (p) => {
      const n = { ...p };
      delete n[id];
      return n;
    }),
  toggleWatching: (id: string) => set("watching", (p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id])),
  setDelegation: (v: Data["delegation"]) => update((d) => logged({ ...d, delegation: v }, v ? "Delegation set" : "Delegation ended", "Approvals", d.delegation ? `To ${userName(d.delegation.userId)}` : "None", v ? `To ${userName(v.userId)} until ${v.until.slice(0, 10)}` : "None")),
  setAgentStatus: (id: string, status: "active" | "paused") =>
    update((d) => logged({ ...d, agentOverrides: { ...d.agentOverrides, [id]: { ...d.agentOverrides[id], status } } }, status === "paused" ? "Agent paused" : "Agent resumed", agentName(id), status === "paused" ? "Active" : "Paused", status === "paused" ? "Paused" : "Active")),
  setAgentLimit: (id: string, t: string, value: number) =>
    update((d) => {
      const before = d.agentOverrides[id]?.limits?.[t] ?? listAgents().find((a) => a.id === id)?.limits.find((l) => l.actionTypeId === t)?.value;
      return logged({ ...d, agentOverrides: { ...d.agentOverrides, [id]: { ...d.agentOverrides[id], limits: { ...d.agentOverrides[id]?.limits, [t]: value } } } }, "Limit changed", `${agentName(id)}, ${t.replace(/_/g, " ")}`, money(before), money(value));
    }),
  setSuggestionDismissed: (id: string, d: boolean) => set("dismissedSuggestions", (p) => (d ? [...new Set([...p, id])] : p.filter((x) => x !== id))),
  bumpPolicyVersion: (id: string, v: number, name = id) =>
    update((d) => logged({ ...d, policyVersions: { ...d.policyVersions, [id]: v }, publishedPolicies: [...new Set([...d.publishedPolicies, id])] }, "Policy published", name, `Version ${v - 1}`, `Version ${v}`)),
  saveView: (v: { id: string; name: string; filters: Record<string, string[]> }) => set("savedViews", (p) => [...p.filter((x) => x.id !== v.id), v]),
  savePolicy: (p: Policy) => set("customPolicies", (list) => [...list.filter((x) => x.id !== p.id), p]),
  updateAccount: (patch: Partial<NonNullable<Account>>) =>
    update((d) => ({ ...d, account: { name: "Priya Raman", email: "priya@fieldstone.com", company: "Fieldstone", role: "Controller", agentCount: "", ...d.account, ...patch } })),
  resolve: (id: string, r: Resolution) => set("resolutions", (p) => ({ ...p, [id]: r })),
  assign: (id: string, userId: string) => set("assignments", (p) => ({ ...p, [id]: userId })),
  signOff: (period: string, v: { by: string; at: string; hash: string; preparedBy?: string; preparedAt?: string }) => set("signedOff", (p) => ({ ...p, [period]: v })),
  connectAgent: (a: Agent) => update((d) => logged({ ...d, connectedAgents: [...d.connectedAgents.filter((x) => x.id !== a.id), a] }, "Agent connected", a.name, undefined, `Model ${a.modelVersion}`)),
  addInvites: (inv: { email: string; role: Role }[]) =>
    update((d) => {
      const fresh = inv.filter((i) => !d.invites.some((x) => x.email === i.email));
      let n: Data = { ...d, invites: [...d.invites, ...fresh] };
      for (const i of fresh) n = logged(n, "Member invited", i.email, undefined, i.role.charAt(0).toUpperCase() + i.role.slice(1));
      return n;
    }),
  cancelInvite: (email: string) => set("invites", (p) => p.filter((x) => x.email !== email)),
  setSlackConnected: (v: boolean) => set("slackConnected", v),
  markNotificationsRead: (ids: string[]) => set("readNotifications", (p) => [...new Set([...p, ...ids])]),
  completeSetup: (s: SetupStep) => set("setupDone", (p) => (p.includes(s) ? p : [...p, s])),
  setSetupOpen: (v: boolean) => set("setupOpen", v),
  setTourSeen: (v: boolean) => set("tourSeen", v),
  setAccount: (a: Account) => set("account", a),
  askAgent: (actionId: string, q: { question: string; by: string; at: string }) => set("asks", (p) => ({ ...p, [actionId]: { ...q, askedMs: Date.now() } })),
  createAuditorLink: (l: AuditorLink) => update((d) => logged({ ...d, auditorLinks: [...d.auditorLinks, l] }, "Auditor link created", `${l.email}, ${l.period}`, undefined, `Until ${l.expiresOn}`)),
  revokeAuditorLink: (token: string) => update((d) => logged({ ...d, auditorLinks: d.auditorLinks.map((l) => (l.token === token ? { ...l, revoked: true } : l)) }, "Auditor link revoked", d.auditorLinks.find((l) => l.token === token)?.email ?? token, "Active", "Revoked")),
  logAuditorView: (token: string, path: string, at: string) => set("auditorViews", (p) => [...p, { token, path, at }]),
  prepareSignOff: (period: string, v: { by: string; at: string; signer: string }) => set("signPrep", (p) => ({ ...p, [period]: { ...v, requestedMs: Date.now() } })),
  setControl: (key: string, v: { id: string; name: string }) => update((d) => logged({ ...d, controlMap: { ...d.controlMap, [key]: v } }, "Control mapping changed", key.replace(/_/g, " "), d.controlMap[key]?.id, `${v.id}, ${v.name}`)),
  startIncident: (scope: "all" | string, reason: string) =>
    update((d) => logged({ ...d, incident: { scope, reason, by: getCurrentUser().id, at: nowIso() } }, "Agents paused", scope === "all" ? "Every agent" : `Every ${scope.replace(/_/g, " ")}`, "Running", `Paused: ${reason}`)),
  endIncident: (reason: string) => update((d) => logged({ ...d, incident: null }, "Agents resumed", d.incident?.scope === "all" ? "Every agent" : `Every ${(d.incident?.scope ?? "").replace(/_/g, " ")}`, "Paused", `Running: ${reason}`)),
  setShadow: (v: Data["shadow"]) => update((d) => logged({ ...d, shadow: v }, "Watch only changed", v.workspace ? "Workspace" : "Agents", d.shadow.workspace ? "Watch only" : `${d.shadow.agents.length} agents watching`, v.workspace ? "Watch only" : `${v.agents.length} agents watching`)),
  setAuthority: (userId: string, v: { max: number | null; types: string[] }) => update((d) => logged({ ...d, authority: { ...d.authority, [userId]: v } }, "Approval authority changed", userName(userId), undefined, v.max == null ? "No amount limit" : `Up to ${money(v.max)}`)),
  setWorkspaceMode: (m: Data["workspaceMode"]) => set("workspaceMode", m),
  addTestAction: (t: TestAction) => set("testActions", (p) => [...p, t]),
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

/** The app state when a provider is present, such as in the app shell; undefined on sign in, where previews render without one. */
export function useMaybeAppState() {
  return useContext(Ctx) ?? undefined;
}

/** For pages outside the app shell (sign up, onboarding) that still write to the demo. */
export const demoActions = actions;

/** Who is signed in: the account created at sign up, or the seeded controller. */
export function useIdentity() {
  const { account } = useAppState();
  const me = getCurrentUser();
  const ws = getWorkspace();
  if (liveData()) return { name: me.name, title: me.title, email: me.email, company: ws.name };
  return {
    name: account?.name || me.name,
    title: account?.role || me.title,
    email: account?.email || me.email,
    company: account?.company || ws.name,
  };
}

/** Every agent: the seeded ones plus any connected in this demo. */
export function useAgents() {
  // A signed-in workspace lists its own agents; the demo adds any connected in this browser. Hooks run either way.
  const connected = useMaybeAppState()?.connectedAgents;
  const live = Boolean(liveData());
  return useMemo(() => (live || !connected ? listAgents() : [...listAgents(), ...connected]), [live, connected]);
}
