import { cn } from "@/lib/cn";

/** Label and value rows, like Unify's From, To, Subject lines and settings rows. */
export function FieldRows({ children, className, bordered }: { children: React.ReactNode; className?: string; bordered?: boolean }) {
  return <dl className={cn("divide-y divide-border", bordered && "overflow-hidden rounded-card border border-border", className)}>{children}</dl>;
}

export function FieldRow({
  label,
  children,
  icon,
  labelWidth = "w-36",
  className,
  highlight,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
  icon?: React.ReactNode;
  labelWidth?: string;
  className?: string;
  highlight?: boolean;
}) {
  return (
    <div className={cn("flex min-h-11 items-center gap-4 px-4 py-2.5 text-body", highlight && "bg-rejected-tint", className)}>
      <dt className={cn("flex shrink-0 items-center gap-2.5 text-ink-secondary", labelWidth)}>
        {icon && <span className="flex [&_svg]:size-4">{icon}</span>}
        {label}
      </dt>
      <dd className="min-w-0 flex-1 text-ink">{children}</dd>
    </div>
  );
}

/** Two sides of a reconciliation as aligned columns. Mismatched rows are tinted. */
export function FieldCompare({
  leftTitle,
  rightTitle,
  rows,
  compact,
}: {
  leftTitle: string;
  rightTitle: string;
  /** A narrow label column, for small surfaces. */
  compact?: boolean;
  rows: { label: string; left: React.ReactNode; right: React.ReactNode; mismatch?: boolean }[];
}) {
  return (
    <div className="overflow-hidden rounded-card border border-border">
      <div className={cn("grid h-8 items-center border-b border-border px-4 text-label text-ink-secondary", compact ? "grid-cols-[5rem_1fr_1fr] gap-3" : "grid-cols-[9rem_1fr_1fr] gap-4")}>
        <span>Field</span>
        <span>{leftTitle}</span>
        <span>{rightTitle}</span>
      </div>
      {rows.map((r) => (
        <div
          key={r.label}
          className={cn(
            "grid min-h-11 items-center border-b border-border px-4 text-body last:border-b-0",
            compact ? "grid-cols-[5rem_1fr_1fr] gap-3" : "grid-cols-[9rem_1fr_1fr] gap-4",
            r.mismatch && "bg-rejected-tint",
          )}
        >
          <span className="text-ink-secondary">{r.label}</span>
          <span className="tabular min-w-0 truncate text-ink">{r.left}</span>
          <span className={cn("tabular min-w-0 truncate", r.mismatch ? "text-rejected" : "text-ink")}>{r.right}</span>
        </div>
      ))}
    </div>
  );
}

/** 1px vertical divider used in place of middle dots. */
export function VDivider({ className }: { className?: string }) {
  return <span aria-hidden className={cn("inline-block h-3.5 w-px shrink-0 bg-border-strong", className)} />;
}
