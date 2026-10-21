"use client";

import { CheckCircle2, CircleAlert, Info } from "lucide-react";
import { toast as sonner, Toaster as SonnerToaster } from "sonner";
import { cn } from "@/lib/cn";

type ToastTone = "approved" | "rejected" | "info" | "neutral";

/** A small mark of the outcome: the only colour in the toast. */
const toneIcon: Record<ToastTone, React.ReactNode> = {
  approved: <CheckCircle2 aria-hidden className="text-approved-solid" />,
  rejected: <CircleAlert aria-hidden className="text-rejected-solid" />,
  info: <Info aria-hidden className="text-accent" />,
  neutral: <Info aria-hidden className="text-ink-tertiary" />,
};

export type ToastOptions = {
  tone?: ToastTone;
  body?: React.ReactNode;
  action?: { label: string; onClick: () => void };
  duration?: number;
};

/**
 * The toast most products use (Sonner's default, as on Vercel and Linear): a light card with a hairline border and a
 * soft shadow, a small coloured icon, the title, the detail under it, and an optional action. Bottom right, stacked,
 * and it leaves on its own after a few seconds. `preview` is a static copy for mockups.
 */
export function ToastView({ id, title, tone = "approved", body, action, preview, className }: ToastOptions & { id: string | number; title: React.ReactNode; preview?: boolean; className?: string }) {
  return (
    <div className={cn("flex w-[356px] max-w-[calc(100vw-32px)] items-start gap-2.5 rounded-[10px] border border-border bg-panel px-3.5 py-3 text-ink shadow-menu", className)}>
      <span className="mt-0.5 flex shrink-0 [&_svg]:size-4">{toneIcon[tone]}</span>
      <div className="min-w-0 flex-1">
        <p className="text-small font-medium leading-5">{title}</p>
        {body && <p className="mt-0.5 line-clamp-2 text-small leading-5 text-ink-secondary">{body}</p>}
      </div>
      {action && (
        <button
          type="button"
          hidden={preview}
          onClick={() => {
            action.onClick();
            sonner.dismiss(id);
          }}
          className="focus-ring mt-px h-6 shrink-0 rounded-[6px] border border-border bg-section px-2 text-label font-medium text-ink hover:bg-selected"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

export function toast(title: React.ReactNode, options: ToastOptions = {}) {
  return sonner.custom((id) => <ToastView id={id} title={title} {...options} />, {
    duration: options.duration ?? (options.action ? 6000 : 4000),
  });
}

/** Mounted once inside the panel, so toasts sit 24px from its edges. */
export function Toaster({ inPanel = false }: { inPanel?: boolean }) {
  return (
    <SonnerToaster
      position="bottom-right"
      gap={8}
      offset={20}
      visibleToasts={3}
      style={inPanel ? { position: "absolute" } : undefined}
      toastOptions={{ unstyled: true }}
    />
  );
}
