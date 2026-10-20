import { cn } from "@/lib/cn";

/** Centered date between two 1px lines (Unify 136). */
export function DateSeparator({ children }: { children: React.ReactNode }) {
  return (
    <div role="separator" aria-label={typeof children === "string" ? children : undefined} className="flex items-center gap-4 py-2">
      <span className="h-px flex-1 bg-border" />
      <span className="text-body text-ink-secondary">{children}</span>
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

/** One event: actor avatar or icon tile, one sentence, time in tertiary after it. */
export function TimelineItem({
  leading,
  children,
  time,
  extra,
  className,
  rule,
}: {
  leading: React.ReactNode;
  children: React.ReactNode;
  time: string;
  extra?: React.ReactNode;
  className?: string;
  /** A thin color rule on the left for the agent vendor behind the event, such as "bg-vendor-sierra". */
  rule?: string;
}) {
  return (
    <li className={cn("relative flex gap-4", rule && "pl-3", className)}>
      {rule && <span aria-hidden className={cn("absolute inset-y-0.5 left-0 w-0.5 rounded-full", rule)} />}
      <span className="flex size-7 shrink-0 items-center justify-center">{leading}</span>
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="text-body text-ink-secondary [&_a]:text-ink [&_a]:underline [&_a]:decoration-1 [&_a]:underline-offset-3 [&_b]:font-normal [&_b]:text-ink">
          {children} <time className="ml-1 text-label text-ink-secondary">{time}</time>
        </p>
        {extra}
      </div>
    </li>
  );
}

/** 28px square tile with an icon, used when the actor is the system. */
export function IconTile({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "rejected" | "waiting" | "approved" }) {
  return (
    <span
      className={cn(
        "flex size-7 items-center justify-center rounded-control border [&_svg]:size-4",
        tone === "neutral" && "border-border bg-sunken text-ink-secondary",
        tone === "rejected" && "border-rejected-border bg-rejected-tint text-rejected",
        tone === "waiting" && "border-waiting-border bg-waiting-tint text-waiting",
        tone === "approved" && "border-approved-border bg-approved-tint text-approved",
      )}
    >
      {children}
    </span>
  );
}

/** Marks the exact sentence an audit check refers to. */
export function Highlight({ children }: { children: React.ReactNode }) {
  return <mark className="rounded-tiny bg-rejected-tint px-0.5 text-ink [box-decoration-break:clone]">{children}</mark>;
}
