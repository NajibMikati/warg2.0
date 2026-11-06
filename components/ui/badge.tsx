import { cva, type VariantProps } from "class-variance-authority";
import { CheckCircle2, CircleDashed, CircleSlash, Clock3, PencilLine, Undo2 } from "lucide-react";
import { cn } from "@/lib/cn";

export type Tone = "approved" | "changed" | "waiting" | "rejected" | "reversed" | "neutral" | "accent";

const badgeVariants = cva(
  "inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-control px-2 text-small [&_svg]:size-3.5 [&_svg]:shrink-0",
  {
    variants: {
      tone: {
        approved: "bg-approved-tint text-approved",
        changed: "bg-changed-tint text-changed",
        waiting: "bg-waiting-tint text-waiting",
        rejected: "bg-rejected-tint text-rejected",
        reversed: "bg-reversed-tint text-reversed",
        neutral: "bg-neutral-tint text-neutral",
        accent: "bg-accent-soft text-accent",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

/** Quiet tinted status chip. Always carries text, so color is never the only signal. */
export function Badge({
  tone,
  icon,
  dot,
  className,
  children,
}: VariantProps<typeof badgeVariants> & { icon?: React.ReactNode; dot?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn(badgeVariants({ tone }), className)}>
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {icon}
      {children}
    </span>
  );
}

/** Count chip, as in "Queue 9". 600 weight is the one exception BRIEF allows. */
export function CountChip({ tone = "neutral", children, className }: { tone?: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "tabular inline-flex h-5 min-w-5 items-center justify-center rounded-control px-1.5 text-label font-semibold",
        tone === "neutral" && "bg-neutral-tint text-neutral",
        tone === "waiting" && "bg-waiting-tint text-waiting",
        tone === "rejected" && "bg-rejected-tint text-rejected",
        tone === "approved" && "bg-approved-tint text-approved",
        className,
      )}
    >
      {children}
    </span>
  );
}

export type DecisionStatus = "waiting" | "approved" | "approved_with_changes" | "rejected" | "blocked" | "reversed";

const statusMap: Record<DecisionStatus, { tone: Tone; label: string; Icon: typeof CheckCircle2 }> = {
  waiting: { tone: "waiting", label: "Waiting", Icon: Clock3 },
  approved: { tone: "approved", label: "Approved", Icon: CheckCircle2 },
  approved_with_changes: { tone: "changed", label: "Approved with changes", Icon: PencilLine },
  rejected: { tone: "rejected", label: "Rejected", Icon: CircleSlash },
  blocked: { tone: "rejected", label: "Blocked", Icon: CircleSlash },
  reversed: { tone: "reversed", label: "Reversed", Icon: Undo2 },
};

export function StatusChip({ status, className }: { status: DecisionStatus; className?: string }) {
  const s = statusMap[status];
  return (
    <Badge tone={s.tone} icon={<s.Icon aria-hidden strokeWidth={1.5} />} className={className}>
      {s.label}
    </Badge>
  );
}

/** A connected system or agent source, in the same chip as every other status. */
export function ConnectedChip({ className }: { className?: string }) {
  return (
    <Badge tone="approved" icon={<CheckCircle2 aria-hidden strokeWidth={1.5} />} className={className}>
      Connected
    </Badge>
  );
}

export function PendingChip({ children = "Pending" }: { children?: React.ReactNode }) {
  return (
    <Badge tone="neutral" icon={<CircleDashed aria-hidden strokeWidth={1.5} />}>
      {children}
    </Badge>
  );
}
