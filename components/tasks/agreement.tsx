"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/format";
import { pct, type Verdict } from "@/lib/tasks";

/**
 * Your team beside the agent, on the same scored cases, against what really happened: the four ways a case can come
 * out. The question every buyer asks first, answered in one block. Each cell opens its cases.
 */
export type Agreement = { bothRight: number; agentCaught: number; agentMissed: number; bothWrong: number; scored: number };

export function agreementOf(v: Pick<Verdict, "graded" | "aiRight" | "teamRight" | "aiCaughtTeam">): Agreement {
  const bothRight = v.aiRight - v.aiCaughtTeam;
  const agentMissed = v.teamRight - bothRight;
  return { bothRight, agentCaught: v.aiCaughtTeam, agentMissed, bothWrong: Math.max(0, v.graded - bothRight - v.aiCaughtTeam - agentMissed), scored: v.graded };
}

export function sumAgreement(xs: Agreement[]): Agreement {
  return xs.reduce((a, b) => ({ bothRight: a.bothRight + b.bothRight, agentCaught: a.agentCaught + b.agentCaught, agentMissed: a.agentMissed + b.agentMissed, bothWrong: a.bothWrong + b.bothWrong, scored: a.scored + b.scored }), { bothRight: 0, agentCaught: 0, agentMissed: 0, bothWrong: 0, scored: 0 });
}

function Cell({ n, of, title, line, tone, href }: { n: number; of: number; title: string; line: string; tone: "good" | "win" | "bad" | "muted"; href: string }) {
  return (
    <Link href={href} className="focus-ring group flex flex-col gap-1 bg-panel px-4 py-3 hover:bg-hover">
      <span className="flex items-center gap-2 text-small text-ink-secondary">
        <span aria-hidden className={cn("size-2 rounded-[2px]", tone === "good" ? "bg-approved-solid/70" : tone === "win" ? "bg-accent" : tone === "bad" ? "bg-rejected-solid" : "bg-ink-tertiary")} />
        {title}
      </span>
      <span className="flex items-baseline gap-2">
        <span className="tabular text-[20px] font-medium leading-7 tracking-[-0.015em] text-ink">{formatCount(n)}</span>
        <span className="tabular text-small text-ink-tertiary">{of ? pct(n / of) : ""}</span>
      </span>
      <span className="text-small text-ink-tertiary group-hover:text-ink-secondary">{line}</span>
    </Link>
  );
}

export function AgreementGrid({ a, taskId, className }: { a: Agreement; taskId?: string; className?: string }) {
  const q = (result: string) => `/cases?show=${result}${taskId ? `&task=${taskId}` : ""}`;
  return (
    <div className={cn("overflow-hidden rounded-card border border-border", className)}>
      <div className="grid grid-cols-[88px_minmax(0,1fr)_minmax(0,1fr)] bg-border text-small max-md:grid-cols-[72px_minmax(0,1fr)_minmax(0,1fr)]" style={{ gap: 1 }}>
        <span className="bg-section" />
        <span className="bg-section px-4 py-2 font-medium text-ink-secondary">Agent right</span>
        <span className="bg-section px-4 py-2 font-medium text-ink-secondary">Agent wrong</span>
        <span className="flex items-center bg-section px-3 font-medium text-ink-secondary">Team right</span>
        <Cell n={a.bothRight} of={a.scored} title="Both right" line="The agent did what your team did." tone="good" href={q("both_right")} />
        <Cell n={a.agentMissed} of={a.scored} title="Agent missed" line="Your team was right; the agent was not." tone="bad" href={q("agent_missed")} />
        <span className="flex items-center bg-section px-3 font-medium text-ink-secondary">Team wrong</span>
        <Cell n={a.agentCaught} of={a.scored} title="Agent caught it" line="The agent was right where your team was not." tone="win" href={q("agent_caught")} />
        <Cell n={a.bothWrong} of={a.scored} title="Both wrong" line="Neither matched what really happened." tone="muted" href={q("both_wrong")} />
      </div>
    </div>
  );
}
