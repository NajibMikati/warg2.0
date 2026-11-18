"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Tooltip } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/format";
import { pct, type Grade, type Verdict } from "@/lib/tasks";

/**
 * The product's small parts, after Linear. Structure first: a 44px bar, views beside the title, column heads over every
 * list, groups under a thin header with a count, and an object's facts in a panel to the right of its page. Status is
 * a thin ring or a dot: color carries the state, words carry the meaning, nothing is decorated.
 */

type V = Pick<Verdict, "verdict" | "graded" | "needed" | "lower" | "bar">;

/** How far a workflow is toward proven, from no cases (0) to proven at its target (1). */
export function progressOf(v: V) {
  if (!v.graded) return 0;
  if (v.verdict === "go") return 1;
  if (v.needed != null) return Math.min(0.94, v.graded / (v.graded + v.needed));
  return Math.min(0.94, Math.max(0.06, v.lower / v.bar - 0.05));
}

export function statusWord(v: V) {
  return !v.graded ? "No cases yet" : v.verdict === "go" ? "Ready" : v.needed == null ? "Below target" : "Not ready";
}
const statusColor = (v: V) => (!v.graded ? "var(--ink-tertiary)" : v.verdict === "go" ? "var(--approved-solid)" : v.needed == null ? "var(--rejected-solid)" : "var(--waiting-solid)");

/** A thin ring that fills as the evidence grows; full and green when proven. Linear's project progress, not a badge. */
export function StatusGlyph({ verdict, size = 14, className }: { verdict: V; size?: number; className?: string }) {
  const r = 5.5;
  const c = 2 * Math.PI * r;
  const p = progressOf(verdict);
  const color = statusColor(verdict);
  return (
    <svg viewBox="0 0 14 14" width={size} height={size} role="img" aria-label={statusWord(verdict)} className={cn("shrink-0", className)}>
      <circle cx="7" cy="7" r={r} fill="none" stroke="var(--border-strong)" strokeWidth="1.5" strokeDasharray={verdict.graded ? undefined : "1.6 1.8"} />
      {verdict.graded > 0 && <circle cx="7" cy="7" r={r} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeDasharray={`${Math.max(0.6, p * c)} ${c}`} transform="rotate(-90 7 7)" />}
      {p === 1 && <circle cx="7" cy="7" r="2" fill={color} />}
    </svg>
  );
}

/** What one case says, in one word and one color. */
export type ResultKind = "ai_wrong" | "team_wrong" | "right" | "open";
export function resultOf(g: Grade): ResultKind {
  if (g.status === "open") return "open";
  if (g.ai === "wrong") return "ai_wrong";
  if (g.team === "wrong") return "team_wrong";
  return "right";
}
export const RESULT_WORDS: Record<ResultKind, string> = { ai_wrong: "Agent wrong", team_wrong: "Team wrong", right: "Both right", open: "Open" };
const RESULT_DOT: Record<ResultKind, string> = { ai_wrong: "bg-rejected-solid", team_wrong: "bg-waiting-solid", right: "bg-approved-solid/70", open: "border border-ink-tertiary bg-transparent" };

export function ResultDot({ kind, label }: { kind: ResultKind; label?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden data-result={kind} className={cn("size-2 shrink-0 rounded-full", RESULT_DOT[kind])} />
      {label ? <span>{RESULT_WORDS[kind]}</span> : <span className="sr-only">{RESULT_WORDS[kind]}</span>}
    </span>
  );
}

/** Right, wrong or open for one side of one case, as a word with a dot. */
export function SideResult({ grade, side }: { grade: Grade; side: "ai" | "team" }) {
  const word = grade.status === "open" ? "Open" : grade[side] === "right" ? "Right" : "Wrong";
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden className={cn("size-2 rounded-full", word === "Open" ? "border border-ink-tertiary" : word === "Right" ? "bg-approved-solid/70" : "bg-rejected-solid")} />
      {word}
    </span>
  );
}

/** A thin bar for proven accuracy against the target: the fill is what is proven, the tick is the target. */
export function MiniMeter({ verdict, className }: { verdict: Pick<Verdict, "lower" | "rate" | "bar" | "graded" | "verdict">; className?: string }) {
  const lo = Math.min(0.9, Math.floor((Math.min(verdict.lower, verdict.bar) - 0.02) * 50) / 50);
  const at = (x: number) => `${Math.max(0, Math.min(1, (x - lo) / (1 - lo))) * 100}%`;
  const go = verdict.verdict === "go";
  return (
    <span aria-hidden className={cn("relative block h-1 w-full rounded-full bg-sunken", className)}>
      {verdict.graded > 0 && <span className={cn("absolute inset-y-0 left-0 rounded-full", go ? "bg-approved-solid" : "bg-ink-tertiary")} style={{ width: at(verdict.lower) }} />}
      <span className="absolute -inset-y-0.5 w-px bg-ink" style={{ left: at(verdict.bar) }} />
    </span>
  );
}

/** One of a page's views, beside its title: compact, the active one filled. */
export function ViewTab({ active, onClick, count, children }: { active: boolean; onClick: () => void; count?: number; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn("focus-ring flex h-7 shrink-0 items-center gap-1.5 rounded-control px-2.5 text-body", active ? "bg-selected text-ink" : "text-ink-secondary hover:bg-hover hover:text-ink")}
    >
      {children}
      {count != null && <span className="tabular text-small text-ink-tertiary">{formatCount(count)}</span>}
    </button>
  );
}

