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

type AppState = {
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
    () => ({ decisions, decide, undoDecision, watching, toggleWatching, delegation, setDelegation, shortcutsOpen, setShortcutsOpen }),
    [decisions, decide, undoDecision, watching, toggleWatching, delegation, shortcutsOpen],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAppState must be used inside AppStateProvider");
  return v;
}
