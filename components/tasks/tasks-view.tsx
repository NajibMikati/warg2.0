"use client";

import { FileText, ListChecks, Search, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { memo, useCallback, useMemo, useRef, useState } from "react";
import { EmptyState, InlineState, Input, Kbd } from "@/components/ui";
import { PageHeader, PageLoading } from "@/components/shell/page-header";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/format";
import { pct, stepLabel, type TaskView } from "@/lib/tasks";
import { LinkButton } from "./verdict-bits";
import { levelWords } from "./ladder";
import { useAutonomy } from "./use-ladder";
import { ColumnHeads, GroupHeader, MiniMeter, StatusGlyph, SummaryLine, ViewTab } from "./bits";
import { useTasks } from "./use-tasks";
import { useRowKeys } from "./use-row-keys";

/** What to do next for a workflow, in a few words. */
export function nextStep(t: TaskView) {
  const v = t.verdict;
  if (!v.graded) return "Import past cases";
  if (v.verdict === "go") return "Ready to automate";
  if (v.needed === null) return `Fix ${stepLabel(v.failures[0]?.where ?? "failures").toLowerCase()}`;
  return `${formatCount(v.needed)} more cases`;
}

/** One grid for the heads and every row, so the columns line up exactly. */
const COLS = "grid-cols-[16px_minmax(0,1fr)_120px_96px_112px_88px_160px] max-xl:grid-cols-[16px_minmax(0,1fr)_120px_96px_88px] max-md:grid-cols-[16px_minmax(0,1fr)_72px]";

const TaskRow = memo(function TaskRow({ t, selected }: { t: TaskView; selected?: boolean }) {
  const v = t.verdict;
  const autonomy = useAutonomy(t);
  return (
    <li data-row={t.id} data-selected={selected || undefined} className={cn("relative grid h-10 items-center gap-4 border-b border-border px-5 text-body hover:bg-hover max-md:px-4", COLS, selected && "bg-selected hover:bg-selected")}>
      <StatusGlyph verdict={v} />
      <div className="flex min-w-0 items-baseline gap-2.5">
        <Link href={`/tasks/${t.id}`} className="focus-ring truncate rounded-tiny font-medium text-ink after:absolute after:inset-0">{t.name}</Link>
        {t.agent && <span className="truncate text-ink-tertiary max-md:hidden">{t.agent}</span>}
      </div>
      <span className={cn("truncate max-md:hidden", autonomy.level === "shadow" ? "text-ink-tertiary" : "text-ink")}>{levelWords(autonomy, t.fields)}</span>
      <span className="tabular text-right max-md:hidden">
        {v.graded ? pct(v.lower) : "None"}
        <span className="text-ink-tertiary"> / {pct(v.bar, 0)}</span>
      </span>
      <MiniMeter verdict={v} className="max-xl:hidden" />
      <span className="tabular text-right text-ink-secondary">{formatCount(v.graded)}</span>
      <span className="truncate text-right text-ink-secondary max-xl:hidden">{nextStep(t)}</span>
    </li>
  );
});

const GROUPS = [
  { key: "go", label: "Ready", test: (t: TaskView) => t.verdict.graded > 0 && t.verdict.verdict === "go" },
  { key: "not_yet", label: "Not ready", test: (t: TaskView) => t.verdict.graded > 0 && t.verdict.verdict !== "go" },
  { key: "none", label: "No cases yet", test: (t: TaskView) => !t.verdict.graded },
] as const;

/**
 * Warg's home: every workflow being tested, whether its agent is proven, and how far it may act. One bar, one line of
 * totals, then the list under column heads, grouped by status.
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
  const icon = <ListChecks aria-hidden strokeWidth={1.75} />;
  if (error) return <><PageHeader title="Workflows" icon={icon} /><InlineState className="px-4 py-12" title="Workflows did not load." description="Check your connection and reload the page." /></>;
  if (!tasks) return <PageLoading title="Workflows" />;
  const go = tasks.filter((t) => t.verdict.verdict === "go").length;
  const graded = tasks.reduce((n, t) => n + t.verdict.graded, 0);
  const caught = tasks.reduce((n, t) => n + t.verdict.aiCaughtTeam, 0);
  const open_ = tasks.reduce((n, t) => n + t.verdict.open, 0);
  const actions = (
    <>
      <LinkButton href="/reports" variant="ghost" icon={<FileText />}>Report</LinkButton>
      <LinkButton href="/past-cases" variant="primary" icon={<Upload />}>Import cases</LinkButton>
    </>
  );
  if (!tasks.length)
    return (
      <>
        <PageHeader title="Workflows" icon={icon} />
        <EmptyState
          headline="See which workflows are ready to automate."
          description="Start with last month's closed cases. Warg runs your agent on them, scores every decision against real outcomes, and reports which workflows are ready. Nothing reaches a customer or a live system."
          action={<LinkButton href="/past-cases" variant="primary" icon={<Upload />}>Import past cases</LinkButton>}
        />
      </>
    );
  const groups = GROUPS.map((g) => ({ ...g, rows: shown.filter(g.test) })).filter((g) => g.rows.length);
  return (
    <>
      <PageHeader
        title="Workflows"
        icon={icon}
        views={
          <>
            <ViewTab active={show === "all"} onClick={() => setShow("all")} count={tasks.length}>All</ViewTab>
            <ViewTab active={show === "go"} onClick={() => setShow("go")} count={go}>Ready</ViewTab>
            <ViewTab active={show === "not_yet"} onClick={() => setShow("not_yet")} count={tasks.length - go}>Not ready</ViewTab>
          </>
        }
        actions={
          <>
            <Input ref={search} size="sm" icon={<Search />} aria-label="Find a workflow" placeholder="Find" className="w-44 max-lg:hidden" value={q} onChange={(e) => setQ(e.target.value)} end={<Kbd>/</Kbd>} />
            {actions}
          </>
        }
      />
      <SummaryLine
        items={[
          { value: `${go} of ${tasks.length}`, label: "ready to automate", hint: "Ready means proven accuracy, the lowest rate the evidence supports, meets the target you set. The observed average alone is not enough." },
          { value: formatCount(graded), label: "cases scored" },
          { value: formatCount(caught), label: "team errors found", hint: "Cases where the team's decision was later reversed or reopened and the agent's was correct. Reports describe cases and teams, never individuals." },
          { value: formatCount(open_), label: "awaiting an outcome" },
        ]}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <ColumnHeads cols={COLS}>
          <span />
          <span>Workflow</span>
          <span>Autonomy</span>
          <span className="text-right">Proven / target</span>
          <span className="max-xl:hidden" />
          <span className="text-right">Cases</span>
          <span className="text-right max-xl:hidden">Next</span>
        </ColumnHeads>
        <section aria-label="Every workflow" data-tour="workflows">
          {groups.length ? (
            groups.map((g) => (
              <div key={g.key}>
                <GroupHeader label={g.label} count={g.rows.length} />
                <ul>{g.rows.map((t) => <TaskRow key={t.id} t={t} selected={selected === t.id} />)}</ul>
              </div>
            ))
          ) : (
            <InlineState className="py-10" title="No workflow matches." description="Try another name or view." />
          )}
        </section>
        <p className="flex items-center gap-1.5 px-5 py-3 text-small text-ink-tertiary max-md:hidden">
          <Kbd>J</Kbd><Kbd>K</Kbd> to move, <Kbd>Enter</Kbd> to open, <Kbd>/</Kbd> to find.
        </p>
      </div>
    </>
  );
}
