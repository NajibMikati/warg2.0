import { cn } from "@/lib/cn";

export type KbdTone = "default" | "on-primary" | "on-outline";

const tones: Record<KbdTone, string> = {
  default: "border border-border bg-panel text-ink-secondary",
  "on-outline": "bg-sunken text-ink-secondary",
  "on-primary": "bg-primary-kbd text-primary-ink",
};

export function Kbd({
  children,
  tone = "default",
  className,
}: {
  children: React.ReactNode;
  tone?: KbdTone;
  className?: string;
}) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-tiny px-1 font-sans text-micro font-medium",
        tones[tone],
        className,
      )}
    >
      {children}
    </kbd>
  );
}
