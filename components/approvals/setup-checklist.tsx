"use client";

import { Bot, Check, ChevronDown, MessageSquare, PlayCircle, Scale, Users, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, IconButton } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useAppState, type SetupStep } from "@/lib/store";

export const setupItems: { id: SetupStep; title: string; desc: string; why: string; cta: string; icon: typeof Bot; href: string }[] = [
  {
    id: "agent",
    title: "Connect your first agent",
    desc: "Route a support, sales, or IT agent through Warg.",
    why: "Every action the agent wants to take checks with Warg first. Nothing changes for your customers.",
    cta: "Connect agent",
    icon: Bot,
    href: "/agents?connect=1",
  },
  {
    id: "policy",
    title: "Publish a policy",
    desc: "Decide what runs on its own and what waits for a person.",
    why: "Start from Refunds over limit. Change the amount, then publish. Warg rechecks waiting actions right away.",
    cta: "Open a policy",
    icon: Scale,
    href: "/policies/pol_refunds",
  },
  {
    id: "team",
    title: "Invite your approvers",
    desc: "Add the people who clear the queue with you.",
    why: "Approvers decide actions. Auditors read and export the record. Admins manage agents and policies.",
    cta: "Invite team",
    icon: Users,
    href: "/settings/team",
  },
  {
    id: "slack",
    title: "Connect Slack",
    desc: "Get approvals where your team already works.",
    why: "Approvers get a message when something waits for them and can open it in one click.",
    cta: "Connect Slack",
    icon: MessageSquare,
    href: "/settings/notifications",
  },
];

/** A progress ring for the checklist, drawn with stroke dash, no gradient. */
export function ProgressRing({ value, size = 32 }: { value: number; size?: number }) {
  const r = (size - 4) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={2.5} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--approved-solid)" strokeWidth={2.5} strokeLinecap="round" strokeDasharray={`${c * value} ${c}`} />
    </svg>
  );
}

/** Unify 16, made into a real guide: each step finishes when you actually do it, in any tab. */
export function SetupChecklist({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { setupDone, setTourOpen } = useAppState();
  const next = setupItems.find((i) => !setupDone.includes(i.id));
  const [open, setOpen] = useState<SetupStep | null>(next?.id ?? null);
  const ordered = [...setupItems.filter((i) => !setupDone.includes(i.id)), ...setupItems.filter((i) => setupDone.includes(i.id))];
  const done = setupDone.length;

  return (
    <aside aria-label="Guided setup" className="flex w-80 shrink-0 flex-col overflow-y-auto border-l border-border bg-panel p-5 max-lg:hidden">
      <div className="flex justify-end">
        <IconButton label="Close guided setup" onClick={onClose}>
          <X />
        </IconButton>
      </div>
      <div className="mb-6 flex flex-col items-center text-center">
        <span className="relative flex items-center justify-center">
          <ProgressRing value={done / setupItems.length} size={44} />
          <span className="tabular absolute text-label font-semibold text-ink">
            {done}/{setupItems.length}
          </span>
        </span>
        <h2 className="mt-3 text-title font-medium text-ink">{done === setupItems.length ? "You're set up" : "Guided setup"}</h2>
        <p className="mt-1 text-small text-ink-secondary">
          {done === setupItems.length ? "Every agent action now checks with Warg first." : "Four steps until Warg is checking every agent action. Each one ticks itself off when you do it."}
        </p>
        <Button variant="soft" size="sm" className="mt-4" icon={<PlayCircle />} onClick={() => setTourOpen(true)}>
          Take the 1-minute tour
        </Button>
      </div>
      <ul className="flex flex-col gap-2">
        {ordered.map((i) => {
          const isDone = setupDone.includes(i.id);
          const expanded = open === i.id && !isDone;
          return (
            <li key={i.id} className={cn("rounded-card border", isDone ? "border-border bg-section" : expanded ? "border-border-strong" : "border-border")}>
              <button
                type="button"
                aria-expanded={isDone ? undefined : expanded}
                onClick={() => !isDone && setOpen(expanded ? null : i.id)}
                className="focus-ring flex w-full items-center gap-3 rounded-card p-4 text-left"
              >
                <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full [&_svg]:size-3.5", isDone ? "bg-approved-solid text-on-solid" : "border border-border-control text-ink-secondary")}>
                  {isDone ? <Check strokeWidth={3} aria-label="Done" /> : <i.icon aria-hidden />}
                </span>
                <span className={cn("min-w-0 flex-1 text-body font-medium", isDone ? "text-ink-secondary line-through decoration-1" : "text-ink")}>{i.title}</span>
                {!isDone && <ChevronDown className={cn("size-4 text-ink-secondary", expanded && "rotate-180")} aria-hidden />}
              </button>
              {expanded && (
                <div className="px-4 pb-4 pl-13">
                  <p className="text-small text-ink-secondary">{i.why}</p>
                  <Button size="sm" variant="primary" className="mt-3" onClick={() => router.push(i.href)}>
                    {i.cta}
                  </Button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
