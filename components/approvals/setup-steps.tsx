import { Bot, Check, ChevronDown, MessageSquare, Scale, Users } from "lucide-react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { SetupStep } from "@/lib/store";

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

/** The guide's progress: the ring and the count over its title. */
export function SetupHeading({ done, children }: { done: number; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col items-center text-center">
      <span className="relative flex items-center justify-center">
        <ProgressRing value={done / setupItems.length} size={44} />
        <span className="tabular absolute text-label font-semibold text-ink">
          {done}/{setupItems.length}
        </span>
      </span>
      <h2 className="mt-3 text-title font-semibold text-ink">{done === setupItems.length ? "You're set up" : "Guided setup"}</h2>
      <p className="mt-1 text-small text-ink-secondary">
        {done === setupItems.length ? "Every agent action now checks with Warg first." : "Four steps until Warg is checking every agent action. Each one ticks itself off when you do it."}
      </p>
      {children}
    </div>
  );
}

/** The steps left first, then the ones done. Each ticks itself off when it is done. */
export function SetupSteps({ done, open, onToggle, onStart }: { done: SetupStep[]; open: SetupStep | null; onToggle?: (s: SetupStep | null) => void; onStart?: (href: string) => void }) {
  const ordered = [...setupItems.filter((i) => !done.includes(i.id)), ...setupItems.filter((i) => done.includes(i.id))];
  return (
    <ul className="flex flex-col gap-2">
      {ordered.map((i) => {
        const isDone = done.includes(i.id);
        const expanded = open === i.id && !isDone;
        return (
          <li key={i.id} className={cn("rounded-card border", isDone ? "border-border bg-section" : expanded ? "border-border-strong" : "border-border")}>
            <button
              type="button"
              aria-expanded={isDone ? undefined : expanded}
              onClick={() => !isDone && onToggle?.(expanded ? null : i.id)}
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
                <Button size="sm" variant="primary" className="mt-3" data-pointer-target={`setup-${i.id}`} onClick={() => onStart?.(i.href)}>
                  {i.cta}
                </Button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
