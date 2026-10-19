"use client";

import NumberFlow, { type Format } from "@number-flow/react";
import { CircleHelp } from "lucide-react";
import { useMounted } from "@/lib/use-mounted";
import { cn } from "@/lib/cn";
import { Tooltip } from "./tooltip";

export type MetricValue = number | null;

/** Value that animates only after mount, so it never moves on first paint. */
export function MetricNumber({ value, format, className }: { value: MetricValue; format?: Format; className?: string }) {
  const mounted = useMounted();
  if (value == null) return <span className={cn("text-ink-secondary", className)}>None</span>;
  return <NumberFlow value={value} format={format} locales="en-US" animated={mounted} className={cn("tabular", className)} />;
}

/** Metric card from Unify 201: label with icon and help, a 22/28 value, and a line with the first number at 500. */
export function MetricCard({
  label,
  icon,
  help,
  value,
  format,
  detail,
  selected,
  children,
  className,
  nested,
  dotClassName,
}: {
  label: string;
  icon?: React.ReactNode;
  help?: string;
  value: MetricValue;
  format?: Format;
  detail?: React.ReactNode;
  selected?: boolean;
  /** Nested sub-cards rendered to the right, as Unify groups related metrics. */
  children?: React.ReactNode;
  className?: string;
  nested?: boolean;
  dotClassName?: string;
}) {
  return (
    <div
      className={cn(
        "flex gap-2 rounded-card border bg-panel",
        nested ? "p-3" : "p-4",
        selected ? "border-border-strong" : "border-border",
        children && "p-2 pl-4",
        className,
      )}
    >
      <div className={cn("flex min-w-0 flex-1 flex-col", children && "py-2")}>
        <div className="flex items-center gap-2 text-body font-medium text-ink">
          {dotClassName && <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", dotClassName)} />}
          {icon && <span className="flex text-ink-secondary [&_svg]:size-4">{icon}</span>}
          <span className="truncate">{label}</span>
          {help && (
            <Tooltip content={help}>
              <button type="button" aria-label={`About ${label}`} className="focus-ring flex rounded-full text-ink-secondary hover:text-ink">
                <CircleHelp className="size-4" aria-hidden />
              </button>
            </Tooltip>
          )}
        </div>
        <div className="mt-2 text-metric text-ink">
          <MetricNumber value={value} format={format} />
        </div>
        {detail && <div className="mt-1.5 text-small text-ink-secondary [&_b]:font-medium [&_b]:text-ink">{detail}</div>}
      </div>
      {children && <div className="flex gap-2">{children}</div>}
    </div>
  );
}

/** Value over label, as in Unify's sequence rows (214) and step stats (203). */
export function InlineMetric({ value, label, className }: { value: React.ReactNode; label: string; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      <span className="tabular truncate text-body text-ink">{value}</span>
      <span className="truncate text-small text-ink-secondary">{label}</span>
    </div>
  );
}
