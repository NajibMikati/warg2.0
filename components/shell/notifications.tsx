"use client";

import Link from "next/link";
import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger, TextButton } from "@/components/ui";
import { listNotifications } from "@/lib/data";
import { formatWhen } from "@/lib/format";
import { cn } from "@/lib/cn";
import { ActorAvatar } from "./actor";

export function NotificationsPopover({ children }: { children: React.ReactElement }) {
  const [read, setRead] = useState<Set<string>>(() => new Set(listNotifications().filter((n) => n.read).map((n) => n.id)));
  const items = listNotifications();
  return (
    <Popover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent side="right" align="end" sideOffset={8} width={360}>
        <div className="flex h-11 items-center justify-between border-b border-border px-4">
          <p className="text-body font-medium">Notifications</p>
          <TextButton tone="secondary" className="text-small" onClick={() => setRead(new Set(items.map((n) => n.id)))}>
            Mark all as read
          </TextButton>
        </div>
        <ul className="max-h-96 overflow-y-auto p-1">
          {items.map((n) => (
            <li key={n.id}>
              <Link
                href={n.href}
                onClick={() => setRead((r) => new Set(r).add(n.id))}
                className="focus-ring flex gap-3 rounded-control px-3 py-2.5 hover:bg-hover"
              >
                <ActorAvatar actor={n.actor} size={24} />
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-small", read.has(n.id) ? "text-ink-secondary" : "text-ink")}>{n.text}</span>
                  <span className="text-label text-ink-secondary">{formatWhen(n.at)}</span>
                </span>
                {!read.has(n.id) && <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" role="img" aria-label="Unread" />}
              </Link>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
