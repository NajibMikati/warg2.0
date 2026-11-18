"use client";

import { ArrowRight, Download } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Fragment, memo } from "react";
import { IconButton, InlineState, LineChart, Tooltip } from "@/components/ui";
import { PageHeader, PageLoading } from "@/components/shell/page-header";
import { useLive } from "@/components/live/live-provider";
import { getWorkspace } from "@/lib/workspace";
import { cn } from "@/lib/cn";
import { formatCount, formatShortDate } from "@/lib/format";
import { demoTrend, pct, stepLabel, verdictSentence, type CaseView } from "@/lib/tasks";
import { exportVerdictPdf } from "./verdict-pdf";
import { AutonomyProperty, HoldsList } from "./ladder";
import { ConnectPanel } from "./connect";
import { LatestRun, LearnedView, RunsList } from "./runs";
import { AgreementGrid, agreementOf } from "./agreement";
import { useLadder } from "./use-ladder";
import { ColumnHeads, Crumbs, GroupHeader, KeyFigures, PropertiesPanel, Property, PropertyGroup, QuietLink, ResultDot, resultOf, RESULT_WORDS, SectionTitle, StatusGlyph, statusWord, ViewTab, type ResultKind } from "./bits";
import { useTask } from "./use-tasks";

export const ORDER: ResultKind[] = ["ai_wrong", "team_wrong", "right", "open"];

/**
 * Cases as a dense list, shared by a workflow's page and the Cases page: one grid for heads and rows, the result as a dot
 * and a word, grouped by result when asked, agent errors first.
 */
export function CaseRows({ cases, showTask, selected, grouped, totals }: { cases: CaseView[]; showTask?: (id: string) => string; selected?: string | null; grouped?: boolean; totals?: Map<ResultKind, number> }) {
  const cols = showTask
    ? "grid-cols-[96px_minmax(0,1fr)_160px_120px_150px_64px] max-lg:grid-cols-[96px_minmax(0,1fr)_120px_64px]"
    : "grid-cols-[96px_minmax(0,1fr)_120px_150px_64px] max-lg:grid-cols-[96px_minmax(0,1fr)_120px_64px]";
  const counts = new Map<ResultKind, number>();
  for (const c of cases) counts.set(resultOf(c.grade), (counts.get(resultOf(c.grade)) ?? 0) + 1);
  return (
    <div role="table" aria-label="Cases" className="min-w-0">
      <ColumnHeads cols={cols}>
        <span role="columnheader">Case</span>
        <span role="columnheader">Subject</span>
        {showTask && <span role="columnheader" className="max-lg:hidden">Workflow</span>}
        <span role="columnheader">Result</span>
        <span role="columnheader" className="max-lg:hidden">Outcome</span>
        <span role="columnheader" className="text-right">Opened</span>
      </ColumnHeads>
      {cases.map((c, i) => {
        const kind = resultOf(c.grade);
        const head = grouped && (i === 0 || resultOf(cases[i - 1]!.grade) !== kind);
        return (
          <Fragment key={c.id}>
            {head && <div role="row"><GroupHeader label={RESULT_WORDS[kind]} count={(totals ?? counts).get(kind) ?? 0} /></div>}
            <CaseRow c={c} cols={cols} task={showTask ? showTask(c.taskId) : undefined} selected={selected === c.id} />
          </Fragment>
        );
      })}
    </div>
  );
}

/** One row. Memoized, so moving the selection with J and K re-renders two rows, not every row. */
const CaseRow = memo(function CaseRow({ c, cols, task, selected }: { c: CaseView; cols: string; task?: string; selected: boolean }) {
  const kind = resultOf(c.grade);
  return (
    <div role="row" data-row={c.id} className={cn("relative grid h-9 items-center gap-4 border-b border-border px-5 text-body hover:bg-hover max-md:px-4", cols, selected && "bg-selected hover:bg-selected")}>
      <span role="cell" className="flex min-w-0 items-center gap-2">
        <Link href={`/cases/${c.id}`} className="focus-ring tabular truncate rounded-tiny text-ink-tertiary after:absolute after:inset-0">{c.ref}</Link>
      </span>
      <span role="cell" className="truncate text-ink">{c.title ?? c.ref}</span>
      {task !== undefined && <span role="cell" className="truncate text-ink-secondary max-lg:hidden">{task}</span>}
      <span role="cell" className={cn("flex min-w-0 items-center gap-2", kind === "open" ? "text-ink-tertiary" : "text-ink-secondary")}>
        <ResultDot kind={kind} />
        <span className="truncate">{c.grade.status === "graded" && c.grade.ai === "wrong" && c.grade.where ? stepLabel(c.grade.where) : RESULT_WORDS[kind]}</span>
      </span>
      <span role="cell" className={cn("truncate max-lg:hidden", c.outcome?.changed ? "text-ink" : "text-ink-tertiary")}>
        {c.outcome?.changed ? "Changed after closing" : c.outcome ? "As first decided" : "Waiting"}
      </span>
      <span role="cell" className="tabular text-right text-ink-tertiary">{c.openedAt ? formatShortDate(c.openedAt) : ""}</span>
    </div>
  );
});

