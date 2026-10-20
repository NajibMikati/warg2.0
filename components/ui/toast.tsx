"use client";

import { CheckCircle2, CircleAlert, Info, X } from "lucide-react";
import { toast as sonner, Toaster as SonnerToaster } from "sonner";
import { cn } from "@/lib/cn";

type ToastTone = "approved" | "rejected" | "info" | "neutral";

/** The tint is painted on a ::before layer over an opaque panel, so dark-mode alpha tints never show the page through. */
const toneClass: Record<ToastTone, string> = {
  approved: "border-approved-border before:bg-approved-tint",
  rejected: "border-rejected-border before:bg-rejected-tint",
  info: "border-accent-border before:bg-accent-soft",
  neutral: "border-border",
};

const toneIcon: Record<ToastTone, React.ReactNode> = {
  approved: <CheckCircle2 aria-hidden className="text-approved-solid" fill="currentColor" stroke="var(--on-solid)" />,
  rejected: <CircleAlert aria-hidden className="text-rejected-solid" fill="currentColor" stroke="var(--on-solid)" />,
  info: <Info aria-hidden className="text-accent" fill="currentColor" stroke="var(--on-solid)" />,
  neutral: <Info aria-hidden className="text-ink-secondary" />,
};

export type ToastOptions = {
  tone?: ToastTone;
  body?: React.ReactNode;
  action?: { label: string; onClick: () => void };
  duration?: number;
};

/** BRIEF 8: 360px, status tint with its border, filled 16px icon, 15/500 title, 14 body, close top right. `preview` is a static copy for mockups. */
export function ToastView({ id, title, tone = "approved", body, action, preview, className }: ToastOptions & { id: string | number; title: React.ReactNode; preview?: boolean; className?: string }) {
  return (
    <div className={cn("relative isolate flex w-[var(--width)] gap-3 overflow-hidden rounded-card border bg-panel py-3.5 before:absolute before:inset-0 before:-z-10 before:content-[''] pl-4 pr-10 text-ink", toneClass[tone], className)}>
      <span className="mt-0.5 flex shrink-0 [&_svg]:size-4">{toneIcon[tone]}</span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="text-body font-medium">{title}</p>
        {body && <p className="text-small text-ink-secondary">{body}</p>}
        {action && (
          <button
            type="button"
            onClick={() => {
              action.onClick();
              sonner.dismiss(id);
            }}
            className="focus-ring mt-1 self-start rounded-control text-small text-ink underline decoration-1 underline-offset-3 hover:decoration-accent"
          >
            {action.label}
          </button>
        )}
      </div>
      <button
        type="button"
        aria-label="Dismiss"
        hidden={preview}
        onClick={() => sonner.dismiss(id)}
        className="focus-ring absolute right-2 top-2 flex size-7 items-center justify-center rounded-control text-ink-secondary hover:text-ink [&_svg]:size-4"
      >
        <X aria-hidden />
      </button>
    </div>
  );
}

export function toast(title: React.ReactNode, options: ToastOptions = {}) {
  return sonner.custom((id) => <ToastView id={id} title={title} {...options} />, {
    duration: options.duration ?? 5000,
  });
}

/** Mounted once inside the panel, so toasts sit 24px from its edges. */
export function Toaster({ inPanel = false }: { inPanel?: boolean }) {
  return (
    <SonnerToaster
      position="bottom-right"
      expand
      gap={8}
      offset={24}
      visibleToasts={4}
      style={inPanel ? { position: "absolute" } : undefined}
      toastOptions={{ unstyled: true, className: "w-[var(--width)]" }}
    />
  );
}
