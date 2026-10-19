import { cn } from "@/lib/cn";

/** Warg raven mark. Monoline, drawn on a 20px grid, inherits the text color. */
export function WargMark({ size = 20, className, title }: { size?: number; className?: string; title?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={cn("shrink-0", className)}
    >
      <path
        d="M4 17c0-4.5 1.2-9.5 6-11.2 1.8-.6 3.4-.4 4.6.3L18.5 8l-4 .9c.3 3.6-2 6.7-5.3 8.1"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12.6" cy="7.6" r="0.75" fill="currentColor" />
    </svg>
  );
}
