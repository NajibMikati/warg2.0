"use client";

import { Check, Inbox } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, FilterPill, IconButton, InlineState, Tooltip } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatWhen } from "@/lib/format";
import { ActorAvatar } from "./actor";
import { useInbox } from "./inbox-items";
import { PageHeader, Toolbar } from "./page-header";

const kindLabel = { approval: "Needs you", timeout: "Times out soon", reply: "Agent replied", audit: "Audit", auditor: "Auditor", update: "Update" } as const;

/** The notifications inbox: a real list of what needs you, each item a link, with mark as read (ADDENDUM-02 B5.33). */
export function InboxPage() {
  const { items, read, unread, markRead } = useInbox();
  const [only, setOnly] = useState(false);
  const rows = items.filter((i) => !only || !read.has(i.id));
  return (
    <>
      <PageHeader
        title="Notifications"
        count={`${unread} unread`}
        actions={
          <Button icon={<Check />} disabled={!unread} onClick={() => markRead(items.map((i) => i.id))}>
            Mark all as read
          </Button>
        }
      />
      <Toolbar>
        <FilterPill pressed={!only} onClick={() => setOnly(false)}>
          All
        </FilterPill>
        <FilterPill pressed={only} onClick={() => setOnly(true)} count={unread || undefined}>
          Unread
        </FilterPill>
      </Toolbar>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {rows.length === 0 ? (
          <InlineState icon={<Inbox />} title={only ? "Nothing unread." : "Nothing needs you."} description="Approvals, agent replies, and audit items that need you show up here." className="h-full" />
        ) : (
          <ul className="mx-auto flex max-w-200 flex-col px-8 py-4 max-md:px-4">
            {rows.map((i) => {
              const isRead = read.has(i.id);
              return (
                <li key={i.id} className="group/n flex items-center gap-3 border-b border-border py-1 last:border-b-0">
                  <Link href={i.href} onClick={() => markRead([i.id])} className="focus-ring flex min-w-0 flex-1 items-start gap-3 rounded-control px-2 py-2.5 hover:bg-hover">
                    <ActorAvatar actor={i.actor} size={28} />
                    <span className="min-w-0 flex-1">
                      <span className={cn("block text-body", isRead ? "text-ink-secondary" : "text-ink")}>{i.text}</span>
                      <span className="mt-0.5 flex items-center gap-2 text-label text-ink-secondary">
                        <span className={cn(i.kind === "timeout" && "text-waiting", i.kind === "audit" && "text-rejected")}>{kindLabel[i.kind]}</span>
                        <span aria-hidden className="h-3 w-px bg-border" />
                        {formatWhen(i.at)}
                      </span>
                    </span>
                    {!isRead && <span className="mt-2 size-2 shrink-0 rounded-full bg-accent" role="img" aria-label="Unread" />}
                  </Link>
                  {!isRead && (
                    <Tooltip content="Mark as read">
                      <IconButton label={`Mark as read: ${i.text}`} onClick={() => markRead([i.id])}>
                        <Check />
                      </IconButton>
                    </Tooltip>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
