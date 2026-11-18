"use client";

import { CheckCircle2, CircleDashed, CircleSlash, Clock3 } from "lucide-react";
import Link from "next/link";
import { Badge, Button, Tooltip } from "@/components/ui";
import { cn } from "@/lib/cn";
import { pct, type Grade, type Verdict } from "@/lib/tasks";

/** Go or not yet. Always words, never only a color. */
export function VerdictBadge({ verdict, className }: { verdict: Pick<Verdict, "verdict" | "graded">; className?: string }) {
  if (!verdict.graded) return <Badge icon={<CircleDashed aria-hidden />} className={className}>No cases yet</Badge>;
  return verdict.verdict === "go" ? (
    <Badge tone="approved" icon={<CheckCircle2 aria-hidden />} className={className}>Go</Badge>
  ) : (
    <Badge tone="waiting" icon={<Clock3 aria-hidden />} className={className}>Not yet</Badge>
  );
}

/** One case's grade, for one side. */
export function SideBadge({ grade, side }: { grade: Grade; side: "ai" | "team" }) {
  if (grade.status === "open") return <Badge icon={<CircleDashed aria-hidden />}>Open</Badge>;
  return grade[side] === "right" ? <Badge tone="approved" icon={<CheckCircle2 aria-hidden />}>Right</Badge> : <Badge tone="rejected" icon={<CircleSlash aria-hidden />}>Wrong</Badge>;
}

/**
 * The rate, the lowest rate the evidence supports, and the company's bar, on one line. The solid part is what the evidence
 * supports; the lighter part above it is what was seen but not yet proven. The dashed line is the bar.
 */
export function RateMeter({ verdict, className, compact }: { verdict: Pick<Verdict, "rate" | "lower" | "bar" | "graded" | "verdict">; className?: string; compact?: boolean }) {
  const lo = Math.min(0.9, Math.floor((Math.min(verdict.lower, verdict.bar) - 0.02) * 50) / 50);
  const at = (x: number) => `${Math.max(0, Math.min(1, (x - lo) / (1 - lo))) * 100}%`;
  const go = verdict.verdict === "go";
  const label = `Right ${pct(verdict.rate)} of the time. The evidence supports at least ${pct(verdict.lower)}. The bar is ${pct(verdict.bar, 0)}.`;
  return (
    <Tooltip content={label}>
      <div role="img" aria-label={label} className={cn("relative w-full", compact ? "h-6" : "h-9", className)}>
        <div className={cn("absolute inset-x-0 rounded-full bg-sunken", compact ? "top-2 h-2" : "top-2.5 h-2.5")} />
        {verdict.graded > 0 && (
          <>
            <div className={cn("absolute left-0 rounded-full", go ? "bg-approved-solid/35" : "bg-ink/15", compact ? "top-2 h-2" : "top-2.5 h-2.5")} style={{ width: at(verdict.rate) }} />
            <div className={cn("absolute left-0 rounded-full", go ? "bg-approved-solid" : "bg-ink-secondary", compact ? "top-2 h-2" : "top-2.5 h-2.5")} style={{ width: at(verdict.lower) }} />
          </>
        )}
        <div className={cn("absolute border-l border-dashed border-accent", compact ? "top-0 h-6" : "top-0 h-7")} style={{ left: at(verdict.bar) }} />
        {!compact && (
          <>
            <span className={cn("absolute top-6 whitespace-nowrap text-micro text-accent", (1 - verdict.bar) / (1 - lo) < 0.06 ? "-translate-x-full" : "-translate-x-1/2")} style={{ left: at(verdict.bar) }}>
              bar {pct(verdict.bar, 0)}
            </span>
            {/* An end label gives way when the bar's own label would sit on it. */}
            {(verdict.bar - lo) / (1 - lo) > 0.12 && <span className="absolute left-0 top-6 text-micro text-ink-tertiary">{pct(lo, 0)}</span>}
            {(1 - verdict.bar) / (1 - lo) > 0.12 && <span className="absolute right-0 top-6 text-micro text-ink-tertiary">100%</span>}
          </>
        )}
      </div>
    </Tooltip>
  );
}

/** A kit button that goes somewhere. */
export function LinkButton({ href, icon, variant, children }: { href: string; icon?: React.ReactNode; variant?: "primary" | "outline" | "soft" | "ghost"; children: React.ReactNode }) {
  return (
    <Button asChild variant={variant}>
      <Link href={href}>
        {icon}
        {children}
      </Link>
    </Button>
  );
}
