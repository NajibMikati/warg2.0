"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { forwardRef, useId } from "react";
import { cn } from "@/lib/cn";

export const fieldBase = [
  "w-full min-w-0 rounded-control border bg-panel text-body text-ink placeholder:text-ink-tertiary",
  "transition-[border-color] duration-100",
  "hover:border-ink-tertiary focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent/30",
  "disabled:cursor-default disabled:bg-sunken disabled:text-ink-tertiary disabled:hover:border-border",
  "read-only:bg-sunken read-only:hover:border-border-strong",
  "aria-invalid:border-rejected-solid aria-invalid:hover:border-rejected-solid",
];

const inputVariants = cva(fieldBase, {
  variants: {
    size: {
      sm: "h-8 px-2.5",
      md: "h-9 px-3",
      lg: "h-12 px-4",
    },
  },
  defaultVariants: { size: "md" },
});

export type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> &
  VariantProps<typeof inputVariants> & {
    /** Leading 16px icon, such as a magnifier. */
    icon?: React.ReactNode;
    /** Content inside the field on the right, such as an Edit link or an eye toggle. */
    end?: React.ReactNode;
    invalid?: boolean;
  };

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, size, icon, end, invalid, ...props },
  ref,
) {
  const input = (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        inputVariants({ size }),
        "border-border-strong",
        icon && (size === "lg" ? "pl-11" : "pl-9"),
        end && "pr-11",
        !icon && !end && className,
      )}
      {...props}
    />
  );
  if (!icon && !end) return input;
  return (
    <div className={cn("relative flex w-full items-center", className)}>
      {icon && (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute flex text-ink-tertiary [&_svg]:size-4",
            size === "lg" ? "left-4" : "left-3",
          )}
        >
          {icon}
        </span>
      )}
      {input}
      {end && <span className="absolute right-2 flex items-center">{end}</span>}
    </div>
  );
});

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }
>(function Textarea({ className, invalid, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(fieldBase, "border-border-strong min-h-24 resize-y px-3 py-2", className)}
      {...props}
    />
  );
});

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn("text-small font-medium text-ink", className)} {...props} />;
}

/** A labelled field with optional help and error text, wired with ids for assistive tech. */
export function Field({
  label,
  help,
  error,
  children,
  className,
  hideLabel,
}: {
  label: string;
  help?: React.ReactNode;
  error?: React.ReactNode;
  className?: string;
  hideLabel?: boolean;
  children: (ids: { id: string; describedBy?: string; invalid: boolean }) => React.ReactNode;
}) {
  const id = useId();
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const describedBy = [error ? errorId : null, help ? helpId : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <Label htmlFor={id} className={hideLabel ? "sr-only" : undefined}>
        {label}
      </Label>
      {children({ id, describedBy, invalid: Boolean(error) })}
      {error ? (
        <p id={errorId} className="text-label text-rejected">
          {error}
        </p>
      ) : help ? (
        <p id={helpId} className="text-label text-ink-secondary">
          {help}
        </p>
      ) : null}
    </div>
  );
}
