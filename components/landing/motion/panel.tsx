import type { CSSProperties, ReactNode } from "react";

/**
 * The tinted stage behind each app window (Cursor puts its windows on paintings).
 * Layers, bottom to top: base color, optional painterly image, two soft light pools, grain.
 * Nothing here animates. Spec: 04-DESIGN-TOKENS.md "Panel backgrounds".
 */
export type PanelTone = "petrol" | "stone" | "ink" | "sage" | "mist" | "clay";

/** Dark panels hold light text and the stronger window shadow. Colors live in landing.css as --panel-<tone>. */
const DARK: Record<PanelTone, boolean> = { petrol: true, stone: false, ink: true, sage: true, mist: false, clay: true };

export function Panel({
  tone,
  image,
  className,
  style,
  children,
}: {
  tone: PanelTone;
  /** Optional painterly background (AVIF/WebP, 2400px wide, under 180KB). */
  image?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const dark = DARK[tone];
  return (
    <div
      className={`relative overflow-hidden rounded-[8px] ${className ?? ""}`}
      data-panel-dark={dark ? "true" : "false"}
      data-cue-trigger
      // A window's sizing script sets this panel's height before the page's code runs (fit-script.ts).
      suppressHydrationWarning
      style={{ background: `var(--panel-${tone})`, ...style }}
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" aria-hidden className="absolute inset-0 size-full object-cover" />
      ) : null}
      {/* Two soft light pools: low contrast, large, offset, like light falling on a wall. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(60% 70% at 18% 12%, color-mix(in oklab, var(--panel-${tone}-light) 40%, transparent) 0%, transparent 70%), radial-gradient(55% 60% at 88% 100%, color-mix(in oklab, var(--panel-${tone}-shade) 50%, transparent) 0%, transparent 70%)`,
        }}
      />
      {/* Grain, never animated. */}
      <svg aria-hidden className="panel-grain pointer-events-none absolute inset-0 size-full opacity-[0.07] mix-blend-overlay">
        <filter id={`grain-${tone}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#grain-${tone})`} />
      </svg>
      <div className="relative size-full">{children}</div>
    </div>
  );
}
