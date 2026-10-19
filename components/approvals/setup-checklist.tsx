"use client";

import { Bot, Check, ChevronRight, MessageSquare, Scale, Users, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconButton } from "@/components/ui";
import { cn } from "@/lib/cn";

const items = [
  { id: "agent", title: "Connect your first agent", desc: "Route a support, sales, or IT agent through Warg.", icon: Bot, href: "/agents?connect=1" },
  { id: "policy", title: "Write your first policy", desc: "Decide what runs on its own and what waits for a person.", icon: Scale, href: "/policies/pol_new_action" },
  { id: "team", title: "Invite your team", desc: "Add the approvers who clear the queue.", icon: Users, href: "/settings/team" },
  { id: "slack", title: "Connect Slack", desc: "Get approvals where your team already works.", icon: MessageSquare, href: "/settings/notifications" },
];

/** Unify 16: a 320px right column with a checklist; finished rows sink to the bottom. */
export function SetupChecklist({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [done, setDone] = useState<Set<string>>(new Set(["slack"]));
  const ordered = [...items.filter((i) => !done.has(i.id)), ...items.filter((i) => done.has(i.id))];
  return (
    <aside aria-label="Guided setup" className="flex w-80 shrink-0 flex-col overflow-y-auto border-l border-border bg-panel p-5 max-lg:hidden">
      <div className="flex justify-end">
        <IconButton label="Close guided setup" onClick={onClose}>
          <X />
        </IconButton>
      </div>
      <div className="mb-6 flex flex-col items-center text-center">
        <span className="flex size-8 items-center justify-center rounded-full border border-border text-ink-secondary [&_svg]:size-4">
          <Check aria-hidden />
        </span>
        <h2 className="mt-3 text-title font-medium text-ink">Guided setup</h2>
        <p className="mt-1 text-small text-ink-secondary">
          {done.size} of {items.length} done. Finish these and Warg is checking every agent action.
        </p>
      </div>
      <ul className="flex flex-col gap-2">
        {ordered.map((i) => {
          const isDone = done.has(i.id);
          return (
            <li key={i.id}>
              <button
                type="button"
                onClick={() => {
                  setDone(new Set(done).add(i.id));
                  router.push(i.href);
                }}
                className={cn("focus-ring flex w-full items-center gap-3 rounded-card border p-4 text-left", isDone ? "border-border bg-section" : "border-border hover:border-border-strong")}
              >
                <span className="min-w-0 flex-1">
                  <span className={cn("flex items-center gap-2 text-body font-medium [&_svg]:size-4", isDone ? "text-ink-secondary" : "text-ink")}>
                    <i.icon aria-hidden strokeWidth={1.5} />
                    {i.title}
                  </span>
                  {!isDone && <span className="mt-1 block text-small text-ink-secondary">{i.desc}</span>}
                </span>
                {isDone ? <Check className="size-4 text-approved" aria-label="Done" /> : <ChevronRight className="size-4 text-ink-secondary" aria-hidden />}
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
