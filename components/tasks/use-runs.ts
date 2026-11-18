"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useLive } from "@/components/live/live-provider";
import { getCurrentUser } from "@/lib/workspace";
import { NOW } from "@/lib/clock";
import { demoLearned, demoRunReport, getDemoRun, listDemoRuns, type LearnedView, type RunView } from "@/lib/tasks";

/**
 * Shadow runs and what Warg learned, for the screens. A signed-in workspace reads the API, and a running run's page
 * refreshes on its own; the demo computes them with the same engine, and keeps runs started here for this tab.
 */

const started: Omit<RunView, "report">[] = [];
let version = 0;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const useVersion = () => useSyncExternalStore(subscribe, () => version, () => 0);

function useJson<T>(path: string | null, every?: number): { data: T | undefined; error: boolean; reload: () => void } {
  const [state, setState] = useState<{ path: string | null; data?: T; error: boolean }>({ path: null, error: false });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!path) return;
    let gone = false;
    const load = () =>
      fetch(path, { credentials: "same-origin" })
        .then(async (r) => {
          if (!r.ok) throw new Error(String(r.status));
          const body = (await r.json()) as T;
          if (!gone) setState({ path, data: body, error: false });
        })
        .catch(() => !gone && setState((s) => ({ path, data: s.path === path ? s.data : undefined, error: true })));
    void load();
    const timer = every ? setInterval(() => void load(), every) : undefined;
    return () => {
      gone = true;
      if (timer) clearInterval(timer);
    };
  }, [path, every, tick]);
  const mine = state.path === path;
  return { data: mine ? state.data : undefined, error: mine && state.error, reload: () => setTick((n) => n + 1) };
}

export function useRuns(taskId: string) {
  const live = useLive();
  useVersion();
  const api = useJson<{ data: RunView[] }>(live ? `/v1/tasks/${encodeURIComponent(taskId)}/runs` : null);
  if (live) return { data: api.data?.data, error: api.error, reload: api.reload };
  return { data: [...started.filter((r) => r.task_id === taskId).map(demoRunReport), ...listDemoRuns(taskId)], error: false, reload: () => {} };
}

/** One run. While it runs, a signed-in workspace's copy refreshes every fifteen seconds. */
export function useRun(id: string) {
  const live = useLive();
  useVersion();
  const api = useJson<RunView>(live ? `/v1/runs/${encodeURIComponent(id)}` : null, 15_000);
  if (live) return { data: api.error && !api.data ? null : api.data, error: api.error };
  const mine = started.find((r) => r.id === id);
  return { data: mine ? demoRunReport(mine) : (getDemoRun(id) ?? null), error: false };
}

export async function startRun(live: boolean, taskId: string, input: { name?: string; days: number }): Promise<{ ok: true; id: string } | { ok: false; reason: string }> {
  if (live) {
    const r = await fetch(`/v1/tasks/${encodeURIComponent(taskId)}/runs`, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
    const out = await r.json().catch(() => ({}));
    return r.ok ? { ok: true, id: (out as RunView).id } : { ok: false, reason: out?.error?.message ?? "That did not work. Try again." };
  }
  const id = `run_demo_${started.length + 1}`;
  const start = NOW.toISOString();
  started.unshift({ id, task_id: taskId, name: input.name || `${input.days}-day shadow run`, starts_at: start, ends_at: new Date(NOW.getTime() + input.days * 86_400_000).toISOString(), created_by: getCurrentUser().id, created_at: start });
  version++;
  for (const l of listeners) l();
  return { ok: true, id };
}

export function useLearned(taskId: string) {
  const live = useLive();
  const api = useJson<LearnedView>(live ? `/v1/tasks/${encodeURIComponent(taskId)}/learned` : null);
  if (live) return { data: api.data, error: api.error };
  return { data: demoLearned(taskId), error: false };
}
