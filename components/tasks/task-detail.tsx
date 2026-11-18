"use client";

import { CheckCircle2, Clock3, Download, History, Scale, ShieldCheck, Users } from "lucide-react";
import Link from "next/link";
import { Badge, Banner, Button, InlineState, LineChart, MetricCard, Table, TBody, Td, Th, THead, Tr, VDivider } from "@/components/ui";
import { DetailHeader, PageHeader, PageLoading } from "@/components/shell/page-header";
import { useLive } from "@/components/live/live-provider";
import { getWorkspace } from "@/lib/data";
import { formatCount, formatShortDate } from "@/lib/format";
import { demoTrend, pct, stepLabel, verdictSentence, type CaseView } from "@/lib/tasks";
import { RateMeter, SideBadge, VerdictBadge } from "./verdict-bits";
import { exportVerdictPdf } from "./verdict-pdf";
import { useTask } from "./use-tasks";

const PERCENT = { style: "percent", maximumFractionDigits: 1 } as const;

/** A row of cases, shared by the task page and the Cases page. */
export function CaseRows({ cases, showTask, selected }: { cases: CaseView[]; showTask?: (id: string) => string; selected?: string | null }) {
  return (
    <div className="overflow-x-auto">
      <Table className="min-w-180">
        <THead>
          <tr>
            <Th>Case</Th>
            {showTask && <Th>Workflow</Th>}
            <Th>From</Th>
            <Th>Team</Th>
            <Th>Agent</Th>
            <Th>Outcome</Th>
            <Th align="right">Opened</Th>
          </tr>
        </THead>
        <TBody>
          {cases.map((c) => (
            <Tr key={c.id} interactive selected={selected === c.id} data-row={c.id} className="relative">
              <Td>
                <Link href={`/cases/${c.id}`} className="focus-ring flex min-w-0 flex-col rounded-tiny after:absolute after:inset-0">
                  <span className="tabular font-medium text-ink">{c.ref}</span>
                  {c.title && <span className="truncate text-small text-ink-secondary">{c.title}</span>}
                </Link>
              </Td>
              {showTask && <Td className="text-ink-secondary">{showTask(c.taskId)}</Td>}
              <Td>
                <Badge tone={c.source === "live" ? "accent" : "neutral"}>{c.source === "live" ? "Live, in shadow" : "Past case"}</Badge>
              </Td>
              <Td><SideBadge grade={c.grade} side="team" /></Td>
              <Td><SideBadge grade={c.grade} side="ai" /></Td>
              <Td className="text-small text-ink-secondary">{c.outcome?.changed ? <Badge tone="reversed" icon={<History aria-hidden />}>Changed after closing</Badge> : c.outcome ? "As first decided" : "Waiting"}</Td>
              <Td align="right" className="text-small text-ink-secondary">{c.openedAt ? formatShortDate(c.openedAt) : ""}</Td>
            </Tr>
          ))}
        </TBody>
      </Table>
    </div>
  );
}

/**
 * One task's verdict: go, or not yet with what it would take. Every figure is computed by the engine from the cases below
 * it, and a reopened case changes them at once.
 */
