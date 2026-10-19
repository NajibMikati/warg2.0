"use client";

import { Select as S } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "@/lib/cn";
import { floatingSurface, menuItem } from "./menu-styles";
import { usePortalContainer } from "./portal";

export type SelectOption = { value: string; label: string; icon?: React.ReactNode; disabled?: boolean };

export type SelectProps = {
  value?: string;
  defaultValue?: string;
  onValueChange?: (v: string) => void;
  options: SelectOption[];
  placeholder?: string;
  /** Accessible name when no visible label points at the trigger. */
  "aria-label"?: string;
  id?: string;
  size?: "sm" | "md" | "lg";
  shape?: "rect" | "pill";
  /** Leading icon inside the trigger. */
  icon?: React.ReactNode;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  contentWidth?: number;
  "aria-describedby"?: string;
};

const triggerSizes = { sm: "h-8 px-2.5", md: "h-9 px-3", lg: "h-12 px-4" };

export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(
  { options, placeholder, size = "md", shape = "rect", icon, invalid, className, contentWidth, ...props },
  ref,
) {
  const container = usePortalContainer();
  return (
    <S.Root value={props.value} defaultValue={props.defaultValue} onValueChange={props.onValueChange} disabled={props.disabled}>
      <S.Trigger
        ref={ref}
        id={props.id}
        aria-label={props["aria-label"]}
        aria-describedby={props["aria-describedby"]}
        aria-invalid={invalid || undefined}
        className={cn(
          "focus-ring group inline-flex w-full min-w-0 items-center gap-2 border border-border-strong bg-panel text-left text-body text-ink",
          "hover:border-ink-tertiary disabled:bg-sunken disabled:text-ink-tertiary disabled:hover:border-border-strong",
          "data-[placeholder]:text-ink-secondary aria-invalid:border-rejected-solid",
          "[&_svg]:size-4 [&_svg]:shrink-0",
          shape === "pill" ? "rounded-full" : "rounded-control",
          triggerSizes[size],
          className,
        )}
      >
        {icon && <span className="flex text-ink-secondary">{icon}</span>}
        <span className="min-w-0 flex-1 truncate">
          <S.Value placeholder={placeholder} />
        </span>
        <S.Icon asChild>
          <ChevronDown className="text-ink-secondary" aria-hidden />
        </S.Icon>
      </S.Trigger>
      <S.Portal container={container}>
        <S.Content
          position="popper"
          sideOffset={4}
          collisionPadding={8}
          className={cn(floatingSurface, "max-h-[min(360px,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)]")}
          style={{ width: contentWidth }}
        >
          <S.Viewport>
            {options.map((o) => (
              <S.Item key={o.value} value={o.value} disabled={o.disabled} className={menuItem}>
                {o.icon}
                <S.ItemText>{o.label}</S.ItemText>
                <S.ItemIndicator className="ml-auto flex">
                  <Check className="text-ink" aria-hidden />
                </S.ItemIndicator>
              </S.Item>
            ))}
          </S.Viewport>
        </S.Content>
      </S.Portal>
    </S.Root>
  );
});
