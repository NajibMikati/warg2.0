import type { CSSProperties, ReactNode } from "react";

/**
 * The tinted stage behind each app window (Cursor puts its windows on paintings).
 * Layers, bottom to top: base color, optional painterly image, two soft light pools, grain.
 * Nothing here animates. Spec: 04-DESIGN-TOKENS.md "Panel backgrounds".
 */
export type PanelTone = "petrol" | "stone" | "ink" | "sage" | "mist" | "clay";

const TONES: Record<PanelTone, { base: string; light: string; shade: string; dark: boolean }> = {
  petrol: { base: "#16454f", light: "#3f7f8c", shade: "#0c2c33", dark: true },
  stone: { base: "#e7e2d9", light: "#f6f2ea", shade: "#d4ccbe", dark: false },
  ink: { base: "#1c1b19", light: "#3a3833", shade: "#0f0e0d", dark: true },
  sage: { base: "#59684f", light: "#8a9a7c", shade: "#3c4836", dark: true },
  mist: { base: "#dce4e3", light: "#f1f5f4", shade: "#c3cfcd", dark: false },
  clay: { base: "#7c4f3e", light: "#b07a62", shade: "#55342a", dark: true },
};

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
  const t = TONES[tone];
  return (
    <div
      className={`relative overflow-hidden rounded-[8px] ${className ?? ""}`}
      data-panel-dark={t.dark ? "true" : "false"}
      style={{ background: t.base, ...style }}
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
          background: `radial-gradient(60% 70% at 18% 12%, ${t.light}66 0%, transparent 70%), radial-gradient(55% 60% at 88% 100%, ${t.shade}80 0%, transparent 70%)`,
        }}
      />
      {/* Grain, never animated. */}
      <svg aria-hidden className="pointer-events-none absolute inset-0 size-full opacity-[0.07] mix-blend-overlay">
        <filter id={`grain-${tone}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#grain-${tone})`} />
      </svg>
      <div className="relative size-full">{children}</div>
    </div>
  );
}
