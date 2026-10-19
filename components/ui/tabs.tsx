"use client";

import { Tabs as T, ToggleGroup } from "radix-ui";
import { forwardRef } from "react";
import { cn } from "@/lib/cn";
import { CountChip } from "./badge";

export const Tabs = T.Root;
export const TabsContent = T.Content;

/** Underline tabs, 44px, 2px ink marker on the active tab (Unify 107, 134). Switching never animates. */
export const TabsList = forwardRef<HTMLDivElement, React.ComponentProps<typeof T.List> & { bordered?: boolean; height?: "md" | "sm" }>(
  function TabsList({ className, bordered = true, height = "md", ...props }, ref) {
    return (
      <T.List
        ref={ref}
        className={cn(
          "flex shrink-0 items-stretch gap-6",
          height === "md" ? "h-11" : "h-10",
          bordered && "border-b border-border",
          className,
        )}
        {...props}
      />
    );
  },
);

export const TabsTrigger = forwardRef<HTMLButtonElement, React.ComponentProps<typeof T.Trigger> & { count?: number }>(
  function TabsTrigger({ className, children, count, ...props }, ref) {
    return (
      <T.Trigger
        ref={ref}
        className={cn(
          "focus-ring-inset relative -mb-px inline-flex items-center gap-2 border-b-2 border-transparent px-0.5 text-body text-ink-secondary",
          "hover:text-ink data-[state=active]:border-ink data-[state=active]:text-ink",
          className,
        )}
        {...props}
      >
        {children}
        {count != null && <CountChip>{count}</CountChip>}
      </T.Trigger>
    );
  },
);

/** Two to five views of the same data, as one radio group. */
export function SegmentedControl<T extends string>({
  value,
  onValueChange,
  options,
  label,
  className,
}: {
  value: T;
  onValueChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
  className?: string;
}) {
  return (
    <ToggleGroup.Root
      type="single"
      value={value}
      onValueChange={(v) => v && onValueChange(v as T)}
      aria-label={label}
      className={cn("inline-flex h-8 w-fit items-center gap-0.5 rounded-control bg-sunken p-0.5", className)}
    >
      {options.map((o) => (
        <ToggleGroup.Item
          key={o.value}
          value={o.value}
          className={cn(
            "focus-ring h-7 rounded-tiny border border-transparent px-3 text-small text-ink-secondary hover:text-ink",
            "data-[state=on]:bg-panel data-[state=on]:text-ink data-[state=on]:border-border",
          )}
        >
          {o.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
