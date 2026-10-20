import { AlertTriangle, CircleAlert, Info, PencilLine } from "lucide-react";
import { cn } from "@/lib/cn";

export type BannerTone = "info" | "waiting" | "rejected" | "neutral" | "approved";

const tones: Record<BannerTone, string> = {
  info: "bg-accent-soft border-accent-border",
  waiting: "bg-waiting-tint border-waiting-border",
  rejected: "bg-rejected-tint border-rejected-border",
  approved: "bg-approved-tint border-approved-border",
  neutral: "bg-sunken border-border",
};

const iconTone: Record<BannerTone, string> = {
  info: "text-accent",
  waiting: "text-waiting",
  rejected: "text-rejected",
  approved: "text-approved",
  neutral: "text-ink-secondary",
};

const defaultIcons: Record<BannerTone, React.ReactNode> = {
  info: <PencilLine aria-hidden />,
  waiting: <AlertTriangle aria-hidden />,
  rejected: <CircleAlert aria-hidden />,
  approved: <Info aria-hidden />,
  neutral: <Info aria-hidden />,
};

/** BRIEF 8: full width, 8px radius, 12px 16px padding, tinted with a 1px border, 15px text, actions right. */
export function Banner({
  tone = "info",
  icon,
  actions,
  children,
  className,
  bleed,
  role,
}: {
  tone?: BannerTone;
  icon?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** Full-bleed strip under a header with no radius and only a bottom border (Unify 64, 111). */
  bleed?: boolean;
  role?: "status" | "alert";
}) {
  return (
    <div
      role={role}
      className={cn(
        "flex min-h-12 items-center gap-3 border px-4 py-3 text-body text-ink max-md:flex-wrap",
        bleed ? "rounded-none border-x-0 border-t-0" : "rounded-card",
        tones[tone],
        className,
      )}
    >
      <span className={cn("flex shrink-0 [&_svg]:size-4", iconTone[tone])}>{icon ?? defaultIcons[tone]}</span>
      <div className="min-w-0 flex-1">{children}</div>
      {actions && <div className="flex shrink-0 items-center gap-3 max-md:basis-full max-md:flex-wrap max-md:pl-7">{actions}</div>}
    </div>
  );
}
