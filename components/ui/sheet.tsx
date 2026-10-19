"use client";

import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "@/lib/cn";
import { IconButton } from "./button";
import { usePortalContainer } from "./portal";
import { Scrim } from "./dialog";

export const Sheet = D.Root;
export const SheetTrigger = D.Trigger;
export const SheetClose = D.Close;

type SheetContentProps = React.ComponentProps<typeof D.Content> & {
  side?: "right" | "left";
  /** 480 for side sheets, 540 for the record drawer. */
  width?: number;
};

/** Side sheet (BRIEF 8) and record drawer (BRIEF 7.4): full height, inside the panel, over a scrim. */
export const SheetContent = forwardRef<HTMLDivElement, SheetContentProps>(function SheetContent(
  { side = "right", width = 480, className, style, children, ...props },
  ref,
) {
  const container = usePortalContainer();
  const inPanel = Boolean(container);
  return (
    <D.Portal container={container}>
      <Scrim inPanel={inPanel} />
      <D.Content
        ref={ref}
        className={cn(
          "pointer-events-auto z-50 flex max-w-full flex-col bg-panel text-ink",
          inPanel ? "absolute inset-y-0" : "fixed inset-y-0",
          side === "right"
            ? "right-0 motion-sheet-right border-l border-border"
            : "left-0 motion-sheet-left border-r border-border",
          !inPanel && "shadow-dialog",
          className,
        )}
        style={{ width, ...style }}
        {...props}
      >
        {children}
      </D.Content>
    </D.Portal>
  );
});

export function SheetHeader({
  title,
  description,
  actions,
}: {
  title: React.ReactNode;
  description?: string;
  /** Extra controls left of the close button, such as previous and next. */
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex h-13 shrink-0 items-center gap-1 border-b border-border pl-6 pr-3">
      <D.Title className="min-w-0 flex-1 truncate text-body font-medium">{title}</D.Title>
      <D.Description className="sr-only">{description ?? title}</D.Description>
      {actions}
      <D.Close asChild>
        <IconButton label="Close" className={actions ? "ml-4" : undefined}>
          <X />
        </IconButton>
      </D.Close>
    </div>
  );
}

export function SheetBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("min-h-0 flex-1 overflow-y-auto px-6 py-6", className)} {...props} />;
}

export function SheetFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("flex h-17 shrink-0 items-center justify-between gap-3 border-t border-border px-6", className)} {...props} />
  );
}

/** The record drawer is a sheet at 540px. Kept as its own name to match BRIEF. */
export const Drawer = Sheet;
export const DrawerContent = forwardRef<HTMLDivElement, Omit<SheetContentProps, "width">>(function DrawerContent(props, ref) {
  return <SheetContent ref={ref} width={540} {...props} />;
});
export const DrawerHeader = SheetHeader;
export const DrawerBody = SheetBody;
