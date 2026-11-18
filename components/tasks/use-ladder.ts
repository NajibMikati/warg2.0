"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useLive } from "@/components/live/live-provider";
import { getCurrentUser } from "@/lib/workspace";
import { NOW } from "@/lib/clock";
import { demoAutonomy, demoEarned, demoHolds, type Autonomy, type HoldView, type Level, type Limit, type TaskView } from "@/lib/tasks";

/**
 * A workflow's place on the autonomy ladder, and the writes held for a person. A signed-in workspace reads and changes
 * them through the API, which checks the evidence; the demo keeps its changes in this tab, checked by the same rule.
 */

type DemoChange = { autonomy: Autonomy };
const demoChanges = new Map<string, DemoChange>();
const demoDecided = new Map<string, "approved" | "rejected">();
let version = 0;
const listeners = new Set<() => void>();
const bump = () => {
  version++;
  for (const l of listeners) l();
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const useVersion = () => useSyncExternalStore(subscribe, () => version, () => 0);

/** Where a workflow stands now, with any change made in this tab. */
export function useAutonomy(task: TaskView): Autonomy {
  useVersion();
  return demoChanges.get(task.id)?.autonomy ?? task.autonomy;
}

export type SetResult = { ok: true } | { ok: false; reason: string };

export function useLadder(task: TaskView) {
  const live = useLive();
  useVersion();
  const [liveAutonomy, setLiveAutonomy] = useState<Autonomy | null>(null);
  const [liveHolds, setLiveHolds] = useState<HoldView[] | null>(null);
  const autonomy = live ? (liveAutonomy ?? task.autonomy) : (demoChanges.get(task.id)?.autonomy ?? task.autonomy);
  const ladder = { level: autonomy.level, limit: autonomy.limit };

  const loadHolds = useCallback(async () => {
    const r = await fetch(`/v1/tasks/${encodeURIComponent(task.id)}/holds`, { credentials: "same-origin" });
    if (r.ok) setLiveHolds(((await r.json()) as { data: HoldView[] }).data);
  }, [task.id]);
  useEffect(() => {
    if (!live) return;
    let gone = false;
    fetch(`/v1/tasks/${encodeURIComponent(task.id)}/holds`, { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => !gone && b && setLiveHolds((b as { data: HoldView[] }).data));
    return () => {
      gone = true;
    };
  }, [live, task.id]);

  const setLevel = async (level: Level, limit: Limit | null): Promise<SetResult> => {
    if (live) {
      const r = await fetch(`/v1/tasks/${encodeURIComponent(task.id)}/autonomy`, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ level, ...(limit ? { limit } : {}) }) });
      const out = await r.json().catch(() => ({}));
      if (!r.ok) return { ok: false, reason: out?.error?.message ?? "That did not work. Try again." };
      setLiveAutonomy((out as TaskView).autonomy);
      void loadHolds();
      return { ok: true };
    }
    const ok = demoEarned(task.id, level, limit);
    if (!ok.ok) return ok;
    demoChanges.set(task.id, { autonomy: demoAutonomy(task.id, { level, limit }, { at: NOW.toISOString(), by: getCurrentUser().id }) });
    bump();
    return { ok: true };
  };

  const holds = live ? (liveHolds ?? []) : demoHolds(task.id, ladder).map((h) => (demoDecided.has(h.id) ? { ...h, status: demoDecided.get(h.id)!, decided_by: getCurrentUser().id, decided_at: NOW.toISOString() } : h));

  const decide = async (hold: HoldView, decision: "approve" | "reject", reason?: string): Promise<SetResult> => {
    if (live) {
      const r = await fetch(`/v1/holds/${encodeURIComponent(hold.id)}/decide`, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ decision, ...(reason ? { reason } : {}) }) });
      const out = await r.json().catch(() => ({}));
      if (!r.ok) return { ok: false, reason: out?.error?.message ?? "That did not work. Try again." };
      void loadHolds();
      return { ok: true };
    }
    demoDecided.set(hold.id, decision === "approve" ? "approved" : "rejected");
    bump();
    return { ok: true };
  };

  return { autonomy, holds, setLevel, decide, canEarn: (level: Level, limit: Limit | null) => (live ? null : demoEarned(task.id, level, limit)) };
}
