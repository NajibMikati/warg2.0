"use client";

import { CheckCircle2, Clock3, FileText, Search, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import { Badge, EmptyState, FilterPill, InlineState, Input, Kbd, PreviewRows } from "@/components/ui";
import { PageHeader, PageLoading, Toolbar } from "@/components/shell/page-header";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/format";
import { stepLabel, type TaskView } from "@/lib/tasks";
import { LinkButton } from "./verdict-bits";
import { levelWords } from "./ladder";
import { useAutonomy } from "./use-ladder";
import { GroupHeader, MiniMeter, ProvenLine, Stats, StatusGlyph } from "./bits";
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
  const autonomy = useAutonomy(t);
  return (
    <li
      data-row={t.id}
      data-selected={selected || undefined}
      className={cn("relative grid h-12 grid-cols-[14px_minmax(0,1fr)_8rem_7rem_7.5rem_6rem_11rem] items-center gap-4 border-b border-border px-8 hover:bg-hover max-lg:grid-cols-[14px_minmax(0,1fr)_7rem] max-md:px-4", selected && "bg-selected hover:bg-selected")}
    >
      <StatusGlyph verdict={v} />
      <div className="flex min-w-0 items-baseline gap-3">
        <Link href={`/tasks/${t.id}`} className="focus-ring truncate rounded-tiny text-body font-medium text-ink after:absolute after:inset-0">
          {t.name}
        </Link>
        {t.agent && <span className="truncate text-small text-ink-tertiary max-md:hidden">{t.agent}</span>}
      </div>
      <MiniMeter verdict={v} className="max-lg:hidden" />
      <span className="text-right text-small max-lg:hidden"><ProvenLine verdict={v} /></span>
      <span className={cn("truncate text-small max-lg:hidden", autonomy.level === "shadow" ? "text-ink-tertiary" : "text-ink")}>{levelWords(autonomy, t.fields)}</span>
      <span className="tabular text-right text-small text-ink-secondary">{formatCount(v.graded)} cases</span>
      <span className="truncate text-right text-small text-ink-secondary max-lg:hidden">{nextStep(t)}</span>
    </li>
  );
}

const GROUPS = [
  { key: "go", label: "Ready", test: (t: TaskView) => t.verdict.graded > 0 && t.verdict.verdict === "go" },
  { key: "not_yet", label: "Not ready", test: (t: TaskView) => t.verdict.graded > 0 && t.verdict.verdict !== "go" },
  { key: "none", label: "No cases yet", test: (t: TaskView) => !t.verdict.graded },
] as const;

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
  // In the order the groups show them, so J and K walk the list as it reads.
  const shown = useMemo(() => {
    const match = (tasks ?? []).filter((t) => t.name.toLowerCase().includes(q.trim().toLowerCase()) && (show === "all" || t.verdict.verdict === show));
    return GROUPS.flatMap((g) => match.filter(g.test));
  }, [tasks, q, show]);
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
  const groups = GROUPS.map((g) => ({ ...g, rows: shown.filter(g.test) })).filter((g) => g.rows.length);
  return (
    <>
      <PageHeader title="Workflows" count={tasks.length} actions={actions} />
      <Toolbar>
        <FilterPill pressed={show === "all"} onClick={() => setShow("all")}>All</FilterPill>
        <FilterPill pressed={show === "go"} onClick={() => setShow(show === "go" ? "all" : "go")} count={go}>Ready</FilterPill>
        <FilterPill pressed={show === "not_yet"} onClick={() => setShow(show === "not_yet" ? "all" : "not_yet")} count={tasks.length - go}>Not ready</FilterPill>
        <div className="flex-1" />
        <Input ref={search} size="sm" icon={<Search />} aria-label="Find a workflow" placeholder="Find a workflow" className="w-60" value={q} onChange={(e) => setQ(e.target.value)} end={<Kbd>/</Kbd>} />
      </Toolbar>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Stats
          className="border-b border-border px-8 py-5 max-md:px-4"
          items={[
            { label: "Ready to automate", value: <>{go}<span className="text-ink-tertiary"> / {tasks.length}</span></>, hint: "Ready means proven accuracy, the lowest rate the evidence supports, meets the target you set. The observed average alone is not enough." },
            { label: "Cases scored", value: formatCount(graded) },
            { label: "Team errors found", value: formatCount(caught), hint: "Cases where the team's decision was later reversed or reopened and the agent's was correct. Reports describe cases and teams, never individuals." },
            { label: "Awaiting an outcome", value: formatCount(open_) },
          ]}
        />
        <section aria-label="Every workflow" data-tour="workflows">
          {groups.length ? (
            groups.map((g) => (
              <div key={g.key}>
                <GroupHeader icon={<StatusGlyph verdict={g.rows[0]!.verdict} size={12} />} label={g.label} count={g.rows.length} />
                <ul>{g.rows.map((t) => <TaskRow key={t.id} t={t} selected={selected === t.id} />)}</ul>
              </div>
            ))
          ) : (
            <InlineState className="py-10" title="No workflow matches." description="Try another name or filter." />
          )}
        </section>
        <p className="flex flex-wrap items-center gap-2 px-8 py-4 text-small text-ink-tertiary max-md:px-4">
          Warg never sends an action itself. In shadow, agent actions are captured and answered.
          <span className="flex-1" />
          <span className="flex items-center gap-1.5 max-md:hidden"><Kbd>J</Kbd><Kbd>K</Kbd> to move, <Kbd>Enter</Kbd> to open</span>
        </p>
      </div>
    </>
  );
}
