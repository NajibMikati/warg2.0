import { cn } from "@/lib/cn";

// The single allowed spinner: a static ring that turns only while work is in flight.
export function Spinner({ className, label = "Saving" }: { className?: string; label?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={16}
      height={16}
      role="img"
      aria-label={label}
      className={cn("spin-while-busy shrink-0", className)}
    >
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeOpacity={0.25} strokeWidth={1.5} />
      <path d="M8 2a6 6 0 0 1 6 6" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
    </svg>
  );
}
