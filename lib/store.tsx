"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { listAgents } from "./data";

/**
 * Client state for the mock product: things a person changes while using it.
 * A real backend would persist these; here they live for the session.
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

type AppState = {
  resolutions: Record<string, Resolution>;
  resolve: (id: string, r: Resolution) => void;
  assignments: Record<string, string>;
  assign: (id: string, userId: string) => void;
  signedOff: Record<string, { by: string; at: string; hash: string }>;
  signOff: (period: string, s: { by: string; at: string; hash: string }) => void;
  agentOverrides: AgentOverrides;
  setAgentStatus: (id: string, status: "active" | "paused") => void;
  setAgentLimit: (id: string, actionTypeId: string, value: number) => void;
  dismissedSuggestions: Set<string>;
  setSuggestionDismissed: (id: string, dismissed: boolean) => void;
  policyVersions: Record<string, number>;
  bumpPolicyVersion: (id: string, version: number) => void;
  decisions: Record<string, LocalDecision>;
  decide: (d: LocalDecision) => void;
  undoDecision: (actionId: string) => void;
  watching: Set<string>;
  toggleWatching: (agentId: string) => void;
  delegation: { userId: string; until: string; note?: string } | null;
  setDelegation: (d: AppState["delegation"]) => void;
  shortcutsOpen: boolean;
  setShortcutsOpen: (open: boolean) => void;
};

const Ctx = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [watching, setWatching] = useState(() => new Set(listAgents().filter((a) => a.watching).map((a) => a.id)));
  const [delegation, setDelegation] = useState<AppState["delegation"]>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [resolutions, setResolutions] = useState<Record<string, Resolution>>({});
  const resolve = useCallback((id: string, r: Resolution) => setResolutions((p) => ({ ...p, [id]: r })), []);
  const [assignments, setAssignments] = useState<Record<string, string>>({});
  const assign = useCallback((id: string, userId: string) => setAssignments((p) => ({ ...p, [id]: userId })), []);
  const [signedOff, setSignedOff] = useState<Record<string, { by: string; at: string; hash: string }>>({});
  const signOff = useCallback((period: string, v: { by: string; at: string; hash: string }) => setSignedOff((p) => ({ ...p, [period]: v })), []);
  const [agentOverrides, setAgentOverrides] = useState<AgentOverrides>({});
  const setAgentStatus = useCallback((id: string, status: "active" | "paused") => setAgentOverrides((o) => ({ ...o, [id]: { ...o[id], status } })), []);
  const setAgentLimit = useCallback(
    (id: string, t: string, value: number) => setAgentOverrides((o) => ({ ...o, [id]: { ...o[id], limits: { ...o[id]?.limits, [t]: value } } })),
    [],
  );
  const [dismissedSuggestions, setDismissed] = useState<Set<string>>(new Set());
  const setSuggestionDismissed = useCallback(
    (id: string, d: boolean) =>
      setDismissed((s) => {
        const n = new Set(s);
        if (d) n.add(id);
        else n.delete(id);
        return n;
      }),
    [],
  );
  const [policyVersions, setPolicyVersions] = useState<Record<string, number>>({});
  const bumpPolicyVersion = useCallback((id: string, v: number) => setPolicyVersions((p) => ({ ...p, [id]: v })), []);
  const [decisions, setDecisions] = useState<Record<string, LocalDecision>>({});
  const decide = useCallback((d: LocalDecision) => setDecisions((prev) => ({ ...prev, [d.actionId]: d })), []);
  const undoDecision = useCallback(
    (id: string) =>
      setDecisions((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      }),
    [],
  );

  const toggleWatching = useCallback((id: string) => {
    setWatching((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ resolutions, resolve, assignments, assign, signedOff, signOff, agentOverrides, setAgentStatus, setAgentLimit, dismissedSuggestions, setSuggestionDismissed, policyVersions, bumpPolicyVersion, decisions, decide, undoDecision, watching, toggleWatching, delegation, setDelegation, shortcutsOpen, setShortcutsOpen }),
    [resolutions, resolve, assignments, assign, signedOff, signOff, agentOverrides, setAgentStatus, setAgentLimit, dismissedSuggestions, setSuggestionDismissed, policyVersions, bumpPolicyVersion, decisions, decide, undoDecision, watching, toggleWatching, delegation, shortcutsOpen],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAppState must be used inside AppStateProvider");
  return v;
}
