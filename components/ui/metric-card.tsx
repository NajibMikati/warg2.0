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
  stack,
  exact,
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
  /** Put nested sub-cards in a row under the value, for groups of three or more. */
  stack?: boolean;
  /** For a rounded summary total: the exact amount, shown in a tooltip on the value. */
  exact?: string;
}) {
  return (
    <div
      className={cn(
        "flex gap-2 rounded-card border bg-panel",
        nested ? "p-3" : "p-4",
        selected ? "border-border-strong" : "border-border",
        children && !stack && "p-2 pl-4 max-md:flex-col max-md:p-4",
        stack && "flex-col",
        className,
      )}
    >
      <div className={cn("flex min-w-0 flex-1 flex-col", children && !stack && "py-2")}>
        <div className="flex items-center gap-2 text-body font-medium text-ink">
          {dotClassName && <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", dotClassName)} />}
          {icon && <span className="flex text-ink-secondary [&_svg]:size-4">{icon}</span>}
          <span className="truncate max-md:whitespace-normal">{label}</span>
          {help && (
            <Tooltip content={help}>
              <button type="button" aria-label={`About ${label}`} className="focus-ring flex rounded-full text-ink-secondary hover:text-ink">
                <CircleHelp className="size-4" aria-hidden />
              </button>
            </Tooltip>
          )}
        </div>
        <div className="mt-2 text-metric text-ink">
          {exact ? (
            <Tooltip content={exact}>
              <button type="button" aria-label={exact} className="focus-ring cursor-default rounded-tiny text-left">
                <MetricNumber value={value} format={format} />
              </button>
            </Tooltip>
          ) : (
            <MetricNumber value={value} format={format} />
          )}
        </div>
        {detail && <div className="mt-1.5 text-small text-ink-secondary [&_b]:font-medium [&_b]:text-ink">{detail}</div>}
      </div>
      {/* Stacked sub-cards share the row while they fit, and wrap to a second row when the card is too narrow for them. */}
      {children && <div className={cn(stack ? "mt-2 grid grid-cols-[repeat(auto-fit,minmax(7.5rem,13rem))] gap-2" : "flex gap-2 max-md:mt-2 max-md:[&>*]:flex-1")}>{children}</div>}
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