/** Column heads over a list, in the same grid as its rows. */
export function ColumnHeads({ cols, className, children }: { cols: string; className?: string; children: React.ReactNode }) {
  return (
    <div role="row" className={cn("sticky top-0 z-[2] grid h-8 items-center gap-4 border-b border-border bg-panel px-5 text-small text-ink-tertiary max-md:hidden", cols, className)}>
      {children}
    </div>
  );
}

/** A group header in a list: name and count, sticking under the column heads while its rows scroll. */
export function GroupHeader({ icon, label, count, action }: { icon?: React.ReactNode; label: string; count: number; action?: React.ReactNode }) {
  return (
    <div className="sticky top-8 z-[1] flex h-8 items-center gap-2 border-b border-border bg-section px-5 text-small max-md:top-0 max-md:px-4">
      {icon}
      <span className="font-medium text-ink">{label}</span>
      <span className="tabular text-ink-tertiary">{formatCount(count)}</span>
      <span className="flex-1" />
      {action}
    </div>
  );
}

/** A thin line of totals under a page's bar: the figure, then what it counts. */
export function SummaryLine({ items }: { items: { value: React.ReactNode; label: string; hint?: string }[] }) {
  return (
    <div className="flex h-9 shrink-0 items-center gap-5 overflow-x-auto border-b border-border px-5 text-small text-ink-secondary max-md:px-4">
      {items.map((s) => {
        const body = (
          <span className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="tabular font-medium text-ink">{s.value}</span>
            <span className={cn(s.hint && "cursor-help underline decoration-dotted decoration-ink-tertiary underline-offset-4")}>{s.label}</span>
          </span>
        );
        return s.hint ? <Tooltip key={s.label} content={s.hint}>{body}</Tooltip> : <span key={s.label}>{body}</span>;
      })}
    </div>
  );
}

/** The key figures at the top of a detail page: small label, the number, nothing around them. */
export function KeyFigures({ items, className, ...rest }: { items: { label: string; value: React.ReactNode; hint?: string }[]; className?: string; "data-tour"?: string }) {
  return (
    <dl {...rest} className={cn("grid grid-cols-4 gap-px overflow-hidden rounded-card border border-border bg-border max-md:grid-cols-2", className)}>
      {items.map((s) => (
        <div key={s.label} className="flex flex-col gap-1 bg-panel px-4 py-3">
          <dt className="text-small text-ink-secondary">{s.hint ? <Tooltip content={s.hint}><span className="cursor-help underline decoration-dotted decoration-ink-tertiary underline-offset-4">{s.label}</span></Tooltip> : s.label}</dt>
          <dd className="tabular text-[20px] font-medium leading-7 tracking-[-0.015em] text-ink">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The right-hand panel of a detail page: the object's facts, one per row. */
export function PropertiesPanel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <aside className={cn("flex w-[300px] shrink-0 flex-col gap-6 overflow-y-auto border-l border-border px-4 py-4 max-xl:w-full max-xl:border-l-0 max-xl:border-t", className)}>{children}</aside>;
}

export function PropertyGroup({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section>
      <div className="mb-1 flex h-7 items-center justify-between px-1">
        <h2 className="text-small font-medium text-ink-secondary">{title}</h2>
        {action}
      </div>
      <dl className="flex flex-col">{children}</dl>
    </section>
  );
}

export function Property({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-8 items-center gap-2 rounded-control px-1 text-body">
      <dt className="w-[104px] shrink-0 text-ink-secondary">{label}</dt>
      <dd className="flex min-w-0 flex-1 items-center gap-1.5 text-ink [&>span]:truncate">{children}</dd>
    </div>
  );
}

/** Proven accuracy and the target: the figure, then the target, quiet. */
export function ProvenLine({ verdict }: { verdict: Pick<Verdict, "lower" | "bar" | "graded"> }) {
  if (!verdict.graded) return <span className="text-ink-tertiary">No cases</span>;
  return (
    <span className="tabular">
      <span className="text-ink">{pct(verdict.lower)}</span>
      <span className="text-ink-tertiary"> / {pct(verdict.bar, 0)}</span>
    </span>
  );
}

/** A plain text link inside a panel or a sentence. */
export function QuietLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="focus-ring truncate rounded-tiny text-ink underline decoration-border-strong underline-offset-4 hover:decoration-ink">
      {children}
    </Link>
  );
}

/** The top bar of a detail page: where you are, as a path, then the page's views, then its actions. */
export function Crumbs({ trail, views, actions }: { trail: { label: string; href?: string; icon?: React.ReactNode }[]; views?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <header className="flex h-11 shrink-0 items-center gap-3 border-b border-border pl-5 pr-3 max-md:pl-4">
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-body">
        {trail.map((c, i) => (
          <span key={i} className="flex min-w-0 items-center gap-1">
            {i > 0 && <ChevronRight aria-hidden className="size-3.5 shrink-0 text-ink-tertiary" />}
            {c.href ? (
              <Link href={c.href} className="focus-ring flex min-w-0 items-center gap-1.5 truncate rounded-tiny px-1 py-0.5 text-ink-secondary hover:bg-hover hover:text-ink">
                {c.icon}
                {c.label}
              </Link>
            ) : (
              <span aria-current="page" className="flex min-w-0 items-center gap-1.5 truncate px-1 font-medium text-ink">
                {c.icon}
                {c.label}
              </span>
            )}
          </span>
        ))}
      </nav>
      {views && <div className="flex min-w-0 items-center gap-0.5 overflow-x-auto">{views}</div>}
      <span className="flex-1" />
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
    </header>
  );
}

/** A section title in a page's main column. */
export function SectionTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-2 flex h-7 items-center justify-between gap-4">
      <h2 className="text-body font-medium text-ink">{children}</h2>
      {aside && <span className="truncate text-small text-ink-tertiary">{aside}</span>}
    </div>
  );
}
