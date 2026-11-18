"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/** A marked point. `when` is the event's own date when it differs from the week label. */
export type ChartMarker = { index: number; label: string; tone?: "accent" | "waiting"; when?: string };

/**
 * A small line chart on tokens: one series, a light grid, y labels, and optional markers on chosen points.
 * Used for weekly autonomy on agent pages and in the onboarding carousel. `preview` hides labels and tooltips.
 */
export function LineChart({
  values,
  labels,
  markers = [],
  format = (v) => `${Math.round(v * 100)}%`,
  height = 180,
  min = 0,
  max = 1,
  label,
  preview,
  animate,
  className,
}: {
  values: number[];
  labels: string[];
  markers?: ChartMarker[];
  format?: (v: number) => string;
  height?: number;
  min?: number;
  max?: number;
  label: string;
  preview?: boolean;
  /** Draw the line on entry, then land each point as the line reaches it. For first-time surfaces only. */
  animate?: boolean;
  className?: string;
}) {
  const DRAW_START = 300;
  const DRAW_MS = 1100;
  const at = (i: number) => ({ "--d": `${Math.round(DRAW_START + (i / Math.max(1, values.length - 1)) * DRAW_MS * 0.85)}ms` }) as React.CSSProperties;
  // Drawn at the width it is shown at, so its labels stay the size of the text around it at any width.
  const box = useRef<HTMLElement>(null);
  const [W, setW] = useState(560);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setW(Math.max(240, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = height;
  const pad = { l: 36, r: 12, t: 12, b: 24 };
  const x = (i: number) => pad.l + (i * (W - pad.l - pad.r)) / Math.max(1, values.length - 1);
  const y = (v: number) => pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => min + t * (max - min));
  const path = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const last = values.length - 1;
  return (
    <figure ref={box} className={cn("w-full", className)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}. ${labels[0]} ${format(values[0]!)}, ${labels[last]} ${format(values[last]!)}.`} className="block h-auto w-full overflow-visible">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeWidth={1} />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="fill-ink-secondary text-micro">
              {format(t)}
            </text>
          </g>
        ))}
        {[0, Math.floor(last / 2), last].map((i) => (
          <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? "start" : i === last ? "end" : "middle"} className="fill-ink-secondary text-micro">
            {labels[i]}
          </text>
        ))}
        {markers.map((m) => (
          <g key={m.index}>
            <line x1={x(m.index)} x2={x(m.index)} y1={pad.t} y2={H - pad.b} stroke={m.tone === "waiting" ? "var(--waiting-solid)" : "var(--accent)"} strokeWidth={1} strokeDasharray="3 3" className={animate ? "v-in" : undefined} style={animate ? at(m.index) : undefined} />
          </g>
        ))}
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" pathLength={animate ? 1 : undefined} className={animate ? "v-draw" : undefined} style={animate ? ({ "--d": `${DRAW_START}ms` } as React.CSSProperties) : undefined} />
        {values.map((v, i) => (
          <circle key={i} cx={x(i)} cy={y(v)} r={i === last ? 4 : 2.5} fill={i === last ? "var(--accent)" : "var(--bg-panel)"} stroke="var(--accent)" strokeWidth={1.5} className={animate ? "v-fill" : undefined} style={animate ? { ...at(i), transformBox: "fill-box", transformOrigin: "center" } : undefined}>
            {!preview && <title>{`${labels[i]}: ${format(v)}`}</title>}
          </circle>
        ))}
        {markers.map((m) => (
          <circle key={`m${m.index}`} cx={x(m.index)} cy={y(values[m.index]!)} r={5} fill={m.tone === "waiting" ? "var(--waiting-solid)" : "var(--accent)"} stroke="var(--bg-panel)" strokeWidth={2} className={animate ? "v-fill" : undefined} style={animate ? { ...at(m.index), transformBox: "fill-box", transformOrigin: "center" } : undefined} />
        ))}
      </svg>
      {markers.length > 0 && (
        <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-label text-ink-secondary">
          {markers.map((m) => (
            <span key={m.index} className="flex items-center gap-1.5">
              <span aria-hidden className={cn("size-2 rounded-full", m.tone === "waiting" ? "bg-waiting-solid" : "bg-accent")} />
              {m.when ?? labels[m.index]}: {m.label}
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  );
}

/** A 12-week trend line for a table cell. The label carries the first and last values for screen readers. */
export function Sparkline({ values, label, className }: { values: number[]; label: string; className?: string }) {
  const W = 72;
  const H = 24;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const pts = values.map((v, i) => `${((i * W) / Math.max(1, values.length - 1)).toFixed(1)},${(H - 3 - ((v - lo) / span) * (H - 6)).toFixed(1)}`).join(" ");
  const up = values[values.length - 1]! >= values[0]!;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={label} className={cn("shrink-0 overflow-visible", className)}>
      <polyline points={pts} fill="none" stroke={up ? "var(--approved-solid)" : "var(--waiting-solid)"} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
