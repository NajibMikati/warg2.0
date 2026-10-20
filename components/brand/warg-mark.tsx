/* eslint-disable @next/next/no-img-element */
import { cn } from "@/lib/cn";

/** The mark is 1.42 times as wide as it is tall. */
const RATIO = 512 / 360;

/**
 * Warg mark: the folded ribbon in petrol blue and green. `size` is its height in pixels.
 * Dark mode gets a lifted variant, because the near-black body would disappear on a dark panel.
 * The brand mark is the one image allowed its own light and color; everything around it stays on tokens.
 */
export function WargMark({ size = 20, className, title }: { size?: number; className?: string; title?: string }) {
  const width = Math.round(size * RATIO);
  const img = "pointer-events-none block select-none";
  return (
    <span role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true} className={cn("inline-flex shrink-0", className)} style={{ width, height: size }}>
      <img src="/brand/warg-mark.png" alt="" width={width} height={size} draggable={false} className={cn(img, "dark:hidden")} />
      <img src="/brand/warg-mark-dark.png" alt="" width={width} height={size} draggable={false} className={cn(img, "hidden dark:block")} />
    </span>
  );
}

/** Wordmark sizes in px. The wordmark's cap height sits at about two thirds of the mark's height. */
const lockups = {
  sm: { mark: 22, text: 21, gap: "gap-2" },
  md: { mark: 30, text: 29, gap: "gap-2.5" },
  lg: { mark: 44, text: 42, gap: "gap-3" },
} as const;

/** The mark with the Warg wordmark to its right, set in Geist, optically centered on the letters. */
export function WargLogo({ size = "md", className }: { size?: keyof typeof lockups; className?: string }) {
  const l = lockups[size];
  return (
    <span className={cn("inline-flex items-center text-ink", l.gap, className)}>
      <WargMark size={l.mark} />
      <span className="font-wordmark font-semibold leading-none" style={{ fontSize: l.text, letterSpacing: "-0.035em" }}>
        Warg
      </span>
    </span>
  );
}
