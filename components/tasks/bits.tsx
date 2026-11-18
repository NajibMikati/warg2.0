"use client";

import Link from "next/link";
import { Tooltip } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/format";
import { pct, type Grade, type Verdict } from "@/lib/tasks";

/**
 * The product's small parts, after Linear: a status is a 14px glyph beside the name, not a pill on every row; a list is
 * grouped under a thin header with a count; an object's facts sit in a properties panel to the right of its page.
 */

type V = Pick<Verdict, "verdict" | "graded" | "needed" | "lower" | "bar">;

/** How far a workflow is toward ready, from no cases to proven. Used for the ring's fill. */
export function progressOf(v: V) {
  if (!v.graded) return 0;
  if (v.verdict === "go") return 1;
  if (v.needed != null) return Math.min(0.92, v.graded / (v.graded + v.needed));
  return Math.min(0.92, Math.max(0.08, v.lower / v.bar - 0.05));
}

export function statusWord(v: V) {
  return !v.graded ? "No cases yet" : v.verdict === "go" ? "Ready" : v.needed == null ? "Below target" : "Not ready";
}

/** Ready is a filled circle with a check. Not ready is a ring that fills as the evidence grows. No cases is dashed. */
export function StatusGlyph({ verdict, size = 14, className }: { verdict: V; size?: number; className?: string }) {
  const r = 5.25;
  const c = 2 * Math.PI * r;
  const p = progressOf(verdict);
  const below = verdict.graded > 0 && verdict.verdict !== "go" && verdict.needed == null;
  return (
    <svg viewBox="0 0 14 14" width={size} height={size} role="img" aria-label={statusWord(verdict)} className={cn("shrink-0", className)}>
      {!verdict.graded ? (
        <circle cx="7" cy="7" r="6" fill="none" stroke="var(--ink-tertiary)" strokeWidth="1.5" strokeDasharray="2 2.2" />
      ) : verdict.verdict === "go" ? (
        <>
          <circle cx="7" cy="7" r="7" fill="var(--approved-solid)" />
          <path d="M4.2 7.2 6.2 9.1 9.9 5.1" fill="none" stroke="var(--on-solid)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <circle cx="7" cy="7" r="6" fill="none" stroke={below ? "var(--rejected-solid)" : "var(--waiting-solid)"} strokeWidth="1.5" />
          <circle
            cx="7"
            cy="7"
            r={r / 2}
            fill="none"
            stroke={below ? "var(--rejected-solid)" : "var(--waiting-solid)"}
            strokeWidth={r}
            strokeDasharray={`${(p * c) / 2} ${c}`}
            transform="rotate(-90 7 7)"
          />
        </>
      )}
    </svg>
  );
}

/** One side of one case: right, wrong, or still open. A glyph in lists, with the word for screen readers and on hover. */
export function ResultGlyph({ grade, side, label }: { grade: Grade; side: "ai" | "team"; label?: string }) {
  const word = grade.status === "open" ? "Open" : grade[side] === "right" ? "Right" : "Wrong";
  const who = label ?? (side === "ai" ? "Agent" : "Team");
  return (
    <Tooltip content={`${who}: ${word.toLowerCase()}`}>
      <span role="img" aria-label={`${who} ${word.toLowerCase()}`} className="inline-flex">
        <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden>
          {word === "Open" ? (
            <circle cx="7" cy="7" r="6" fill="none" stroke="var(--ink-tertiary)" strokeWidth="1.5" strokeDasharray="2 2.2" />
          ) : word === "Right" ? (
            <>
              <circle cx="7" cy="7" r="7" fill="var(--approved-solid)" />
              <path d="M4.2 7.2 6.2 9.1 9.9 5.1" fill="none" stroke="var(--on-solid)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </>
          ) : (
            <>
              <circle cx="7" cy="7" r="7" fill="var(--rejected-solid)" />
              <path d="M4.8 4.8 9.2 9.2M9.2 4.8 4.8 9.2" stroke="var(--on-solid)" strokeWidth="1.6" strokeLinecap="round" />
            </>
          )}
        </svg>
      </span>
    </Tooltip>
  );
}

