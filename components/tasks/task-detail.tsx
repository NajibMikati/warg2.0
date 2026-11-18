"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import { Fragment, useState } from "react";
import { Button, FilterPill, InlineState, LineChart } from "@/components/ui";
import { PageHeader, PageLoading } from "@/components/shell/page-header";
import { cn } from "@/lib/cn";
import { useLive } from "@/components/live/live-provider";
import { getWorkspace } from "@/lib/data";
import { formatCount, formatShortDate } from "@/lib/format";
import { demoTrend, pct, stepLabel, verdictSentence, type CaseView } from "@/lib/tasks";
import { Crumbs, GroupHeader, PropertiesPanel, Property, PropertyGroup, QuietLink, ResultGlyph, SectionTitle, Stats, StatusGlyph, statusWord } from "./bits";
import { exportVerdictPdf } from "./verdict-pdf";
import { HoldsSection, LadderPanel } from "./ladder";
import { ConnectPanel } from "./connect";
import { useTask } from "./use-tasks";

/** Cases as a dense list, shared by a workflow's page and the Cases page. Results are glyphs, not pills. */
export function CaseRows({ cases, showTask, selected, group }: { cases: CaseView[]; showTask?: (id: string) => string; selected?: string | null; group?: (c: CaseView) => { key: string; label: string; count: number } }) {
  const cols = showTask ? "grid-cols-[7rem_minmax(0,1fr)_10rem_3.5rem_3.5rem_9rem_4.5rem]" : "grid-cols-[7rem_minmax(0,1fr)_3.5rem_3.5rem_9rem_4.5rem]";
  return (
    <div role="table" aria-label="Cases" className="min-w-0">
      <div role="row" className={cn("grid h-8 items-center gap-4 border-b border-border px-8 text-micro uppercase tracking-wide text-ink-tertiary max-md:hidden", cols)}>
        <span role="columnheader">Case</span>
        <span role="columnheader">Subject</span>
        {showTask && <span role="columnheader">Workflow</span>}
        <span role="columnheader" className="text-center">Team</span>
        <span role="columnheader" className="text-center">Agent</span>
        <span role="columnheader">Outcome</span>
        <span role="columnheader" className="text-right">Opened</span>
      </div>
      {cases.map((c, i) => (
        <Fragment key={c.id}>
        {group && (i === 0 || group(cases[i - 1]!).key !== group(c).key) && (
          <div role="row"><GroupHeader icon={<ResultGlyph grade={c.grade} side={group(c).key === "team_wrong" ? "team" : "ai"} />} label={group(c).label} count={group(c).count} /></div>
        )}
        <div
          role="row"
          data-row={c.id}
          className={cn("relative grid h-11 items-center gap-4 border-b border-border px-8 text-body hover:bg-hover max-md:grid-cols-[6rem_minmax(0,1fr)_3.5rem_3.5rem] max-md:px-4", cols, selected === c.id && "bg-selected hover:bg-selected")}
        >
          <span role="cell" className="flex items-center gap-2">
            <span aria-label={c.source === "live" ? "Live case" : "Past case"} title={c.source === "live" ? "Live, in shadow" : "Past case"} className={cn("size-1.5 shrink-0 rounded-full", c.source === "live" ? "bg-accent" : "bg-ink-tertiary/50")} />
            <Link href={`/cases/${c.id}`} className="focus-ring tabular truncate rounded-tiny text-small text-ink-secondary after:absolute after:inset-0">{c.ref}</Link>
          </span>
          <span role="cell" className="truncate text-ink">{c.title ?? c.ref}</span>
          {showTask && <span role="cell" className="truncate text-small text-ink-secondary max-md:hidden">{showTask(c.taskId)}</span>}
          <span role="cell" className="flex justify-center"><ResultGlyph grade={c.grade} side="team" /></span>
          <span role="cell" className="flex justify-center"><ResultGlyph grade={c.grade} side="ai" /></span>
          <span role="cell" className={cn("truncate text-small max-md:hidden", c.outcome?.changed ? "text-reversed-ink" : "text-ink-tertiary")}>
            {c.outcome?.changed ? "Changed after closing" : c.outcome ? "As first decided" : "Waiting"}
          </span>
          <span role="cell" className="tabular text-right text-small text-ink-tertiary max-md:hidden">{c.openedAt ? formatShortDate(c.openedAt) : ""}</span>
        </div>
        </Fragment>
      ))}
    </div>
  );
}

