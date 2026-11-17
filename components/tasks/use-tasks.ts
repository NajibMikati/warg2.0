"use client";

import { useEffect, useState } from "react";
import { useLive } from "@/components/live/live-provider";
import { getDemoCase, getDemoTask, listDemoCases, listDemoTasks, type CaseView, type TaskView } from "@/lib/tasks";

/**
 * Tasks and cases for the screens. The demo reads Fieldstone's; a signed-in workspace reads its own from /v1/tasks, graded
 * by the same engine on the server. `undefined` while loading, so a page never flashes the demo's figures.
 */

type ApiCase = { id: string; task_id: string; external_id: string; source: "past" | "live"; opened_at: string | null; closed_at: string | null; team: CaseView["team"]; ai: CaseView["ai"]; outcome: CaseView["outcome"] | null; grade: CaseView["grade"] };
type ApiTask = Omit<TaskView, "noun" | "reads" | "agent"> & { cases?: ApiCase[] };

const toCase = (c: ApiCase): CaseView => ({ id: c.id, taskId: c.task_id, ref: c.external_id, source: c.source, openedAt: c.opened_at ?? undefined, closedAt: c.closed_at ?? undefined, team: c.team, ai: c.ai, outcome: c.outcome ?? undefined, grade: c.grade });

function useApi<T>(path: string | null, map: (body: unknown) => T): { data: T | undefined; error: boolean } {
  const [state, setState] = useState<{ path: string | null; data?: T; error: boolean }>({ path: null, error: false });
  useEffect(() => {
    if (!path) return;
    let gone = false;
    fetch(path, { credentials: "same-origin" })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        const body = await r.json();
        if (!gone) setState({ path, data: map(body), error: false });
      })
      .catch(() => !gone && setState({ path, error: true }));
    return () => {
      gone = true;
    };
    // `map` is a pure shape change, written inline by each caller.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  return state.path === path ? { data: state.data, error: state.error } : { data: undefined, error: false };
}

export function useTasks() {
  const live = useLive();
  const api = useApi(live ? "/v1/tasks" : null, (b) => (b as { data: ApiTask[] }).data as TaskView[]);
  return live ? api : { data: listDemoTasks(), error: false };
}

export function useTask(id: string) {
  const live = useLive();
  const api = useApi(live ? `/v1/tasks/${encodeURIComponent(id)}` : null, (b) => {
    const t = b as ApiTask;
    return { task: t as TaskView, cases: (t.cases ?? []).map(toCase) };
  });
  if (live) return api;
  const task = getDemoTask(id);
  return { data: task ? { task, cases: listDemoCases(id) } : null, error: false };
}

/** Every case, newest first. A signed-in workspace sees each task's most recent cases. */
export function useCases() {
  const live = useLive();
  const tasks = useTasks();
  const ids = live && tasks.data ? tasks.data.map((t) => t.id).join(",") : null;
  const [state, setState] = useState<{ key: string | null; cases?: CaseView[]; error: boolean }>({ key: null, error: false });
  useEffect(() => {
    if (!ids) return;
    let gone = false;
    Promise.all(ids.split(",").filter(Boolean).map((id) => fetch(`/v1/tasks/${encodeURIComponent(id)}`, { credentials: "same-origin" }).then((r) => (r.ok ? (r.json() as Promise<ApiTask>) : Promise.reject(new Error(String(r.status)))))))
      .then((ts) => !gone && setState({ key: ids, cases: ts.flatMap((t) => (t.cases ?? []).map(toCase)).sort((a, b) => (b.openedAt ?? "").localeCompare(a.openedAt ?? "")), error: false }))
      .catch(() => !gone && setState({ key: ids, error: true }));
    return () => {
      gone = true;
    };
  }, [ids]);
  if (!live) return { data: listDemoCases(), tasks: listDemoTasks(), error: false };
  if (tasks.error) return { data: undefined, tasks: undefined, error: true };
  if (tasks.data && !tasks.data.length) return { data: [] as CaseView[], tasks: tasks.data, error: false };
  return { data: state.key === ids ? state.cases : undefined, tasks: tasks.data, error: state.key === ids && state.error };
}

export function useCase(id: string) {
  const live = useLive();
  const api = useApi(live ? `/v1/cases/${encodeURIComponent(id)}` : null, (b) => toCase(b as ApiCase));
  const task = useTasks();
  if (!live) {
    const c = getDemoCase(id);
    return { data: c ? { case: c, task: getDemoTask(c.taskId)! } : null, error: false };
  }
  const t = api.data && task.data?.find((x) => x.id === api.data!.taskId);
  return { data: api.data && t ? { case: api.data, task: t } : undefined, error: api.error || task.error };
}
