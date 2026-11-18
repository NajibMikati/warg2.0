"use client";

import { Activity, AlertTriangle, Clock, Coins, LayoutDashboard, ListChecks, ShieldCheck, Users, Workflow } from "lucide-react";
import { AgreementGrid } from "./agreement";
import Link from "next/link";
import { useEffect, useState } from "react";
import { InlineState } from "@/components/ui";
import { ChartCard, Lines, StackedBars, type Series } from "@/components/ui/charts";
import { PageHeader, PageLoading } from "@/components/shell/page-header";
import { useLive } from "@/components/live/live-provider";
import { formatCount } from "@/lib/format";
import { demoMetrics, pct, stepLabel, type Metrics, type TaskView } from "@/lib/tasks";
import { KeyFigures, StatusGlyph, ViewTab } from "./bits";
import { levelWords } from "./ladder";
import { useTasks } from "./use-tasks";
import { LinkButton } from "./verdict-bits";

const RANGES = [7, 30, 90] as const;
const SERIES = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)"];
const day = (iso: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
const secs = (ms: number | null) => (ms == null ? "None" : ms === 0 ? "0s" : ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(1)}s`);
const usd = (n: number | null, digits = 2) => (n == null ? "None" : n > 0 && n < 0.01 ? `$${n.toFixed(4)}` : `$${n.toFixed(digits)}`);

function useMetrics(days: number) {
  const live = useLive();
  const [state, setState] = useState<{ days: number; data?: Metrics; error: boolean }>({ days: 0, error: false });
  useEffect(() => {
    if (!live) return;
    let gone = false;
    fetch(`/v1/metrics?days=${days}`, { credentials: "same-origin" })
      .then(async (r) => (r.ok ? ((await r.json()) as Metrics) : Promise.reject(new Error(String(r.status)))))
      .then((data) => !gone && setState({ days, data, error: false }))
      .catch(() => !gone && setState({ days, error: true }));
    return () => {
      gone = true;
    };
  }, [live, days]);
  if (!live) return { data: demoMetrics(days), error: false };
  return state.days === days ? { data: state.data, error: state.error } : { data: undefined, error: false };
}

/** A rolling rate over the last `n` days, so a day with a handful of cases does not swing the line. */
function rolling(m: Metrics, id: string, n = 7) {
  return m.days.map((_, i) => {
    let right = 0;
    let scored = 0;
    for (let k = Math.max(0, i - n + 1); k <= i; k++) {
      const b = m.days[k]!.byWorkflow[id];
      right += b?.right ?? 0;
      scored += b?.scored ?? 0;
    }
    return scored >= 5 ? right / scored : null;
  });
}

/**
 * The program at a glance: how much work the agents did, how well, how fast and at what cost, across every workflow,
 * with the range in the bar. Braintrust's monitoring, read against real outcomes rather than model scores alone.
 */
export function Overview() {
  const [range, setRange] = useState<(typeof RANGES)[number]>(30);
  const { data: m, error } = useMetrics(range);
  const { data: tasks } = useTasks();
  const icon = <LayoutDashboard aria-hidden strokeWidth={1.75} />;
  if (error) return <><PageHeader title="Overview" icon={icon} /><InlineState className="px-4 py-12" title="The overview did not load." description="Check your connection and reload the page." /></>;
  if (!m || !tasks) return <PageLoading title="Overview" />;
  const labels = m.days.map((d) => day(d.date));
  const color = (id: string) => SERIES[Math.max(0, tasks.findIndex((t) => t.id === id)) % SERIES.length]!;
  const t = m.totals;
  const casesBy: Series[] = tasks.map((w) => ({ key: w.id, label: w.name, color: color(w.id), values: m.days.map((d) => d.byWorkflow[w.id]?.opened ?? 0) }));
  const accuracy: Series[] = tasks.map((w) => ({ key: w.id, label: w.name, color: color(w.id), values: rolling(m, w.id) }));
  const accVals = accuracy.flatMap((s) => s.values.filter((v): v is number => v != null));
  // Agent and team on the same scored cases, rolled over a week so a quiet day does not swing the line.
  const roll = (pick: (d: Metrics["days"][number]) => number) =>
    m.days.map((_, i) => {
      let n = 0;
      let k = 0;
      for (let j = Math.max(0, i - 6); j <= i; j++) {
        n += pick(m.days[j]!);
        k += m.days[j]!.scored;
      }
      return k >= 5 ? n / k : null;
    });
  const sideBySide: Series[] = [
    { key: "agent", label: "Agent", color: "var(--series-1)", values: roll((d) => d.aiRight) },
    { key: "team", label: "Team", color: "var(--series-2)", values: roll((d) => d.teamRight) },
  ];
  const sideVals = sideBySide.flatMap((s) => s.values.filter((v): v is number => v != null));
  const actions: Series[] = [
    { key: "captured", label: "Captured in shadow", color: "var(--series-1)", values: m.days.map((d) => d.captured) },
    { key: "held", label: "Held for a person", color: "var(--series-4)", values: m.days.map((d) => d.held) },
    { key: "allowed", label: "Allowed", color: "var(--series-3)", values: m.days.map((d) => d.allowed) },
  ];
  const sum = (s: Series) => s.values.reduce<number>((n, v) => n + (v ?? 0), 0);
  const ready = tasks.filter((w) => w.verdict.verdict === "go").length;
  return (
    <>
      <PageHeader
        title="Overview"
        icon={icon}
        views={RANGES.map((r) => <ViewTab key={r} active={range === r} onClick={() => setRange(r)}>{r} days</ViewTab>)}
        actions={<LinkButton href="/reports" variant="ghost">Report</LinkButton>}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-6 pb-10 pt-6 max-md:px-4">
          <KeyFigures
            data-tour="overview"
            className="grid-cols-6 max-xl:grid-cols-3 max-md:grid-cols-2"
            items={[
              { label: "Cases worked", value: formatCount(t.cases) },
              { label: "Agent accuracy", value: t.accuracy == null ? "None" : <>{pct(t.accuracy)}<span className="text-small text-ink-tertiary"> team {t.teamAccuracy == null ? "" : pct(t.teamAccuracy)}</span></>, hint: "On scored cases opened in the range, against the real outcome. The team's rate is on the same cases." },
              { label: "Ready to automate", value: <>{ready}<span className="text-ink-tertiary"> / {tasks.length}</span></>, hint: "Workflows whose proven accuracy meets their target, on all the evidence so far." },
              { label: "Team errors found", value: formatCount(t.teamErrorsFound), hint: "Cases the team got wrong and the agent got right." },
              { label: "Cost per case", value: usd(t.costPerCase, 3), hint: "Model spend on the agent's calls, divided by cases worked." },
              { label: "Time per case", value: <>{secs(t.p50)}<span className="text-small text-ink-tertiary"> p95 {secs(t.p95)}</span></>, hint: "From the agent's first step on a case to its last. Median, and 95th percentile." },
            ]}
          />
          <div className="grid grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] gap-4 max-xl:grid-cols-1">
            <section className="flex flex-col rounded-card border border-border bg-panel">
              <header className="flex h-10 items-center gap-2 px-4 text-body font-medium text-ink"><Users className="size-4 text-ink-secondary" aria-hidden />Your team beside the agent<span className="ml-auto text-small font-normal text-ink-tertiary">{formatCount(m.agreement.scored)} scored cases</span></header>
              <div className="px-4 pb-4">
                <AgreementGrid a={m.agreement} />
                <p className="mt-3 text-small text-ink-tertiary">Both sides worked the same cases and are scored against the same outcome, from the system of record or a person who reviewed it.</p>
              </div>
            </section>
            <ChartCard title="Agent and team accuracy" icon={<ShieldCheck />} aside="7-day rolling" legend={[{ label: "Agent", color: "var(--series-1)", value: t.accuracy == null ? "None" : pct(t.accuracy) }, { label: "Team", color: "var(--series-2)", value: t.teamAccuracy == null ? "None" : pct(t.teamAccuracy) }]}>
              <Lines label="Agent and team accuracy, seven-day rolling" labels={labels} series={sideBySide} min={sideVals.length ? Math.min(0.94, Math.floor(Math.min(...sideVals) * 50) / 50) : 0.9} max={1} format={(v) => pct(v, 0)} />
            </ChartCard>
          </div>
          <div className="grid grid-cols-3 gap-4 max-xl:grid-cols-2 max-md:grid-cols-1">
            <ChartCard title="Cases" icon={<Workflow />} legend={[...casesBy.map((s) => ({ label: s.label, color: s.color, value: formatCount(sum(s)) })), { label: "Total", value: formatCount(t.cases) }]}>
              <StackedBars label="Cases opened per day, by workflow" labels={labels} series={casesBy} />
            </ChartCard>
            <ChartCard title="Agent accuracy by workflow" icon={<Activity />} aside="7-day rolling" legend={accuracy.map((s) => {
              const w = m.workflows.find((x) => x.id === s.key);
              return { label: s.label, color: s.color, value: w?.accuracy == null ? "None" : pct(w.accuracy) };
            })}>
              <Lines label="Agent accuracy by workflow, seven-day rolling" labels={labels} series={accuracy} min={accVals.length ? Math.min(0.9, Math.floor(Math.min(...accVals) * 50) / 50) : 0.9} max={1} format={(v) => pct(v, 0)} />
            </ChartCard>
            <ChartCard title="Agent actions" icon={<ListChecks />} legend={actions.map((s) => ({ label: s.label, color: s.color, value: formatCount(sum(s)) }))}>
              <StackedBars label="Agent actions per day, by how Warg answered them" labels={labels} series={actions} />
            </ChartCard>
            <ChartCard title="Time per case" icon={<Clock />} legend={[{ label: "P50", color: "var(--series-1)", value: secs(t.p50) }, { label: "P95", color: "var(--series-2)", value: secs(t.p95) }]}>
              <Lines label="Time per case, median and 95th percentile, per day" labels={labels} series={[{ key: "p50", label: "P50", color: "var(--series-1)", values: m.days.map((d) => d.p50) }, { key: "p95", label: "P95", color: "var(--series-2)", values: m.days.map((d) => d.p95) }]} format={(v) => secs(v)} />
            </ChartCard>
            <ChartCard title="Model cost" icon={<Coins />} legend={[{ label: "Total", value: usd(t.cost) }, { label: "Tokens", value: formatCount(t.tokens) }, { label: "Model calls", value: formatCount(t.modelCalls) }]}>
              <StackedBars label="Model cost per day" labels={labels} series={[{ key: "cost", label: "Cost", color: "var(--series-1)", values: m.days.map((d) => d.cost) }]} format={(v) => usd(v)} />
            </ChartCard>
            <section className="rounded-card border border-border bg-panel">
              <header className="flex h-10 items-center gap-2 px-4 text-body font-medium text-ink"><AlertTriangle className="size-4 text-ink-secondary" aria-hidden />Where agents fail</header>
              {m.failures.length ? (
                <ul>
                  {m.failures.map((f) => {
                    const w = tasks.find((x) => x.id === f.taskId);
                    return (
                      <li key={`${f.taskId}-${f.step}`} className="relative flex h-9 items-center gap-3 border-t border-border px-4 text-body hover:bg-hover">
                        <span className="size-2 shrink-0 rounded-[2px]" style={{ background: color(f.taskId) }} aria-hidden />
                        <Link href={`/cases?task=${f.taskId}&where=${encodeURIComponent(f.step)}`} className="focus-ring min-w-0 flex-1 truncate rounded-tiny text-ink after:absolute after:inset-0">{stepLabel(f.step)} <span className="text-ink-tertiary">{w?.name}</span></Link>
                        <span className="tabular text-ink-secondary">{formatCount(f.cases)}</span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="border-t border-border px-4 py-6 text-body text-ink-tertiary">No errors in this range.</p>
              )}
            </section>
          </div>
          <WorkflowTable tasks={tasks} m={m} color={color} />
        </div>
      </div>
    </>
  );
}

function WorkflowTable({ tasks, m, color }: { tasks: TaskView[]; m: Metrics; color: (id: string) => string }) {
  return (
    <section className="overflow-x-auto rounded-card border border-border bg-panel">
      <table className="w-full min-w-[640px] border-separate border-spacing-0 text-body">
        <thead>
          <tr className="text-left text-small text-ink-tertiary">
            <th className="h-9 border-b border-border px-4 font-normal">Workflow</th>
            <th className="h-9 border-b border-border px-3 font-normal">Autonomy</th>
            <th className="h-9 border-b border-border px-3 text-right font-normal">Cases</th>
            <th className="h-9 border-b border-border px-3 text-right font-normal">Agent</th>
            <th className="h-9 border-b border-border px-3 text-right font-normal">Team</th>
            <th className="h-9 border-b border-border px-3 text-right font-normal">Proven / target</th>
            <th className="h-9 border-b border-border px-3 text-right font-normal">Cost / case</th>
            <th className="h-9 border-b border-border px-4 text-right font-normal">Time</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((t) => {
            const w = m.workflows.find((x) => x.id === t.id);
            return (
              <tr key={t.id} className="relative hover:bg-hover">
                <td className="h-10 border-b border-border px-4">
                  <span className="flex items-center gap-2">
                    <span className="size-2 shrink-0 rounded-[2px]" style={{ background: color(t.id) }} aria-hidden />
                    <StatusGlyph verdict={t.verdict} />
                    <Link href={`/tasks/${t.id}`} className="focus-ring truncate rounded-tiny font-medium text-ink after:absolute after:inset-0">{t.name}</Link>
                  </span>
                </td>
                <td className="h-10 border-b border-border px-3 text-ink-secondary">{levelWords(t.autonomy, t.fields)}</td>
                <td className="tabular h-10 border-b border-border px-3 text-right">{formatCount(w?.cases ?? 0)}</td>
                <td className="tabular h-10 border-b border-border px-3 text-right">{w?.accuracy == null ? "None" : pct(w.accuracy)}</td>
                <td className="tabular h-10 border-b border-border px-3 text-right text-ink-secondary">{w?.teamAccuracy == null ? "None" : pct(w.teamAccuracy)}</td>
                <td className="tabular h-10 border-b border-border px-3 text-right">{pct(t.verdict.lower)}<span className="text-ink-tertiary"> / {pct(t.verdict.bar, 0)}</span></td>
                <td className="tabular h-10 border-b border-border px-3 text-right text-ink-secondary">{usd(w?.costPerCase ?? null, 3)}</td>
                <td className="tabular h-10 border-b border-border px-4 text-right text-ink-secondary">{secs(w?.p50 ?? null)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