/** A thin bar for proven accuracy against the target: the fill is what is proven, the tick is the target. */
export function MiniMeter({ verdict, className }: { verdict: Pick<Verdict, "lower" | "rate" | "bar" | "graded" | "verdict">; className?: string }) {
  const lo = Math.min(0.9, Math.floor((Math.min(verdict.lower, verdict.bar) - 0.02) * 50) / 50);
  const at = (x: number) => `${Math.max(0, Math.min(1, (x - lo) / (1 - lo))) * 100}%`;
  const go = verdict.verdict === "go";
  return (
    <span aria-hidden className={cn("relative block h-1 w-full rounded-full bg-sunken", className)}>
      {verdict.graded > 0 && (
        <>
          <span className={cn("absolute inset-y-0 left-0 rounded-full", go ? "bg-approved-solid/30" : "bg-ink/12")} style={{ width: at(verdict.rate) }} />
          <span className={cn("absolute inset-y-0 left-0 rounded-full", go ? "bg-approved-solid" : "bg-ink-secondary")} style={{ width: at(verdict.lower) }} />
        </>
      )}
      <span className="absolute -inset-y-1 w-px bg-accent" style={{ left: at(verdict.bar) }} />
    </span>
  );
}

/** A group header in a list: glyph, name, count. Sticks under the toolbar while its rows scroll. */
export function GroupHeader({ icon, label, count, action }: { icon?: React.ReactNode; label: string; count: number; action?: React.ReactNode }) {
  return (
    <div className="sticky top-0 z-[1] flex h-9 items-center gap-2 border-b border-border bg-section px-8 text-small max-md:px-4">
      {icon}
      <span className="font-medium text-ink">{label}</span>
      <span className="tabular text-ink-tertiary">{formatCount(count)}</span>
      <span className="flex-1" />
      {action}
    </div>
  );
}

/** Numbers in a line, the way Linear shows a project's progress: no boxes, no icons, the figure first. */
export function Stats({ items, className }: { items: { label: string; value: React.ReactNode; hint?: string }[]; className?: string }) {
  return (
    <dl className={cn("flex flex-wrap gap-x-10 gap-y-3", className)}>
      {items.map((s) => (
        <div key={s.label} className="flex flex-col gap-0.5">
          <dt className="text-small text-ink-secondary">{s.hint ? <Tooltip content={s.hint}><span className="cursor-help underline decoration-dotted decoration-ink-tertiary underline-offset-4">{s.label}</span></Tooltip> : s.label}</dt>
          <dd className="tabular text-metric text-ink">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The right-hand panel of a detail page: the object's facts, one per row, label left and value right. */
export function PropertiesPanel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <aside className={cn("flex w-80 shrink-0 flex-col gap-6 overflow-y-auto border-l border-border px-5 py-5 max-xl:w-full max-xl:border-l-0 max-xl:border-t", className)}>{children}</aside>;
}

export function PropertyGroup({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-small font-medium text-ink-secondary">{title}</h2>
        {action}
      </div>
      <dl className="flex flex-col">{children}</dl>
    </section>
  );
}

export function Property({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-8 items-center gap-3 text-body">
      <dt className="w-28 shrink-0 text-ink-secondary">{label}</dt>
      <dd className="flex min-w-0 flex-1 items-center gap-1.5 text-ink [&>span]:truncate">{children}</dd>
    </div>
  );
}

/** Proven accuracy and the target, as Linear writes a milestone: the figure, then its context, quiet. */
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
    <Link href={href} className="focus-ring rounded-tiny text-ink underline decoration-border-strong underline-offset-4 hover:decoration-ink">
      {children}
    </Link>
  );
}

/** The top bar of a detail page, as Linear's: where you are, as a path, and the page's actions on the right. */
export function Crumbs({ trail, actions }: { trail: { label: string; href?: string; icon?: React.ReactNode }[]; actions?: React.ReactNode }) {
  return (
    <header className="flex h-13 shrink-0 items-center gap-2 border-b border-border px-8 max-md:px-4">
      <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-1.5 text-body">
        {trail.map((c, i) => (
          <span key={i} className="flex min-w-0 items-center gap-1.5">
            {i > 0 && <span aria-hidden className="text-ink-tertiary">/</span>}
            {c.icon}
            {c.href ? (
              <Link href={c.href} className="focus-ring truncate rounded-tiny text-ink-secondary hover:text-ink">{c.label}</Link>
            ) : (
              <span aria-current="page" className="truncate font-medium text-ink">{c.label}</span>
            )}
          </span>
        ))}
      </nav>
      {actions && <div className="flex shrink-0 items-center gap-1.5">{actions}</div>}
    </header>
  );
}

/** A section title in a page's main column. */
export function SectionTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4">
      <h2 className="text-heading font-medium text-ink">{children}</h2>
      {aside && <span className="text-small text-ink-tertiary">{aside}</span>}
    </div>
  );
}