type View = "overview" | "runs" | "cases" | "waiting" | "learned";

/**
 * One workflow, laid out like a Linear project: views in the top bar, the verdict and its evidence in the main column,
 * the workflow's facts, autonomy and connection in the panel on the right. Every figure comes from the engine.
 */
export function TaskDetail({ id }: { id: string }) {
  const { data, error } = useTask(id);
  if (error) return <><PageHeader title="Workflow" /><InlineState className="px-4 py-12" title="This workflow did not load." description="Check your connection and reload the page." /></>;
  if (data === undefined) return <PageLoading title="Workflow" />;
  if (data === null) return <><PageHeader title="Workflow" /><InlineState className="px-4 py-12" title="No such workflow." description={<Link href="/tasks" className="underline">Every workflow</Link>} /></>;
  return <Workflow task={data.task} cases={data.cases} />;
}

function Workflow({ task: t, cases }: { task: NonNullable<ReturnType<typeof useTask>["data"]>["task"]; cases: CaseView[] }) {
  const live = useLive();
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const view = (["runs", "cases", "waiting", "learned"].includes(params.get("view") ?? "") ? params.get("view") : "overview") as View;
  const go = (v: View) => router.replace(v === "overview" ? path : `${path}?view=${v}`, { scroll: false });
  const waiting = useLadder(t).holds.filter((h) => h.status === "pending").length;
  const v = t.verdict;
  const trend = live ? [] : demoTrend(t.id);
  const cleared = trend.findIndex((w) => w.lower >= v.bar);
  const sorted = [...cases].sort((a, b) => ORDER.indexOf(resultOf(a.grade)) - ORDER.indexOf(resultOf(b.grade)));
  const aiErrors = Math.max(1, v.graded - v.aiRight);
  return (
    <>
      <Crumbs
        trail={[{ label: "Workflows", href: "/tasks" }, { label: t.name, icon: <StatusGlyph verdict={v} /> }]}
        views={
          <>
            <ViewTab active={view === "overview"} onClick={() => go("overview")}>Overview</ViewTab>
            <ViewTab active={view === "runs"} onClick={() => go("runs")}>Runs</ViewTab>
            <ViewTab active={view === "cases"} onClick={() => go("cases")} count={cases.length}>Cases</ViewTab>
            <ViewTab active={view === "waiting"} onClick={() => go("waiting")} count={waiting}>Waiting</ViewTab>
            <ViewTab active={view === "learned"} onClick={() => go("learned")}>Learned</ViewTab>
          </>
        }
        actions={
          <Tooltip content="Export the report">
            <IconButton label="Export the report" variant="ghost" onClick={() => void exportVerdictPdf([t], getWorkspace().name, `warg-report-${t.id}.pdf`)}><Download /></IconButton>
          </Tooltip>
        }
      />
      <div className="flex min-h-0 flex-1 max-xl:flex-col max-xl:overflow-y-auto">
        <div className="min-w-0 flex-1 overflow-y-auto max-xl:overflow-visible">
          {view === "cases" && <CaseRows cases={sorted} grouped />}
          {view === "waiting" && <HoldsList task={t} />}
          {view === "runs" && <RunsList task={t} />}
          {view === "learned" && <LearnedView task={t} />}
          {view === "overview" && (
            <div className="mx-auto flex max-w-[880px] flex-col gap-8 px-8 pb-12 pt-8 max-md:px-4">
              <header>
                <h1 className="text-[22px] font-semibold leading-8 tracking-[-0.02em] text-ink">{t.name}</h1>
                <p className="mt-1.5 max-w-[68ch] text-body text-ink-secondary">{verdictSentence(t)}</p>
              </header>
              <KeyFigures
                items={[
                  { label: "Proven accuracy", value: v.graded ? <>{pct(v.lower)}<span className="text-ink-tertiary"> / {pct(v.bar, 0)}</span></> : "None", hint: "The lowest accuracy the evidence supports at 95% confidence. It rises as more cases are scored, so the same rate on more cases is a stronger result." },
                  { label: "Accuracy", value: v.graded ? pct(v.rate) : "None" },
                  { label: "Team accuracy", value: v.graded ? pct(v.teamRate) : "None" },
                  { label: "Team errors found", value: formatCount(v.aiCaughtTeam) },
                ]}
              />
              <section>
                <SectionTitle aside="On the same scored cases, against the same outcome">Your team beside the agent</SectionTitle>
                <AgreementGrid a={agreementOf(v)} taskId={t.id} />
              </section>
              <LatestRun task={t} onOpen={() => {}} />
              {waiting > 0 && (
                <button type="button" onClick={() => go("waiting")} className="focus-ring -my-2 flex h-10 items-center gap-3 rounded-card border border-border px-4 text-left text-body hover:bg-hover">
                  <span className="size-2 rounded-full bg-waiting-solid" aria-hidden />
                  <span className="flex-1 text-ink"><span className="tabular font-medium">{formatCount(waiting)}</span> {waiting === 1 ? "action is" : "actions are"} waiting for a person</span>
                  <ArrowRight className="size-4 text-ink-tertiary" aria-hidden />
                </button>
              )}
              <section>
                <SectionTitle aside="The first step where a scored field went wrong">Where the agent fails</SectionTitle>
                {v.failures.length ? (
                  <ul className="overflow-hidden rounded-card border border-border">
                    {v.failures.map((f) => (
                      <li key={f.where} className="relative grid h-9 grid-cols-[minmax(0,200px)_minmax(0,1fr)_120px] items-center gap-4 border-b border-border px-4 text-body last:border-b-0 hover:bg-hover">
                        <Link href={`/cases?task=${t.id}&where=${encodeURIComponent(f.where)}`} className="focus-ring truncate rounded-tiny text-ink after:absolute after:inset-0">{stepLabel(f.where)}</Link>
                        <span aria-hidden className="h-1 rounded-full bg-sunken"><span className="block h-full rounded-full bg-rejected-solid/80" style={{ width: `${(f.cases / aiErrors) * 100}%` }} /></span>
                        <span className="tabular text-right text-ink-secondary">{formatCount(f.cases)} {f.cases === 1 ? "case" : "cases"} <span className="text-ink-tertiary">{pct(f.cases / aiErrors, 0)}</span></span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-body text-ink-tertiary">No errors yet. Every scored case matched the real outcome.</p>
                )}
              </section>
              {trend.length > 1 && (
                <section>
                  <SectionTitle aside={cleared >= 0 ? `Reached the target in the week of ${formatShortDate(`${trend[cleared]!.week}T12:00:00Z`)}` : undefined}>Proven accuracy by week</SectionTitle>
                  <div className="rounded-card border border-border px-4 pb-2 pt-4">
                    <LineChart
                      label={`Proven accuracy for ${t.name}, by week`}
                      values={trend.map((w) => w.lower)}
                      labels={trend.map((w) => formatShortDate(`${w.week}T12:00:00Z`))}
                      min={Math.min(0.9, Math.floor(Math.min(...trend.map((w) => w.lower)) * 50) / 50)}
                      max={1}
                      format={(x) => pct(x, 1)}
                      markers={cleared >= 0 ? [{ index: cleared, label: `reached the ${pct(v.bar, 0)} target` }] : []}
                      height={150}
                    />
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
        <PropertiesPanel>
          <PropertyGroup title="Properties">
            <Property label="Status"><StatusGlyph verdict={v} /><span>{statusWord(v)}</span></Property>
            <AutonomyProperty task={t} />
            <Property label="Target"><span className="tabular">{pct(v.bar, 0)} proven</span></Property>
            <Property label="Scored on"><span>{t.fields.map((f) => f.name.replace(/_/g, " ")).join(", ")}</span></Property>
            {t.agent && <Property label="Agent">{t.agentId ? <QuietLink href={`/agents/${t.agentId}`}>{t.agent}</QuietLink> : <span>{t.agent}</span>}</Property>}
            {t.reads && <Property label="Cases from"><span>{t.reads.cases}</span></Property>}
            {t.reads && <Property label="Outcomes from"><span>{t.reads.outcomes}</span></Property>}
          </PropertyGroup>
          <PropertyGroup title="Progress">
            <Property label="Scored"><span className="tabular">{formatCount(v.graded)}</span></Property>
            <Property label="Agent right"><span className="tabular">{formatCount(v.aiRight)}</span></Property>
            <Property label="Open"><span className="tabular">{formatCount(v.open)}</span></Property>
            <Property label="Still needed"><span className="tabular">{v.verdict === "go" ? "None" : v.needed == null ? "Fix the failures" : `${formatCount(v.needed)} cases`}</span></Property>
          </PropertyGroup>
          <ConnectPanel task={t} />
        </PropertiesPanel>
      </div>
    </>
  );
}
