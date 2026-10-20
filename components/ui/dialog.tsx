"use client";

import { Dialog as D } from "radix-ui";
import { X } from "lucide-react";
import { forwardRef, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { Button, IconButton } from "./button";
import { usePortalContainer } from "./portal";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

/** Scrim. Inside the app it covers the panel only; elsewhere the viewport. */
export function Scrim({ inPanel }: { inPanel: boolean }) {
  return <D.Overlay className={cn("motion-fade pointer-events-auto inset-0 z-40 bg-scrim", inPanel ? "absolute" : "fixed")} />;
}

type DialogContentProps = React.ComponentProps<typeof D.Content> & {
  width?: number;
  height?: number;
  /** Set when opened from the keyboard so it appears with no animation. */
  instant?: boolean;
};

export const DialogContent = forwardRef<HTMLDivElement, DialogContentProps>(function DialogContent(
  { className, width = 504, height, instant, style, children, onOpenAutoFocus, ...props },
  ref,
) {
  const container = usePortalContainer();
  const inPanel = Boolean(container);
  return (
    <D.Portal container={container}>
      <Scrim inPanel={inPanel} />
      <div className={cn("pointer-events-none inset-0 z-50 flex items-center justify-center p-4", inPanel ? "absolute" : "fixed")}>
        <D.Content
          ref={ref}
          className={cn(
            "pointer-events-auto flex max-h-full max-w-full flex-col overflow-hidden rounded-dialog border border-border bg-panel text-ink shadow-dialog",
            instant ? "motion-none" : "motion-dialog",
            className,
          )}
          style={{ width, height, ...style }}
          onOpenAutoFocus={(e) => {
            onOpenAutoFocus?.(e);
            if (e.defaultPrevented) return;
            // Forms open with the cursor in their first field, not on the close button.
            const root = e.currentTarget as HTMLElement | null;
            const field = root?.querySelector<HTMLElement>("[data-autofocus], input:not([type=hidden]):not([readonly]), textarea");
            if (field) {
              e.preventDefault();
              field.focus();
            }
          }}
          {...props}
        >
          {children}
        </D.Content>
      </div>
    </D.Portal>
  );
});

export function DialogHeader({ title, description, hideClose }: { title: React.ReactNode; description?: React.ReactNode; hideClose?: boolean }) {
  return (
    <div className="flex h-13 shrink-0 items-center gap-3 border-b border-border pl-6 pr-3">
      <D.Title className="min-w-0 flex-1 truncate text-body font-medium">{title}</D.Title>
      {description ? <D.Description className="sr-only">{description}</D.Description> : <D.Description className="sr-only">{title}</D.Description>}
      {!hideClose && (
        <D.Close asChild>
          <IconButton label="Close">
            <X />
          </IconButton>
        </D.Close>
      )}
    </div>
  );
}

export function DialogBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("min-h-0 flex-1 overflow-y-auto px-6 py-6", className)} {...props} />;
}

export function DialogFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex shrink-0 items-center gap-4 border-t border-border px-6 py-4 [&>*]:min-w-0 [&>*]:flex-1", className)} {...props} />;
}

/** Ignores presses for a short window after opening, so a double press never confirms by accident. */
export function useArmed(open: boolean, delay = 280) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => setArmed(true), delay);
    return () => {
      window.clearTimeout(t);
      setArmed(false);
    };
  }, [open, delay]);
  return armed;
}

export type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  question: React.ReactNode;
  body?: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
  onConfirm: () => void | Promise<void>;
  children?: React.ReactNode;
};

/** BRIEF 8: 420px, title row, question and one sentence, two equal 40px buttons. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  question,
  body,
  confirmLabel,
  cancelLabel = "Cancel",
  tone = "default",
  onConfirm,
  children,
}: ConfirmDialogProps) {
  const armed = useArmed(open);
  const [busy, setBusy] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);

  async function confirm() {
    if (!armed || busy) return;
    setBusy(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        width={420}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          confirmRef.current?.focus();
        }}
      >
        <DialogHeader title={title} />
        <div className="flex flex-col gap-2 px-6 py-6">
          <p className="text-body font-medium text-ink">{question}</p>
          {body && (typeof body === "string" ? <p className="text-body text-ink-secondary">{body}</p> : <div className="text-body text-ink-secondary">{body}</div>)}
          {children}
        </div>
        <DialogFooter>
          <D.Close asChild>
            <Button variant="outline" size="footer" block>
              {cancelLabel}
            </Button>
          </D.Close>
          <Button
            ref={confirmRef}
            variant={tone === "danger" ? "danger" : "primary"}
            size="footer"
            block
            loading={busy}
            onClick={confirm}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
