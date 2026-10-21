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
 * A slim pill, bottom centre: the outcome's mark, the title, the detail in a quieter tone on the same line, and an
 * optional action. It leaves on its own after a few seconds; there is no close button to manage. `preview` is a
 * static copy for mockups.
 */
export function ToastView({ id, title, tone = "approved", body, action, preview, className }: ToastOptions & { id: string | number; title: React.ReactNode; preview?: boolean; className?: string }) {
  return (
    <div className={cn("toast-pill flex max-w-[min(520px,calc(100vw-32px))] items-center gap-2.5 rounded-full bg-ink py-2 pl-3 pr-4 text-ink-inverse shadow-menu", className)}>
      <span className="flex shrink-0 rounded-full bg-panel p-0.5 [&_svg]:size-3.5">{toneIcon[tone]}</span>
      <p className="min-w-0 truncate text-small">
        <span className="font-medium">{title}</span>
        {body && <span className="ml-1.5 opacity-70">{body}</span>}
      </p>
      {action && (
        <button
          type="button"
          hidden={preview}
          onClick={() => {
            action.onClick();
            sonner.dismiss(id);
          }}
          className="focus-ring shrink-0 rounded-control text-small font-medium underline decoration-1 underline-offset-3 opacity-90 hover:opacity-100"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}

export function toast(title: React.ReactNode, options: ToastOptions = {}) {
  return sonner.custom((id) => <ToastView id={id} title={title} {...options} />, {
    duration: options.duration ?? (options.action ? 5000 : 3000),
  });
}

/** Mounted once inside the panel, so toasts sit 24px from its edges. */
export function Toaster({ inPanel = false }: { inPanel?: boolean }) {
  return (
    <SonnerToaster
      position="bottom-center"
      gap={8}
      offset={20}
      visibleToasts={3}
      style={inPanel ? { position: "absolute" } : undefined}
      toastOptions={{ unstyled: true, className: "flex w-full justify-center" }}
    />
  );
}