/**
 * One workflow, laid out like a Linear project: the verdict and its evidence in the main column, the workflow's facts in a
 * panel on the right. Every figure is computed by the engine from the cases below it, and a reopened case changes them.
 */
export function TaskDetail({ id }: { id: string }) {
  const live = useLive();
  const { data, error } = useTask(id);
  const [only, setOnly] = useState<"errors" | "all">("errors");
  if (error) return <><PageHeader title="Workflow" /><InlineState className="px-4 py-12" title="This workflow did not load." description="Check your connection and reload the page." /></>;
  if (data === undefined) return <PageLoading title="Workflow" />;
  if (data === null) return <><PageHeader title="Workflow" /><InlineState className="px-4 py-12" title="No such workflow." description={<Link href="/tasks" className="underline">Every workflow</Link>} /></>;
  const { task: t, cases } = data;
  const v = t.verdict;
  const trend = live ? [] : demoTrend(t.id);
  const cleared = trend.findIndex((w) => w.lower >= v.bar);
  const errors = cases.filter((c) => c.grade.status === "graded" && (c.grade.ai === "wrong" || c.grade.team === "wrong"));
  const list = (only === "errors" && errors.length ? errors : cases).slice(0, 50);
  const aiErrors = Math.max(1, v.graded - v.aiRight);
  return (
    <>
      <Crumbs
        trail={[{ label: "Workflows", href: "/tasks" }, { label: t.name, icon: <StatusGlyph verdict={v} size={12} /> }]}
        actions={<Button size="sm" variant="ghost" icon={<Download />} onClick={() => void exportVerdictPdf([t], getWorkspace().name, `warg-report-${t.id}.pdf`)}>Export report</Button>}
      />
      <div className="flex min-h-0 flex-1 max-xl:flex-col max-xl:overflow-y-auto">
        <div className="min-w-0 flex-1 overflow-y-auto max-xl:overflow-visible">
          <div className="px-8 pb-8 pt-8 max-md:px-4">
            <div className="flex items-center gap-3">
              <StatusGlyph verdict={v} size={20} />
              <h1 className="text-greeting text-ink">{t.name}</h1>
            </div>
            <p className="mt-2 max-w-3xl text-body text-ink-secondary">{verdictSentence(t)}</p>
            <Stats
              className="mt-6"
              items={[
                { label: "Accuracy", value: v.graded ? pct(v.rate) : "None" },
                { label: "Proven accuracy", value: v.graded ? <>{pct(v.lower)}<span className="text-ink-tertiary"> / {pct(v.bar, 0)}</span></> : "None", hint: "The lowest accuracy the evidence supports at 95% confidence. It rises as more cases are scored, so the same rate on more cases is a stronger result." },
                { label: "Team accuracy", value: v.graded ? pct(v.teamRate) : "None" },
                { label: "Team errors found", value: formatCount(v.aiCaughtTeam) },
              ]}
            />
          </div>
          <HoldsSection task={t} />
          <section className="border-t border-border px-8 py-6 max-md:px-4">
            <SectionTitle aside="The first step where a scored field went wrong">Where the agent fails</SectionTitle>
            {v.failures.length ? (
              <ul className="flex flex-col">
                {v.failures.map((f) => (
                  <li key={f.where} className="relative grid h-10 grid-cols-[minmax(0,12rem)_minmax(0,1fr)_8rem] items-center gap-4 rounded-control px-2 hover:bg-hover">
                    <Link href={`/cases?task=${t.id}&where=${encodeURIComponent(f.where)}`} className="focus-ring truncate rounded-tiny text-body text-ink after:absolute after:inset-0">{stepLabel(f.where)}</Link>
                    <span aria-hidden className="h-1.5 rounded-full bg-sunken"><span className="block h-full rounded-full bg-rejected-solid/70" style={{ width: `${(f.cases / aiErrors) * 100}%` }} /></span>
                    <span className="tabular text-right text-small text-ink-secondary">{formatCount(f.cases)} {f.cases === 1 ? "case" : "cases"}, {pct(f.cases / aiErrors, 0)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-body text-ink-tertiary">No errors yet. Every scored case matched the real outcome.</p>
            )}
          </section>
          {trend.length > 1 && (
            <section className="border-t border-border px-8 py-6 max-md:px-4">
              <SectionTitle aside={cleared >= 0 ? `Reached the target in the week of ${formatShortDate(`${trend[cleared]!.week}T12:00:00Z`)}` : undefined}>Proven accuracy by week</SectionTitle>
              <div className="max-w-2xl">
              <LineChart
                label={`Proven accuracy for ${t.name}, by week`}
                values={trend.map((w) => w.lower)}
                labels={trend.map((w) => formatShortDate(`${w.week}T12:00:00Z`))}
                min={Math.min(0.9, Math.floor(Math.min(...trend.map((w) => w.lower)) * 50) / 50)}
                max={1}
                format={(x) => pct(x, 1)}
                markers={cleared >= 0 ? [{ index: cleared, label: `reached the ${pct(v.bar, 0)} target` }] : []}
                height={160}
              />
              </div>
            </section>
          )}
          <section className="border-t border-border pt-4">
            <div className="flex items-center gap-2 px-8 pb-3 max-md:px-4">
              <h2 className="text-heading font-medium text-ink">Cases</h2>
              <span className="flex-1" />
              <FilterPill pressed={only === "errors"} onClick={() => setOnly("errors")} count={errors.length}>With errors</FilterPill>
              <FilterPill pressed={only === "all"} onClick={() => setOnly("all")} count={cases.length}>All</FilterPill>
            </div>
            {list.length ? <CaseRows cases={list} /> : <InlineState className="py-10" title="No cases yet." description={<Link href="/past-cases" className="underline">Import past cases</Link>} />}
            {cases.length > list.length && (
              <div className="px-8 py-4 max-md:px-4">
                <QuietLink href={`/cases?task=${t.id}`}>Every case in {t.name}</QuietLink>
              </div>
            )}
          </section>
        </div>
        <PropertiesPanel>
          <LadderPanel task={t} />
          <ConnectPanel task={t} />
          <PropertyGroup title="Properties">
            <Property label="Status"><StatusGlyph verdict={v} /><span>{statusWord(v)}</span></Property>
            <Property label="Target"><span className="tabular">{pct(v.bar, 0)} proven</span></Property>
            <Property label="Scored on"><span>{t.fields.map((f) => f.name.replace(/_/g, " ")).join(", ")}</span></Property>
            {t.agent && <Property label="Agent">{t.agentId ? <QuietLink href={`/agents/${t.agentId}`}>{t.agent}</QuietLink> : <span>{t.agent}</span>}</Property>}
            {t.reads && <Property label="Cases from"><span>{t.reads.cases}</span></Property>}
            {t.reads && <Property label="Outcomes from"><span>{t.reads.outcomes}</span></Property>}
          </PropertyGroup>
          <PropertyGroup title="Progress">
            <Property label="Scored"><span className="tabular">{formatCount(v.graded)} cases</span></Property>
            <Property label="Agent right"><span className="tabular">{formatCount(v.aiRight)}</span></Property>
            <Property label="Open"><span className="tabular">{formatCount(v.open)}</span></Property>
            <Property label="Still needed"><span className="tabular">{v.verdict === "go" ? "None" : v.needed == null ? "Fix the failures first" : `About ${formatCount(v.needed)} cases`}</span></Property>
          </PropertyGroup>
        </PropertiesPanel>
      </div>
    </>
  );
}
