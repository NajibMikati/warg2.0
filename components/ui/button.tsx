"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { forwardRef } from "react";
import { cn } from "@/lib/cn";
import { Kbd, type KbdTone } from "./kbd";
import { Spinner } from "./spinner";

export const buttonVariants = cva(
  [
    "pressable focus-ring relative inline-flex shrink-0 select-none items-center justify-center gap-2",
    "whitespace-nowrap font-sans text-body font-normal",
    "disabled:pointer-events-none aria-disabled:pointer-events-none",
    "[&_svg]:size-4 [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        primary:
          "bg-primary bg-[image:var(--primary-gradient)] bg-origin-border text-primary-ink hover:bg-[image:var(--primary-gradient-hover)] disabled:bg-sunken disabled:bg-none disabled:text-ink-tertiary",
        outline:
          "border border-border-strong bg-panel text-ink hover:bg-sunken disabled:border-border disabled:text-ink-tertiary",
        soft: "bg-soft text-ink hover:bg-selected disabled:text-ink-tertiary",
        ghost: "text-ink-secondary hover:bg-selected hover:text-ink disabled:text-ink-tertiary",
        danger:
          "bg-rejected-solid text-on-solid hover:bg-rejected-hover disabled:bg-sunken disabled:text-ink-tertiary",
      },
      size: {
        sm: "h-7 px-2.5 text-small",
        md: "h-8 px-3",
        field: "h-9 px-3.5",
        top: "h-9 px-4",
        footer: "h-10 px-4",
        lg: "h-12 px-5",
      },
      shape: {
        rect: "rounded-control",
        pill: "rounded-full",
      },
      block: { true: "w-full", false: "" },
    },
    defaultVariants: { variant: "outline", size: "md", shape: "rect", block: false },
  },
);

const kbdTone: Record<string, KbdTone> = {
  primary: "on-primary",
  outline: "on-outline",
  soft: "default",
  ghost: "on-outline",
  danger: "on-primary",
};

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
    loading?: boolean;
    icon?: React.ReactNode;
    /** Key cap shown inside the button, right of the label. */
    shortcut?: React.ReactNode;
  };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, shape, block, asChild, loading, icon, shortcut, children, onClick, ...props },
  ref,
) {
  const classes = cn(buttonVariants({ variant, size, shape, block }), className);

  if (asChild) {
    return (
      <Slot.Root ref={ref} className={classes} {...props}>
        {children}
      </Slot.Root>
    );
  }

  return (
    <button
      ref={ref}
      type="button"
      className={classes}
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      onClick={loading ? undefined : onClick}
      {...props}
    >
      {loading ? <Spinner label="Working" /> : icon}
      {children}
      {shortcut != null && (
        <span className="-mr-1 flex items-center gap-1 max-md:hidden">
          {Array.isArray(shortcut) ? (
            shortcut.map((k, i) => (
              <Kbd key={i} tone={kbdTone[variant ?? "outline"]}>
                {k}
              </Kbd>
            ))
          ) : (
            <Kbd tone={kbdTone[variant ?? "outline"]}>{shortcut}</Kbd>
          )}
        </span>
      )}
    </button>
  );
});

export type IconButtonProps = Omit<ButtonProps, "icon" | "shortcut" | "children" | "size"> & {
  /** Specific accessible name, such as "Skip Refund $2,000.00 to Dana Whitfield". */
  label: string;
  children: React.ReactNode;
  size?: "sm" | "md" | "lg";
};

const iconSizes = { sm: "size-7 px-0", md: "size-8 px-0", lg: "size-9 px-0" } as const;

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, size = "md", variant = "ghost", className, children, ...props },
  ref,
) {
  return (
    <Button
      ref={ref}
      aria-label={label}
      variant={variant}
      className={cn(iconSizes[size], className)}
      {...props}
    >
      {children}
    </Button>
  );
});

/** Underlined inline text action, like Unify's "Discard draft" and "Edit". */
export const TextButton = forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "ink" | "secondary" }>(
  function TextButton({ className, tone = "ink", ...props }, ref) {
    return (
      <button
        ref={ref}
        type="button"
        className={cn(
          "focus-ring rounded-control underline decoration-1 underline-offset-3 hover:decoration-accent disabled:text-ink-tertiary disabled:no-underline",
          tone === "ink" ? "text-ink" : "text-ink-secondary hover:text-ink",
          className,
        )}
        {...props}
      />
    );
  },
);
