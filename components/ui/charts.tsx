"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/**
 * Monitoring charts, after the dataviz method: one axis, thin marks, hairline grid, a 2px surface gap between stacked
 * segments, a legend with values for every multi-series chart, and a tooltip on hover. Colors come from validated
 * tokens (--series-*, and the status tokens for right and wrong), never cycled.
 */

export type Series = { key: string; label: string; color: string; values: (number | null)[] };

/**
 * The width a chart has to draw in. Null until measured, so a chart never draws at a guessed width and spills out of its
 * card while the page loads; the space is held at the chart's height meanwhile.
 */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(Math.max(200, Math.round(el.clientWidth)));
    const ro = new ResizeObserver(([e]) => e && setW(Math.max(200, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** Four clean ticks from zero (or a floor) to a round top. */
function ticks(max: number, min = 0) {
  const span = Math.max(1e-9, max - min);
  const raw = span / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const top = Math.ceil(max / step) * step;
  const out: number[] = [];
  for (let v = Math.floor(min / step) * step; v <= top + step / 2; v += step) out.push(Number(v.toFixed(10)));
  return out;
}

const PAD = { l: 44, r: 8, t: 8, b: 22 };

function Tooltip({ x, w, title, rows }: { x: number; w: number; title: string; rows: { label: string; color?: string; value: string }[] }) {
  const left = Math.min(Math.max(0, x - 90), w - 180);
  return (
    <div className="pointer-events-none absolute top-1 z-10 w-[180px] rounded-control border border-border bg-panel px-2.5 py-2 text-small shadow-dialog" style={{ left }}>
      <div className="mb-1 font-medium text-ink">{title}</div>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-2">
          {r.color && <span className="size-2 shrink-0 rounded-[2px]" style={{ background: r.color }} />}
          <span className="flex-1 truncate text-ink-secondary">{r.label}</span>
          <span className="tabular text-ink">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

function XLabels({ labels, x, h }: { labels: string[]; x: (i: number) => number; h: number }) {
  const last = labels.length - 1;
  const picks = [0, Math.round(last / 3), Math.round((2 * last) / 3), last].filter((v, i, a) => a.indexOf(v) === i);
  return (
    <>
      {picks.map((i) => (
        <text key={i} x={x(i)} y={h - 6} textAnchor={i === 0 ? "start" : i === last ? "end" : "middle"} className="fill-ink-tertiary text-[11px]">
          {labels[i]}
        </text>
      ))}
    </>
  );
}

function Grid({ ys, y, w, format }: { ys: number[]; y: (v: number) => number; w: number; format: (v: number) => string }) {
  return (
    <>
      {ys.map((v) => (
        <g key={v}>
          <line x1={PAD.l} x2={w - PAD.r} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeWidth={1} />
          <text x={PAD.l - 6} y={y(v) + 3.5} textAnchor="end" className="fill-ink-tertiary text-[11px]">{format(v)}</text>
        </g>
      ))}
    </>
  );
}

/** Stacked columns, one per day. */
export function StackedBars({ labels, series, height = 168, format = (v) => v.toLocaleString("en-US"), label }: { labels: string[]; series: Series[]; height?: number; format?: (v: number) => string; label: string }) {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const w = measured ?? 0;
  const [hover, setHover] = useState<number | null>(null);
  const totals = labels.map((_, i) => series.reduce((n, s) => n + (s.values[i] ?? 0), 0));
  const ys = ticks(Math.max(1, ...totals));
  const top = ys.at(-1)!;
  const H = height;
  const y = (v: number) => PAD.t + (1 - v / top) * (H - PAD.t - PAD.b);
  const band = (w - PAD.l - PAD.r) / labels.length;
  const bw = Math.min(24, Math.max(2, band - 3));
  const x = (i: number) => PAD.l + band * i + band / 2;
  return (
    <div ref={ref} className="relative" style={{ height: H }}>
      {measured != null && <svg width={w} height={H} role="img" aria-label={label} onMouseLeave={() => setHover(null)} className="block">
        <Grid ys={ys} y={y} w={w} format={format} />
        {labels.map((_, i) => {
          let base = 0;
          return (
            <g key={i} opacity={hover === null || hover === i ? 1 : 0.45}>
              {series.map((s, k) => {
                const v = s.values[i] ?? 0;
                if (!v) return null;
                const y0 = y(base);
                const y1 = y(base + v);
                base += v;
                const topMost = series.slice(k + 1).every((n) => !(n.values[i] ?? 0));
                const hgt = Math.max(1, y0 - y1 - (k > 0 ? 2 : 0));
                return <rect key={s.key} x={x(i) - bw / 2} y={y1} width={bw} height={hgt} rx={topMost ? Math.min(3, bw / 2) : 0} fill={s.color} />;
              })}
              <rect x={x(i) - band / 2} y={PAD.t} width={band} height={H - PAD.t - PAD.b} fill="transparent" onMouseEnter={() => setHover(i)} />
            </g>
          );
        })}
        <XLabels labels={labels} x={x} h={H} />
      </svg>}
      {hover !== null && <Tooltip x={x(hover)} w={w} title={labels[hover]!} rows={[...series.map((s) => ({ label: s.label, color: s.color, value: format(s.values[hover] ?? 0) })), ...(series.length > 1 ? [{ label: "Total", value: format(totals[hover]!) }] : [])]} />}
    </div>
  );
}

/** Lines over days, one axis, with a crosshair on hover. Gaps where a day has no value. */
export function Lines({ labels, series, height = 168, format = (v) => v.toLocaleString("en-US"), min, max, label }: { labels: string[]; series: Series[]; height?: number; format?: (v: number) => string; min?: number; max?: number; label: string }) {
  const [ref, measured] = useWidth<HTMLDivElement>();
  const w = measured ?? 0;
  const [hover, setHover] = useState<number | null>(null);
  const vals = series.flatMap((s) => s.values.filter((v): v is number => v != null));
  const lo = min ?? Math.min(0, ...vals);
  const ys = ticks(max ?? Math.max(lo + 1e-6, ...vals), lo);
  const top = ys.at(-1)!;
  const bottom = ys[0]!;
  const H = height;
  const y = (v: number) => PAD.t + (1 - (v - bottom) / (top - bottom)) * (H - PAD.t - PAD.b);
  const x = (i: number) => PAD.l + (i * (w - PAD.l - PAD.r)) / Math.max(1, labels.length - 1);
  const path = (s: Series) => {
    let d = "";
    let pen = false;
    s.values.forEach((v, i) => {
      if (v == null) return void (pen = false);
      d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  };
  return (
    <div ref={ref} className="relative" style={{ height: H }}>
      {measured != null && <svg
        width={w}
        height={H}
        role="img"
        aria-label={label}
        className="block"
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const i = Math.round(((e.clientX - r.left - PAD.l) / (w - PAD.l - PAD.r)) * (labels.length - 1));
          setHover(Math.max(0, Math.min(labels.length - 1, i)));
        }}
      >
        <Grid ys={ys} y={y} w={w} format={format} />
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={H - PAD.b} stroke="var(--border-strong)" strokeWidth={1} />}
        {series.map((s) => (
          <g key={s.key}>
            <path d={path(s)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            {hover !== null && s.values[hover] != null && <circle cx={x(hover)} cy={y(s.values[hover]!)} r={4} fill={s.color} stroke="var(--bg-panel)" strokeWidth={2} />}
          </g>
        ))}
        <XLabels labels={labels} x={x} h={H} />
      </svg>}
      {hover !== null && <Tooltip x={x(hover)} w={w} title={labels[hover]!} rows={series.map((s) => ({ label: s.label, color: s.color, value: s.values[hover] == null ? "None" : format(s.values[hover]!) }))} />}
    </div>
  );
}

/** A chart's card: icon and title, the chart, then a legend that names each series with its total, as Braintrust lays it out. */
export function ChartCard({ title, icon, legend, children, className, aside }: { title: string; icon?: React.ReactNode; legend?: { label: string; color?: string; value: string }[]; children: React.ReactNode; className?: string; aside?: React.ReactNode }) {
  return (
    <section className={cn("flex min-w-0 flex-col rounded-card border border-border bg-panel", className)}>
      <header className="flex h-10 items-center gap-2 px-4 text-body font-medium text-ink [&_svg]:size-4 [&_svg]:text-ink-secondary">
        {icon}
        {title}
        {aside && <span className="ml-auto text-small font-normal text-ink-tertiary">{aside}</span>}
      </header>
      <div className="px-2">{children}</div>
      {legend && legend.length > 0 && (
        <ul className="mt-1 flex flex-col px-4 pb-3">
          {legend.map((l) => (
            <li key={l.label} className="flex h-6 items-center gap-2 text-small">
              {l.color ? <span className="size-2 shrink-0 rounded-[2px]" style={{ background: l.color }} /> : <span className="size-2 shrink-0" />}
              <span className="flex-1 truncate text-ink-secondary">{l.label}</span>
              <span className="tabular text-ink">{l.value}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