export function TaskDetail({ id }: { id: string }) {
  const live = useLive();
  const { data, error } = useTask(id);
  if (error) return <><PageHeader title="Workflow" /><InlineState className="px-4 py-12" title="This workflow did not load." description="Check your connection and reload the page." /></>;
  if (data === undefined) return <PageLoading title="Workflow" />;
  if (data === null) return <><PageHeader title="Workflow" /><InlineState className="px-4 py-12" title="No such workflow." description={<Link href="/tasks" className="underline">Every workflow</Link>} /></>;
  const { task: t, cases } = data;
  const v = t.verdict;
  const trend = live ? [] : demoTrend(t.id);
  const cleared = trend.findIndex((w) => w.lower >= v.bar);
  const recent = cases.slice(0, 25);
  const disagreements = cases.filter((c) => c.grade.status === "graded" && (c.grade.ai === "wrong" || c.grade.team === "wrong"));
  const go = v.verdict === "go";
  return (
    <>
      <DetailHeader
        backHref="/tasks"
        backLabel="Every workflow"
        title={t.name}
        chips={<VerdictBadge verdict={v} />}
        meta={
          <>
            {t.agent && <span>{t.agent}</span>}
            {t.agent && <VDivider />}
            <span>Target {pct(v.bar, 0)}</span>
            <VDivider />
            <span>Scored on {t.fields.map((f) => f.name).join(", ")}</span>
            {t.reads && (
              <>
                <VDivider />
                <span>Outcomes from {t.reads.outcomes}</span>
              </>
            )}
          </>
        }
        actions={<Button icon={<Download />} onClick={() => void exportVerdictPdf([t], getWorkspace().name, `warg-report-${t.id}.pdf`)}>Export report</Button>}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Banner tone={go ? "approved" : "waiting"} bleed icon={go ? <CheckCircle2 aria-hidden /> : <Clock3 aria-hidden />}>
          <b className="font-medium">{go ? "Ready." : "Not ready."}</b> {verdictSentence(t)}
        </Banner>
        <div className="grid grid-cols-4 gap-4 bg-sunken px-8 py-6 max-xl:grid-cols-2 max-md:grid-cols-1 max-md:px-4">
          <MetricCard label="Accuracy" icon={<ShieldCheck />} value={v.graded ? v.rate : null} format={PERCENT} detail={<><b>{formatCount(v.aiRight)}</b> of {formatCount(v.graded)} cases</>} />
          <MetricCard label="Proven accuracy" icon={<Scale />} value={v.graded ? v.lower : null} format={PERCENT} detail={`target ${pct(v.bar, 0)}`} help="The lowest accuracy the evidence supports at 95% confidence. It rises as more cases are scored, so the same rate on more cases is a stronger result." />
          <MetricCard label="Team accuracy" icon={<Users />} value={v.graded ? v.teamRate : null} format={PERCENT} detail="scored on the same outcomes" />
          <MetricCard label="Team errors found" icon={<History />} value={v.aiCaughtTeam} detail={`${formatCount(v.open)} cases still open`} />
        </div>
        <section className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-8 px-8 py-6 max-xl:grid-cols-1 max-md:px-4">
          <div>
            <h2 className="mb-1 text-heading font-semibold text-ink">Accuracy against target</h2>
            <p className="mb-4 text-small text-ink-secondary">Solid shows proven accuracy. Light shows observed accuracy not yet proven by enough cases.</p>
            <RateMeter verdict={v} />
            {trend.length > 1 && (
              <div className="mt-10">
                <h3 className="mb-2 text-body font-medium text-ink">Proven accuracy by week</h3>
                <LineChart
                  label={`Proven accuracy for ${t.name}, by week`}
                  values={trend.map((w) => w.lower)}
                  labels={trend.map((w) => formatShortDate(`${w.week}T12:00:00Z`))}
                  min={Math.min(0.9, Math.floor(Math.min(...trend.map((w) => w.lower)) * 50) / 50)}
                  max={1}
                  format={(x) => pct(x, 1)}
                  markers={cleared >= 0 ? [{ index: cleared, label: `reached the ${pct(v.bar, 0)} target` }] : []}
                />
              </div>
            )}
          </div>
          <div>
            <h2 className="mb-3 text-heading font-semibold text-ink">Where the agent fails</h2>
            {v.failures.length ? (
              <ul className="flex flex-col divide-y divide-border rounded-card border border-border">
                {v.failures.map((f) => (
                  <li key={f.where} className="relative flex items-center justify-between gap-4 px-4 py-3 hover:bg-hover">
                    <Link href={`/cases?task=${t.id}&where=${encodeURIComponent(f.where)}`} className="focus-ring rounded-tiny text-body text-ink after:absolute after:inset-0">{stepLabel(f.where)}</Link>
                    <span className="tabular text-small text-ink-secondary">
                      {formatCount(f.cases)} {f.cases === 1 ? "case" : "cases"}, {pct(f.cases / Math.max(1, v.graded - v.aiRight), 0)} of its errors
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <InlineState className="rounded-card border border-border py-8" title="No errors yet." description="Every scored case matched the real outcome." />
            )}
            <p className="mt-3 text-small text-ink-secondary">
              The first step where the agent got a scored field wrong. Share this with the team that builds the agent.
            </p>
          </div>
        </section>
        {disagreements.length > 0 && (
          <section className="pb-2">
            <h2 className="px-8 pb-3 text-heading font-semibold text-ink max-md:px-4">Cases with errors</h2>
            <CaseRows cases={disagreements.slice(0, 25)} />
          </section>
        )}
        <section className="py-6">
          <h2 className="px-8 pb-3 text-heading font-semibold text-ink max-md:px-4">Latest cases</h2>
          {recent.length ? <CaseRows cases={recent} /> : <InlineState className="py-10" title="No cases yet." description={<Link href="/past-cases" className="underline">Import past cases</Link>} />}
        </section>
      </div>
    </>
  );
}
