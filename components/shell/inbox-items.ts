"use client";

import { auditSummary, currentPeriod, getAgent, getCurrentUser, listNotifications, listWaitingActions } from "@/lib/data";
import { NOW } from "@/lib/clock";
import { formatPeriod, minutesUntil } from "@/lib/format";
import { AGENT_REPLY_MS, useAppState } from "@/lib/store";
import { useNow } from "@/lib/use-now";
import type { ActorRef } from "@/lib/types";

export type InboxItem = { id: string; at: string; actor: ActorRef; text: string; href: string; kind: "approval" | "timeout" | "reply" | "audit" | "auditor" | "update" };

/** Everything that needs this person, newest first: their approvals, time-outs, agent replies, audit blockers, and updates (ADDENDUM-02 B5.33). */
export function useInbox() {
  const state = useAppState();
  const nowMs = useNow();
  const me = getCurrentUser();
  const items: InboxItem[] = [];
  const waiting = listWaitingActions().filter((a) => !state.decisions[a.id]);
  for (const a of waiting) {
    if (a.timesOutAt && minutesUntil(a.timesOutAt) < 30) items.push({ id: `to_${a.id}`, at: a.requestedAt, actor: { kind: "system", name: "Warg" }, kind: "timeout", text: `${a.summary} times out at ${new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" }).format(new Date(a.timesOutAt))}.`, href: `/approvals?item=${a.id}` });
    else if (a.assignedTo === me.id) items.push({ id: `wf_${a.id}`, at: a.requestedAt, actor: { kind: "agent", agentId: a.agentId }, kind: "approval", text: `${getAgent(a.agentId)?.name} needs you: ${a.summary}.`, href: `/approvals?item=${a.id}` });
  }
  for (const [id, q] of Object.entries(state.asks)) {
    const a = listWaitingActions().find((x) => x.id === id);
    if (a && nowMs && nowMs - q.askedMs >= AGENT_REPLY_MS) items.push({ id: `rp_${id}`, at: NOW.toISOString(), actor: { kind: "agent", agentId: a.agentId }, kind: "reply", text: `${getAgent(a.agentId)?.name} answered your question about ${a.summary}.`, href: `/approvals?item=${id}` });
  }
  const period = currentPeriod();
  const open = auditSummary(period).openItems;
  if (open > 0) items.push({ id: `au_${period}_${open}`, at: NOW.toISOString(), actor: { kind: "system", name: "Warg" }, kind: "audit", text: `${open} ${open === 1 ? "item blocks" : "items block"} ${formatPeriod(period)} sign-off.`, href: "/audits" });
  for (const v of state.auditorViews) {
    const l = state.auditorLinks.find((x) => x.token === v.token);
    if (l) items.push({ id: `av_${v.token}_${v.at}`, at: v.at, actor: { kind: "system", name: "Warg" }, kind: "auditor", text: `${l.email} opened the ${formatPeriod(l.period)} report.`, href: `/audits/reports/${l.period}` });
  }
  // An older notification about the same item is dropped: the live entry says the same thing with today's state.
  const live = new Set(items.map((i) => i.href));
  for (const n of listNotifications()) if (!live.has(n.href)) items.push({ id: n.id, at: n.at, actor: n.actor, kind: "update", text: n.text, href: n.href });
  const seen = new Set<string>();
  const list = items.filter((i) => (seen.has(i.id) ? false : (seen.add(i.id), true))).sort((a, b) => b.at.localeCompare(a.at));
  const read = new Set(state.readNotifications);
  // A brand new workspace has nothing in its inbox yet.
  if (state.workspaceMode === "new") return { items: [] as InboxItem[], read, unread: 0, markRead: state.markNotificationsRead };
  return { items: list, read, unread: list.filter((i) => !read.has(i.id)).length, markRead: state.markNotificationsRead };
}
