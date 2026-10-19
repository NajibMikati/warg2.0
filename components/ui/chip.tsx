"use client";

import { ChevronDown, X } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "@/lib/cn";

const pillBase =
  "pressable focus-ring inline-flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3 text-body [&_svg]:size-4 [&_svg]:shrink-0";

/** Filter toggle pill (Starred, Active, Close to timing out). Pills filter, rectangles act. */
export const FilterPill = forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & { pressed?: boolean; icon?: React.ReactNode; dropdown?: boolean; count?: number }
>(function FilterPill({ pressed, icon, dropdown, count, className, children, ...props }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      aria-pressed={dropdown ? undefined : Boolean(pressed)}
      className={cn(
        pillBase,
        pressed ? "border-border-strong bg-selected text-ink" : "border-border-strong bg-panel text-ink hover:bg-sunken",
        className,
      )}
      {...props}
    >
      {icon && <span className="flex text-ink-secondary">{icon}</span>}
      {children}
      {count != null && count > 0 && <span className="tabular text-ink-secondary">{count}</span>}
      {dropdown && <ChevronDown className="-mr-1 text-ink-secondary" aria-hidden />}
    </button>
  );
});

/** Active filter shown after the Filter button, removable. */
export function RemovableChip({
  label,
  onRemove,
  className,
}: {
  label: React.ReactNode;
  onRemove: () => void;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex h-8 items-center gap-1 rounded-full border border-border-strong bg-selected pl-3 pr-1 text-body text-ink", className)}>
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove filter ${typeof label === "string" ? label : ""}`.trim()}
        className="focus-ring flex size-6 items-center justify-center rounded-full text-ink-secondary hover:bg-border hover:text-ink [&_svg]:size-3.5"
      >
        <X aria-hidden />
      </button>
    </span>
  );
}

/** Toggleable property chip in the Display menu. Active is soft selected, not black. */
export function PropertyChip({
  active,
  onToggle,
  children,
}: {
  active: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onToggle}
      className={cn(
        "pressable focus-ring inline-flex h-8 items-center rounded-control border px-3 text-body",
        active ? "border-border-strong bg-selected text-ink" : "border-border bg-panel text-ink-secondary hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

/** Token inside a multi-value field, such as an email in the invite dialog. */
export function TokenChip({ children, onRemove, invalid }: { children: React.ReactNode; onRemove: () => void; invalid?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center gap-1 rounded-control border pl-2 pr-0.5 text-small",
        invalid ? "border-rejected-border bg-rejected-tint text-rejected" : "border-border bg-sunken text-ink",
      )}
    >
      {children}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${typeof children === "string" ? children : "item"}`}
        className="focus-ring flex size-6 items-center justify-center rounded-control text-ink-secondary hover:text-ink [&_svg]:size-3.5"
      >
        <X aria-hidden />
      </button>
    </span>
  );
}
