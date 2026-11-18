"use client";

import { CheckCircle2, CircleCheck, Clock3, FileText, History, Search, ShieldCheck, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import { Badge, EmptyState, FilterPill, InlineState, Input, Kbd, MetricCard, PreviewRows, VDivider } from "@/components/ui";
import { PageHeader, PageLoading, Toolbar } from "@/components/shell/page-header";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/format";
import { pct, stepLabel, type TaskView } from "@/lib/tasks";
import { LinkButton, RateMeter, VerdictBadge } from "./verdict-bits";
import { useTasks } from "./use-tasks";
import { useRowKeys } from "./use-row-keys";

/** What to do next for a task, in a few words. */
export function nextStep(t: TaskView) {
  const v = t.verdict;
  if (!v.graded) return "Import past cases";
  if (v.verdict === "go") return "Ready to automate";
  if (v.needed === null) return v.failures[0] ? `Fix: ${stepLabel(v.failures[0].where).toLowerCase()}` : "Below target";
  return `About ${formatCount(v.needed)} more cases`;
}

function TaskRow({ t, selected }: { t: TaskView; selected?: boolean }) {
  const v = t.verdict;
  return (
    <li data-row={t.id} data-selected={selected || undefined} className={cn("group/card relative grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] items-center gap-6 rounded-card border bg-panel px-5 py-4 hover:border-border-strong max-lg:grid-cols-1 max-lg:gap-3", selected ? "border-accent" : "border-border")}>
      <div className="min-w-0">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <Link href={`/tasks/${t.id}`} className="focus-ring truncate rounded-tiny text-body font-medium text-ink after:absolute after:inset-0">
            {t.name}
          </Link>
          <VerdictBadge verdict={v} />
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-small text-ink-secondary">
          {t.agent && <span>{t.agent}</span>}
          {t.reads && (
            <>
              <VDivider />
              <span>
                Cases from {t.reads.cases}, outcomes from {t.reads.outcomes}
              </span>
            </>
          )}
        </div>
      </div>
      <div className="min-w-0">
        <RateMeter verdict={v} compact />
        <div className="mt-1 flex justify-between gap-3 text-small text-ink-secondary">
          <span className="tabular">
            <b className="font-medium text-ink">{v.graded ? pct(v.rate) : "None"}</b> accuracy, {v.graded ? pct(v.lower) : "0%"} proven
          </span>
          <span className="tabular">target {pct(v.bar, 0)}</span>
        </div>
      </div>
      <div className="flex min-w-44 flex-col items-end gap-0.5 text-right max-lg:items-start max-lg:text-left">
        <span className="tabular text-body text-ink">{formatCount(v.graded)} cases</span>
        <span className="text-small text-ink-secondary">{nextStep(t)}</span>
      </div>
    </li>
  );
}

/**
 * Warg 3.0's home: every recurring task being tested, and whether AI can take it over. One question per task, answered
 * with evidence: how often the AI was right on real cases, graded by what happened, and the lowest rate that supports.
 */
export function TasksView() {
  const { data: tasks, error } = useTasks();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [show, setShow] = useState<"all" | "go" | "not_yet">("all");
  const search = useRef<HTMLInputElement>(null);
  const shown = useMemo(() => (tasks ?? []).filter((t) => t.name.toLowerCase().includes(q.trim().toLowerCase()) && (show === "all" || t.verdict.verdict === show)), [tasks, q, show]);
  const open = useCallback((t: TaskView) => router.push(`/tasks/${t.id}`), [router]);
  const keys = useMemo(() => ({ search, rowId: (t: TaskView) => t.id }), []);
  const { selected } = useRowKeys(shown, open, keys);
  if (error) return <><PageHeader title="Workflows" /><InlineState className="px-4 py-12" title="Workflows did not load." description="Check your connection and reload the page." /></>;
  if (!tasks) return <PageLoading title="Workflows" />;
  const go = tasks.filter((t) => t.verdict.verdict === "go").length;
  const graded = tasks.reduce((n, t) => n + t.verdict.graded, 0);
  const caught = tasks.reduce((n, t) => n + t.verdict.aiCaughtTeam, 0);
  const open_ = tasks.reduce((n, t) => n + t.verdict.open, 0);
  const actions = (
    <>
      <LinkButton href="/reports" icon={<FileText />}>Report</LinkButton>
      <LinkButton href="/past-cases" variant="primary" icon={<Upload />}>Import past cases</LinkButton>
    </>
  );
  if (!tasks.length)
    return (
      <>
        <PageHeader title="Workflows" />
        <EmptyState
          headline="See which workflows are ready to automate."
          description="Start with last month's closed cases. Warg runs your agent on them, scores every decision against real outcomes, and reports which workflows are ready to automate. Nothing reaches a customer or a live system."
          action={<LinkButton href="/past-cases" variant="primary" icon={<Upload />}>Import past cases</LinkButton>}
          preview={
            <PreviewRows>
              {["Refund requests", "IT access requests", "Invoice matching", "Damage claims"].map((name, i) => (
                <div key={name} className="flex h-16 items-center gap-3 px-4">
                  <span className="text-body text-ink">{name}</span>
                  {i ? <Badge tone="waiting" icon={<Clock3 aria-hidden />}>Not ready</Badge> : <Badge tone="approved" icon={<CheckCircle2 aria-hidden />}>Ready</Badge>}
                </div>
              ))}
            </PreviewRows>
          }
        />
      </>
    );
  return (
    <>
      <PageHeader title="Workflows" count={tasks.length} actions={actions} />
      <Toolbar>
        <FilterPill pressed={show === "all"} onClick={() => setShow("all")}>All</FilterPill>
        <FilterPill icon={<CheckCircle2 />} pressed={show === "go"} onClick={() => setShow(show === "go" ? "all" : "go")} count={go}>Ready</FilterPill>
        <FilterPill icon={<Clock3 />} pressed={show === "not_yet"} onClick={() => setShow(show === "not_yet" ? "all" : "not_yet")} count={tasks.length - go}>Not ready</FilterPill>
        <div className="flex-1" />
        <Input ref={search} size="sm" icon={<Search />} aria-label="Find a workflow" placeholder="Find a workflow" className="w-60" value={q} onChange={(e) => setQ(e.target.value)} end={<Kbd>/</Kbd>} />
      </Toolbar>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="grid grid-cols-4 gap-4 bg-sunken px-8 py-6 max-xl:grid-cols-2 max-md:grid-cols-1 max-md:px-4">
          <MetricCard label="Ready to automate" icon={<CircleCheck />} value={go} detail={<>of <b>{tasks.length}</b> workflows meet their target</>} help="Ready means proven accuracy, the lowest rate the evidence supports, meets the target you set. The observed average alone is not enough." />
          <MetricCard label="Cases scored" icon={<ShieldCheck />} value={graded} detail="against real outcomes" />
          <MetricCard label="Team errors found" icon={<History />} value={caught} detail="where the agent was right" help="Cases where the team's decision was later reversed or reopened and the agent's was correct. Reports describe cases and teams, never individuals." />
          <MetricCard label="Open cases" icon={<Search />} value={open_} detail="awaiting an outcome" />
        </div>
        <section className="px-8 py-6 max-md:px-4" aria-label="Every workflow">
          {shown.length ? (
            <ul className="flex flex-col gap-2">{shown.map((t) => <TaskRow key={t.id} t={t} selected={selected === t.id} />)}</ul>
          ) : (
            <InlineState className="py-10" title="No workflow matches." description="Try another name or filter." />
          )}
          <p className="mt-4 flex flex-wrap items-center gap-2 text-small text-ink-secondary">
            <Badge>Never sent</Badge> Agent actions are captured and simulated. Nothing reaches a customer or a live system.
            <span className="flex-1" />
            <span className="flex items-center gap-1.5 max-md:hidden"><Kbd>J</Kbd><Kbd>K</Kbd> to move, <Kbd>Enter</Kbd> to open</span>
          </p>
        </section>
      </div>
    </>
  );
}
