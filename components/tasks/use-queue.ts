"use client";

import { useSyncExternalStore } from "react";
import { useLive } from "@/components/live/live-provider";
import { getCurrentUser } from "@/lib/workspace";
import { NOW } from "@/lib/clock";
import { gradeCase, type Value } from "@/server/core/grade";
import { actionsOf, type CaseView, type TaskView } from "@/lib/tasks";
import { useCases } from "./use-tasks";

/**
 * The team's queue: open cases nobody on the team has logged yet, and cases whose outcome no system has reported, for a
 * person to settle. A signed-in workspace writes through the API; the demo keeps what is logged here for this tab.
 */

type Logged = { fields: Record<string, Value>; note?: string; at: string; by: string };
const logged = new Map<string, Logged>();
const settled = new Map<string, { fields: Record<string, Value>; changed?: string; at: string; by: string }>();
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

export type QueueItem = { c: CaseView; task: TaskView; kind: "decide" | "outcome" };

/** A case with what was logged in this tab applied, graded again by the engine. */
function applied(c: CaseView, task: TaskView): CaseView {
  const l = logged.get(c.id);
  const o = settled.get(c.id);
  if (!l && !o) return c;
  const team = l ? [...c.team, { action: "decide", fields: l.fields }] : c.team;
  const outcome = o ? { fields: o.fields, ...(o.changed ? { changed: o.changed } : {}) } : c.outcome;
  return { ...c, team, outcome, grade: gradeCase(task, { id: c.id, team, ai: c.ai, outcome }) };
}

export function useQueue() {
  const live = useLive();
  useSyncExternalStore(subscribe, () => version, () => 0);
  const { data: cases, tasks, error } = useCases();
  if (!cases || !tasks) return { items: undefined, error, live: Boolean(live) };
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const items: QueueItem[] = [];
  for (const raw of cases) {
    const task = byId.get(raw.taskId);
    if (!task || raw.outcome) continue;
    const c = applied(raw, task);
    if (c.outcome) continue;
    if (!c.team.length) items.push({ c, task, kind: "decide" });
    else if (actionsOf(c.ai).length) items.push({ c, task, kind: "outcome" });
  }
  // Oldest first: the case that has waited longest is the one to do next.
  items.sort((a, b) => (a.c.openedAt ?? "").localeCompare(b.c.openedAt ?? ""));
  return { items, error, live: Boolean(live) };
}

export type Result = { ok: true; c: CaseView } | { ok: false; reason: string };

async function post(path: string, body: unknown) {
  const r = await fetch(path, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(out?.error?.message ?? "That did not work, and nothing was saved. Try again.");
  return out;
}

export async function logDecision(live: boolean, item: QueueItem, fields: Record<string, Value>, note?: string): Promise<Result> {
  if (live) {
    try {
      await post(`/v1/cases/${encodeURIComponent(item.c.id)}/team`, { fields, ...(note ? { note } : {}) });
    } catch (e) {
      return { ok: false, reason: (e as Error).message };
    }
  }
  logged.set(item.c.id, { fields, note, at: NOW.toISOString(), by: getCurrentUser().id });
  bump();
  return { ok: true, c: applied(item.c, item.task) };
}

export async function settleOutcome(live: boolean, item: QueueItem, fields: Record<string, Value>, changed?: string): Promise<Result> {
  if (live) {
    try {
      await post(`/v1/cases/${encodeURIComponent(item.c.id)}/outcome`, { fields, ...(changed ? { changed } : {}) });
    } catch (e) {
      return { ok: false, reason: (e as Error).message };
    }
  }
  settled.set(item.c.id, { fields, changed, at: NOW.toISOString(), by: getCurrentUser().id });
  bump();
  return { ok: true, c: applied(item.c, item.task) };
}
