"use client";

import { DropdownMenu as M } from "radix-ui";
import { Check, ChevronRight } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "@/lib/cn";
import { floatingSurface, menuItem, menuLabel, menuSeparator } from "./menu-styles";
import { usePortalContainer } from "./portal";
import { Kbd } from "./kbd";

export const Menu = M.Root;
export const MenuTrigger = M.Trigger;
export const MenuGroup = M.Group;
export const MenuSub = M.Sub;
export const MenuRadioGroup = M.RadioGroup;

export const MenuContent = forwardRef<HTMLDivElement, React.ComponentProps<typeof M.Content> & { width?: number }>(
  function MenuContent({ className, sideOffset = 4, width, style, ...props }, ref) {
    const container = usePortalContainer();
    return (
      <M.Portal container={container}>
        <M.Content
          ref={ref}
          sideOffset={sideOffset}
          collisionPadding={8}
          className={cn(floatingSurface, "min-w-48", className)}
          style={{ width, ...style }}
          {...props}
        />
      </M.Portal>
    );
  },
);

export const MenuItem = forwardRef<
  HTMLDivElement,
  React.ComponentProps<typeof M.Item> & { icon?: React.ReactNode; shortcut?: string; tone?: "default" | "danger" }
>(function MenuItem({ className, icon, shortcut, tone, children, ...props }, ref) {
  return (
    <M.Item
      ref={ref}
      className={cn(menuItem, tone === "danger" && "text-rejected [&>svg:first-child]:text-rejected", className)}
      {...props}
    >
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {shortcut && <Kbd>{shortcut}</Kbd>}
    </M.Item>
  );
});

export const MenuCheckboxItem = forwardRef<
  HTMLDivElement,
  React.ComponentProps<typeof M.CheckboxItem> & { icon?: React.ReactNode }
>(function MenuCheckboxItem({ className, icon, children, ...props }, ref) {
  return (
    <M.CheckboxItem ref={ref} className={cn(menuItem, className)} onSelect={(e) => e.preventDefault()} {...props}>
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <M.ItemIndicator>
        <Check className="text-ink" aria-hidden />
      </M.ItemIndicator>
    </M.CheckboxItem>
  );
});

export const MenuRadioItem = forwardRef<
  HTMLDivElement,
  React.ComponentProps<typeof M.RadioItem> & { icon?: React.ReactNode }
>(function MenuRadioItem({ className, icon, children, ...props }, ref) {
  return (
    <M.RadioItem ref={ref} className={cn(menuItem, className)} {...props}>
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <M.ItemIndicator>
        <Check className="text-ink" aria-hidden />
      </M.ItemIndicator>
    </M.RadioItem>
  );
});

export const MenuSubTrigger = forwardRef<
  HTMLDivElement,
  React.ComponentProps<typeof M.SubTrigger> & { icon?: React.ReactNode }
>(function MenuSubTrigger({ className, icon, children, ...props }, ref) {
  return (
    <M.SubTrigger ref={ref} className={cn(menuItem, className)} {...props}>
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <ChevronRight className="text-ink-tertiary" aria-hidden />
    </M.SubTrigger>
  );
});

export const MenuSubContent = forwardRef<HTMLDivElement, React.ComponentProps<typeof M.SubContent> & { width?: number }>(
  function MenuSubContent({ className, width, style, sideOffset = 6, alignOffset = -5, ...props }, ref) {
    const container = usePortalContainer();
    return (
      <M.Portal container={container}>
        <M.SubContent
          ref={ref}
          sideOffset={sideOffset}
          alignOffset={alignOffset}
          collisionPadding={8}
          className={cn(floatingSurface, "min-w-56", className)}
          style={{ width, ...style }}
          {...props}
        />
      </M.Portal>
    );
  },
);

export function MenuLabel({ className, ...props }: React.ComponentProps<typeof M.Label>) {
  return <M.Label className={cn(menuLabel, className)} {...props} />;
}

export function MenuSeparator({ className, ...props }: React.ComponentProps<typeof M.Separator>) {
  return <M.Separator className={cn(menuSeparator, className)} {...props} />;
}

/** Search field at the top of a submenu, as in Unify 159. Keeps typing inside the field. */
export function MenuSearch({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  label: string;
}) {
  return (
    <div className="-mx-1 -mt-1 mb-1 border-b border-border">
      <input
        aria-label={label}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Escape" && e.key !== "ArrowDown" && e.key !== "ArrowUp") e.stopPropagation();
        }}
        className="h-10 w-full bg-transparent px-3 text-body text-ink outline-none placeholder:text-ink-tertiary"
      />
    </div>
  );
}
