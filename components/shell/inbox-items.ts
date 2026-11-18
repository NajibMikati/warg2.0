"use client";

import { listNotifications } from "@/lib/workspace";
import { useAppState } from "@/lib/store";
import type { ActorRef } from "@/lib/types";

export type InboxItem = { id: string; at: string; actor: ActorRef; text: string; href: string; kind: "approval" | "timeout" | "reply" | "audit" | "auditor" | "update" };

/** Everything that needs this person, newest first: their approvals, time-outs, agent replies, audit blockers, and updates (ADDENDUM-02 B5.33). */
export function useInbox() {
  const state = useAppState();
  // Warg 3.0's inbox: verdicts that changed, cases reversed after closing, imports finished. Warg 2.0's approvals and
  // agent replies are set aside with its approvals queue.
  const list: InboxItem[] = listNotifications()
    .map((n) => ({ id: n.id, at: n.at, actor: n.actor, kind: "update" as const, text: n.text, href: n.href }))
    .sort((a, b) => b.at.localeCompare(a.at));
  const read = new Set([...state.readNotifications, ...listNotifications().filter((n) => n.read).map((n) => n.id)]);
  // A brand new workspace has nothing in its inbox yet.
  if (state.workspaceMode === "new") return { items: [] as InboxItem[], read, unread: 0, markRead: state.markNotificationsRead };
  return { items: list, read, unread: list.filter((i) => !read.has(i.id)).length, markRead: state.markNotificationsRead };
}
