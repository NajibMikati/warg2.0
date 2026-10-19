"use client";

import { Checkbox as C, RadioGroup as R, Slider as Sl, Switch as Sw } from "radix-ui";
import { Check, Minus } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "@/lib/cn";

/** On or off that applies immediately (Active agent). Black track when on, as in Unify 201. */
export const Toggle = forwardRef<HTMLButtonElement, React.ComponentProps<typeof Sw.Root>>(function Toggle(
  { className, ...props },
  ref,
) {
  return (
    <Sw.Root
      ref={ref}
      className={cn(
        "focus-ring group relative inline-flex h-6 w-10 shrink-0 items-center rounded-full border border-transparent p-0.5",
        "bg-border-strong transition-colors duration-100 data-[state=checked]:bg-primary disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <Sw.Thumb
        className={cn(
          "block size-5 rounded-full bg-panel transition-transform duration-140 ease-out",
          "data-[state=checked]:translate-x-4",
        )}
      />
    </Sw.Root>
  );
});

/** 16px, 4px radius, ink fill when checked (Unify 262). */
export const Checkbox = forwardRef<HTMLButtonElement, React.ComponentProps<typeof C.Root>>(function Checkbox(
  { className, ...props },
  ref,
) {
  return (
    <C.Root
      ref={ref}
      className={cn(
        "focus-ring peer inline-flex size-4 shrink-0 items-center justify-center rounded-tiny border border-border-control bg-panel",
        "hover:border-ink-secondary data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-ink",
        "data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-primary-ink",
        "disabled:cursor-default disabled:border-border disabled:bg-sunken disabled:hover:border-border",
        className,
      )}
      {...props}
    >
      <C.Indicator className="flex">
        {props.checked === "indeterminate" ? <Minus className="size-3" strokeWidth={2.5} /> : <Check className="size-3" strokeWidth={2.5} />}
      </C.Indicator>
    </C.Root>
  );
});

export const RadioGroup = R.Root;

export const Radio = forwardRef<HTMLButtonElement, React.ComponentProps<typeof R.Item>>(function Radio({ className, ...props }, ref) {
  return (
    <R.Item
      ref={ref}
      className={cn(
        "focus-ring inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-border-control bg-panel",
        "hover:border-ink-tertiary data-[state=checked]:border-primary",
        className,
      )}
      {...props}
    >
      <R.Indicator className="block size-2 rounded-full bg-primary" />
    </R.Item>
  );
});

/** Selectable card: two-column source picker (Unify 186) and numbered safer options (Unify 29). */
export const ChoiceCard = forwardRef<
  HTMLButtonElement,
  React.ComponentProps<typeof R.Item> & {
    title: React.ReactNode;
    description?: React.ReactNode;
    icon?: React.ReactNode;
    keyHint?: string;
    indicator?: "radio" | "key";
  }
>(function ChoiceCard({ title, description, icon, keyHint, indicator = "radio", className, ...props }, ref) {
  return (
    <R.Item
      ref={ref}
      className={cn(
        "focus-ring group flex w-full items-start gap-3 rounded-card border border-border bg-panel p-4 text-left",
        "hover:border-border-strong data-[state=checked]:border-ink-secondary",
        className,
      )}
      {...props}
    >
      {icon && <span className="flex min-h-7 shrink-0 items-center justify-center text-ink [&>svg]:size-5">{icon}</span>}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-body font-medium text-ink">{title}</span>
        {description && <span className="text-small text-ink-secondary">{description}</span>}
      </span>
      {indicator === "radio" ? (
        <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border border-border-control group-data-[state=checked]:border-primary">
          <span className="hidden size-2 rounded-full bg-primary group-data-[state=checked]:block" />
        </span>
      ) : (
        <span className="mt-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-control border border-border px-1 text-micro font-medium text-ink-secondary group-data-[state=checked]:border-primary group-data-[state=checked]:bg-primary group-data-[state=checked]:text-primary-ink">
          {keyHint}
        </span>
      )}
    </R.Item>
  );
});

export const Slider = forwardRef<HTMLSpanElement, React.ComponentProps<typeof Sl.Root> & { label: string }>(function Slider(
  { className, label, ...props },
  ref,
) {
  return (
    <Sl.Root ref={ref} className={cn("relative flex h-5 w-full touch-none select-none items-center", className)} {...props}>
      <Sl.Track className="relative h-0.5 grow rounded-full bg-border-strong">
        <Sl.Range className="absolute h-full rounded-full bg-ink" />
      </Sl.Track>
      <Sl.Thumb aria-label={label} className="focus-ring block size-3.5 rounded-full bg-ink" />
    </Sl.Root>
  );
});
