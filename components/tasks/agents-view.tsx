"use client";

import { ArrowRight, BookOpen, Gauge, ShieldCheck, Workflow } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";
import { AgentAvatar, InlineState, Kbd, Tooltip } from "@/components/ui";
import { ChartCard, Lines, StackedBars, type Series } from "@/components/ui/charts";
import { PageHeader, PageLoading } from "@/components/shell/page-header";
import { useLive } from "@/components/live/live-provider";
import { cn } from "@/lib/cn";
import { NOW } from "@/lib/clock";
import { getAgent, getUser, getVendor, listAgents } from "@/lib/workspace";
import { formatCount, formatLongDate, formatShortDate, formatWhen, waitedFor } from "@/lib/format";
import { docsHref } from "@/lib/seo";
import { LEVEL_NAMES, LEVELS, pct, type CaseView, type TaskView } from "@/lib/tasks";
import { fleet, type AgentActivity } from "@/server/core/fleet";
import { metrics } from "@/server/core/metrics";
import { ColumnHeads, Crumbs, GroupHeader, KeyFigures, MiniMeter, PropertiesPanel, Property, PropertyGroup, ResultDot, SectionTitle, StatusGlyph, resultOf } from "./bits";
import { LevelBars, levelWords } from "./ladder";
import { nextStep } from "./tasks-view";
import { useRowKeys } from "./use-row-keys";
import { useCases } from "./use-tasks";

/**
 * The control center for the agents at work: which are working right now, where each workflow stands on the autonomy
 * ladder and what it needs to move up, how each agent does beside the team, what it costs, and how each model version it
 * ran on compares. Every figure is read from the cases themselves.
 */

const WINDOW = 14;
const DETAIL_WINDOW = 30;
const HOUR = 3_600_000;
/** An agent with a span this recent is active; one quiet for longer than a few days has stopped. */
const WORKING = 6 * HOUR;
const QUIET = 72 * HOUR;

type Roster = { id: string; name: string; vendor?: string; owner?: string; connectedAt?: string; tasks: TaskView[] };

/**
 * The agents to show. The demo's workflows name the agent they test; a signed-in workspace's do not yet, so each of its
 * workflows is worked by its own agent, named for the workflow.
 */
function rosterOf(tasks: TaskView[], live: boolean): Roster[] {
  if (live) return tasks.map((t) => ({ id: `wf_${t.id}`, name: t.agent ?? `${t.name} agent`, tasks: [t] }));
  return listAgents().map((a) => ({ id: a.id, name: a.name, vendor: getVendor(a.vendorId)?.name, owner: getUser(a.ownerId)?.name, connectedAt: a.connectedAt, tasks: tasks.filter((t) => t.agentId === a.id) }));
}
const agentKey = (t: TaskView, live: boolean) => (live ? `wf_${t.id}` : (t.agentId ?? `wf_${t.id}`));

function useFleet(days: number) {
  const live = Boolean(useLive());
  const { data: cases, tasks, error } = useCases();
  const value = useMemo(() => {
    if (!cases || !tasks) return undefined;
    const roster = rosterOf(tasks, live);
    const activity = fleet(tasks.map((t) => ({ ...t, agent: agentKey(t, live) })), cases, NOW, days);
    return { roster, tasks, cases, activity: new Map(activity.map((a) => [a.agent, a])) };
  }, [cases, tasks, live, days]);
  return { data: value, error, live };
}

function ago(iso: string | null) {
  if (!iso) return "Never";
  const ms = NOW.getTime() - Date.parse(iso);
  if (ms < 60_000) return "Just now";
  return `${waitedFor(iso)} ago`;
}
function state(a: AgentActivity | undefined): { word: string; tone: "on" | "idle" | "off"; hint: string } {
  if (!a || !a.lastActive) return { word: "Not connected", tone: "off", hint: "No case from this agent has reached Warg." };
  const ms = NOW.getTime() - Date.parse(a.lastActive);
  if (ms < WORKING) return { word: "Active", tone: "on", hint: `Last step ${ago(a.lastActive)}.` };
  if (ms < QUIET) return { word: "Idle", tone: "idle", hint: `Last step ${ago(a.lastActive)}.` };
  return { word: "Stopped", tone: "off", hint: `Nothing since ${formatLongDate(a.lastActive)}.` };
}
function StateDot({ tone }: { tone: "on" | "idle" | "off" }) {
  return (
    <span aria-hidden className="relative flex size-2 shrink-0">
      {tone === "on" && <span className="absolute inset-0 animate-ping rounded-full bg-approved-solid/50 [animation-duration:2.4s] motion-reduce:hidden" />}
      <span className={cn("relative size-2 rounded-full", tone === "on" ? "bg-approved-solid" : tone === "idle" ? "bg-ink-tertiary" : "border border-ink-tertiary")} />
    </span>
  );
}
const usd = (n: number) => (n > 0 && n < 0.01 ? `$${n.toFixed(4)}` : `$${n.toFixed(2)}`);
const rate = (n: number, d: number) => (d ? pct(n / d) : "None");

/** Cases per day as small bars: what the agent has been doing lately, at the size of a word. */
function Activity({ daily, label }: { daily: number[]; label: string }) {
  const hi = Math.max(1, ...daily);
  return (
    <span role="img" aria-label={label} className="flex h-4 items-end gap-[2px]">
      {daily.map((n, i) => (
        <span key={i} className={cn("w-[3px] rounded-[1px]", n ? "bg-ink-secondary" : "bg-border-strong")} style={{ height: n ? `${Math.max(2, (n / hi) * 16)}px` : "2px" }} />
      ))}
    </span>
  );
}

const READY: Record<string, string> = { approve: "Ready for approvals", limit: "Ready for a limit", auto: "Ready to act on its own" };

/** What a workflow needs to move up the ladder, in a few words. */
function promotion(t: TaskView) {
  const i = LEVELS.indexOf(t.autonomy.level);
  if (t.autonomy.level === "auto") return { ready: false, words: "At the top" };
  if (t.verdict.verdict === "go") return { ready: true, words: READY[LEVELS[Math.max(i + 1, LEVELS.indexOf("limit"))]!] };
  return { ready: false, words: nextStep(t) };
}

const AGENT_COLS = "grid-cols-[20px_minmax(0,1fr)_112px_minmax(0,180px)_96px_120px_72px_72px] max-xl:grid-cols-[20px_minmax(0,1fr)_112px_96px_120px] max-md:grid-cols-[20px_minmax(0,1fr)_96px]";

function AgentRow({ r, a, selected }: { r: Roster; a?: AgentActivity; selected?: boolean }) {
  const s = state(a);
  return (
    <li data-row={r.id} className={cn("relative grid h-11 items-center gap-4 border-b border-border px-5 text-body hover:bg-hover max-md:px-4", AGENT_COLS, selected && "bg-selected hover:bg-selected")}>
      <AgentAvatar id={r.id} name={r.name} size={20} vendor={r.vendor} />
      <span className="flex min-w-0 items-baseline gap-2">
        <Link href={`/agents/${r.id}`} className="focus-ring truncate rounded-tiny font-medium text-ink after:absolute after:inset-0">{r.name}</Link>
        <span className="truncate text-small text-ink-tertiary max-md:hidden">{a?.versions[0]?.model ?? r.vendor ?? ""}</span>
      </span>
      <Tooltip content={s.hint}>
        <span className="relative z-10 flex items-center gap-2 text-ink-secondary"><StateDot tone={s.tone} />{s.word}</span>
      </Tooltip>
      <span className="flex min-w-0 items-center gap-3 text-ink-secondary max-xl:hidden">
        {r.tasks.length ? r.tasks.map((t) => (
          <span key={t.id} className="flex min-w-0 items-center gap-1.5" title={`${t.name}: ${levelWords(t.autonomy, t.fields)}`}>
            <LevelBars level={t.autonomy.level} />
            <span className="truncate">{t.name}</span>
          </span>
        )) : <span className="text-ink-tertiary">No workflow</span>}
      </span>
      <span className="flex items-center justify-end gap-2 max-md:hidden">
        {a && a.cases > 0 && <Activity daily={a.daily} label={`Cases per day, last ${WINDOW} days`} />}
      </span>
      <span className="tabular text-right max-md:hidden">
        {a?.scored ? <>{pct(a.right / a.scored)}<span className="text-ink-tertiary"> / {pct(a.teamRight / a.scored)}</span></> : null}
      </span>
      <span className="tabular text-right text-ink-secondary max-xl:hidden">{a?.held ? formatCount(a.held) : ""}</span>
      <span className="tabular text-right text-ink-secondary max-xl:hidden">{a?.cost ? usd(a.cost) : ""}</span>
    </li>
  );
}

const LADDER_COLS = "grid-cols-[16px_minmax(0,1fr)_minmax(0,160px)_132px_minmax(0,200px)_minmax(0,180px)] max-xl:grid-cols-[16px_minmax(0,1fr)_132px_minmax(0,180px)] max-md:grid-cols-[16px_minmax(0,1fr)_120px]";

/**
 * Every workflow on the ladder, the ones ready to move up first: how an agent is trusted with more, a level at a time,
 * as the outcomes prove it right.
 */
function LadderBoard({ tasks, roster }: { tasks: TaskView[]; roster: Roster[] }) {
  const rows = [...tasks].sort((a, b) => {
    const pa = promotion(a);
    const pb = promotion(b);
    if (pa.ready !== pb.ready) return pa.ready ? -1 : 1;
    return (a.verdict.needed ?? Infinity) - (b.verdict.needed ?? Infinity);
  });
  const owner = (t: TaskView) => roster.find((r) => r.tasks.some((x) => x.id === t.id));
  return (
    <section className="overflow-hidden rounded-card border border-border bg-panel">
      <header className="flex h-10 items-center gap-2 px-4 text-body font-medium text-ink"><ShieldCheck className="size-4 text-ink-secondary" aria-hidden />Autonomy<span className="ml-2 text-small font-normal text-ink-tertiary">Each workflow moves up a level when its outcomes prove the agent right, and back to approval when they stop.</span></header>
      <ColumnHeads cols={LADDER_COLS} className="border-t">
        <span />
        <span>Workflow</span>
        <span className="max-xl:hidden">Agent</span>
        <span>Level</span>
        <span className="max-xl:hidden">Proven / target</span>
        <span className="max-md:hidden">Next</span>
      </ColumnHeads>
      <ul>
        {rows.map((t) => {
          const p = promotion(t);
          const r = owner(t);
          return (
            <li key={t.id} className={cn("relative grid h-10 items-center gap-4 border-b border-border px-4 text-body last:border-b-0 hover:bg-hover", LADDER_COLS)}>
              <StatusGlyph verdict={t.verdict} />
              <Link href={`/tasks/${t.id}`} className="focus-ring truncate rounded-tiny font-medium text-ink after:absolute after:inset-0">{t.name}</Link>
              <span className="flex min-w-0 items-center gap-2 text-ink-secondary max-xl:hidden">{r && <><AgentAvatar id={r.id} name={r.name} size={16} vendor={r.vendor} /><span className="truncate">{r.name}</span></>}</span>
              <span className="flex items-center gap-2 text-ink-secondary"><LevelBars level={t.autonomy.level} /><span className="truncate">{levelWords(t.autonomy, t.fields)}</span></span>
              <span className="flex items-center gap-3 max-xl:hidden">
                <MiniMeter verdict={t.verdict} className="w-24" />
                <span className="tabular text-ink-secondary">{t.verdict.graded ? pct(t.verdict.lower) : "None"}<span className="text-ink-tertiary"> / {pct(t.verdict.bar, 0)}</span></span>
              </span>
              <span className={cn("flex items-center gap-1.5 truncate max-md:hidden", p.ready ? "font-medium text-approved" : "text-ink-tertiary")}>
                {p.ready && <ArrowRight className="size-3.5 shrink-0" aria-hidden />}
                {p.words}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function AgentsView() {
  const router = useRouter();
  const { data, error, live } = useFleet(WINDOW);
  const rows = useMemo(() => {
    if (!data) return [];
    // Working agents first, then the rest by how recently they did anything; agents with no workflow last.
    return [...data.roster].sort((a, b) => Number(b.tasks.length > 0) - Number(a.tasks.length > 0) || (data.activity.get(b.id)?.lastActive ?? "").localeCompare(data.activity.get(a.id)?.lastActive ?? ""));
  }, [data]);
  const open = useCallback((r: Roster) => router.push(`/agents/${r.id}`), [router]);
  const keys = useMemo(() => ({ rowId: (r: Roster) => r.id }), []);
  const { selected } = useRowKeys(rows, open, keys);
  const icon = <Gauge aria-hidden strokeWidth={1.75} />;
  if (error) return <><PageHeader title="Agents" icon={icon} /><InlineState className="px-4 py-12" title="Agents did not load." description="Check your connection and reload the page." /></>;
  if (!data) return <PageLoading title="Agents" />;
  const acts = [...data.activity.values()];
  const sum = (k: keyof Pick<AgentActivity, "cases" | "scored" | "right" | "teamRight" | "captured" | "held" | "allowed" | "cost" | "today" | "caught">) => acts.reduce((n, a) => n + a[k], 0);
  const working = rows.filter((r) => state(data.activity.get(r.id)).tone === "on").length;
  const connected = rows.filter((r) => data.activity.get(r.id)?.lastActive).length;
  const ready = data.tasks.filter((t) => promotion(t).ready).length;
  const groups = [
    { label: "Connected", rows: rows.filter((r) => r.tasks.length) },
    { label: "No workflow yet", rows: rows.filter((r) => !r.tasks.length) },
  ].filter((g) => g.rows.length);
  return (
    <>
      <PageHeader
        title="Agents"
        icon={icon}
        count={rows.length}
        actions={<a href={`${docsHref}/mcp-proxy`} className="focus-ring inline-flex h-7 items-center gap-1.5 rounded-tiny px-2 text-small text-ink-secondary hover:bg-hover hover:text-ink"><BookOpen className="size-3.5" aria-hidden />Connect an agent</a>}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {rows.length ? (
          <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-6 pb-10 pt-6 max-md:px-4">
            <KeyFigures
              className="grid-cols-5 max-xl:grid-cols-3 max-md:grid-cols-2"
              items={[
                { label: "Active now", value: <>{working}<span className="text-ink-tertiary"> / {connected}</span></>, hint: "Agents that took a step on a case in the last six hours, of those connected." },
                { label: "Cases today", value: formatCount(sum("today")), hint: "Cases the agents worked in the last 24 hours." },
                { label: `Actions, ${WINDOW} days`, value: <>{formatCount(sum("captured") + sum("held") + sum("allowed"))}<span className="text-small text-ink-tertiary"> {formatCount(sum("held"))} held</span></>, hint: "Writes the agents tried. Captured in shadow, held for a person, or allowed to run, by each workflow's level." },
                { label: "Agent / team", value: <>{rate(sum("right"), sum("scored"))}<span className="text-small text-ink-tertiary"> team {rate(sum("teamRight"), sum("scored"))}</span></>, hint: `Right against the real outcome, on the same scored cases from the last ${WINDOW} days.` },
                { label: "Ready to move up", value: <>{ready}<span className="text-ink-tertiary"> / {data.tasks.length}</span></>, hint: "Workflows whose proven accuracy meets their target and are not yet acting on their own." },
              ]}
            />
            <section className="overflow-hidden rounded-card border border-border bg-panel">
              <ColumnHeads cols={AGENT_COLS}>
                <span />
                <span>Agent</span>
                <span>Status</span>
                <span className="max-xl:hidden">Workflows</span>
                <span className="text-right max-md:hidden">{WINDOW} days</span>
                <span className="text-right max-md:hidden">Agent / team</span>
                <span className="text-right max-xl:hidden">Held</span>
                <span className="text-right max-xl:hidden">Cost</span>
              </ColumnHeads>
              {groups.map((g) => (
                <div key={g.label}>
                  {groups.length > 1 && <GroupHeader label={g.label} count={g.rows.length} />}
                  <ul>{g.rows.map((r) => <AgentRow key={r.id} r={r} a={data.activity.get(r.id)} selected={selected === r.id} />)}</ul>
                </div>
              ))}
            </section>
            {data.tasks.length > 0 && <LadderBoard tasks={data.tasks} roster={data.roster} />}
            <p className="flex items-center gap-1.5 text-small text-ink-tertiary max-md:hidden"><Kbd>J</Kbd><Kbd>K</Kbd> to move, <Kbd>Enter</Kbd> to open{live ? null : <span className="ml-auto">Figures over the last {WINDOW} days.</span>}</p>
          </div>
        ) : (
          <InlineState className="py-12" title="No agent connected yet." description={<>Shadow any agent from your code in a few lines. <a href={`${docsHref}/first-verdict`} className="underline">Read the quickstart</a></>} />
        )}
      </div>
    </>
  );
}

const SNIPPET = `const tools = warg.shadow(caseId, { lookupOrder, issueRefund }, {
  writes: ["issueRefund"], // follows the workflow's level
});`;

const label = (iso: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

/** The ladder as a track: four steps, the ones reached filled, with the evidence for the next under it. */
function LadderTrack({ t }: { t: TaskView }) {
  const at = LEVELS.indexOf(t.autonomy.level);
  const p = promotion(t);
  return (
    <li className="relative flex flex-col gap-3 border-b border-border px-4 py-3 last:border-b-0 hover:bg-hover">
      <div className="flex items-center gap-2">
        <StatusGlyph verdict={t.verdict} />
        <Link href={`/tasks/${t.id}`} className="focus-ring truncate rounded-tiny font-medium text-ink after:absolute after:inset-0">{t.name}</Link>
        <span className="ml-auto tabular text-small text-ink-secondary">{t.verdict.graded ? pct(t.verdict.lower) : "None"}<span className="text-ink-tertiary"> proven, {pct(t.verdict.bar, 0)} target</span></span>
      </div>
      <ol className="grid grid-cols-4 gap-1" aria-label={`${t.name}: ${levelWords(t.autonomy, t.fields)}`}>
        {LEVELS.map((l, i) => (
          <li key={l} className="flex flex-col gap-1.5">
            <span className={cn("h-1 rounded-full", i <= at ? "bg-ink" : i === at + 1 && p.ready ? "bg-approved-solid/60" : "bg-sunken")} />
            <span className={cn("truncate text-small", i === at ? "font-medium text-ink" : "text-ink-tertiary")}>{i === at ? levelWords(t.autonomy, t.fields) : LEVEL_NAMES[l]}</span>
          </li>
        ))}
      </ol>
      <p className={cn("text-small", p.ready ? "text-approved" : "text-ink-tertiary")}>{p.words}{t.autonomy.changed_at ? <span className="text-ink-tertiary">. Moved {formatShortDate(t.autonomy.changed_at)}{t.autonomy.changed_by ? ` by ${getUser(t.autonomy.changed_by)?.name ?? "a person"}` : ""}.</span> : null}</p>
    </li>
  );
}

function rolling(days: { scored: number; aiRight: number; teamRight: number }[], pick: "aiRight" | "teamRight", n = 7) {
  return days.map((_, i) => {
    let right = 0;
    let scored = 0;
    for (let k = Math.max(0, i - n + 1); k <= i; k++) {
      right += days[k]![pick];
      scored += days[k]!.scored;
    }
    return scored >= 5 ? right / scored : null;
  });
}

export function AgentView({ id }: { id: string }) {
  const { data, error, live } = useFleet(DETAIL_WINDOW);
  const known = getAgent(id);
  const r = data?.roster.find((x) => x.id === id);
  const name = r?.name ?? known?.name ?? "Agent";
  const m = useMemo(() => (data && r ? metrics(r.tasks, data.cases, NOW, DETAIL_WINDOW) : undefined), [data, r]);
  if (error) return <><PageHeader title={name} /><InlineState className="px-4 py-12" title="This agent did not load." description="Check your connection and reload the page." /></>;
  if (!data || !m) {
    if (data && !r) return <><PageHeader title="Agent" /><InlineState className="px-4 py-12" title="No such agent." description={<Link href="/agents" className="underline">Every agent</Link>} /></>;
    return <PageLoading title={name} />;
  }
  const agent = r!;
  const a = data.activity.get(agent.id);
  const s = state(a);
  const ids = new Set(agent.tasks.map((t) => t.id));
  const recent: CaseView[] = data.cases.filter((c) => ids.has(c.taskId)).slice(0, 8);
  const labels = m.days.map((d) => label(d.date));
  const work: Series[] = [
    { key: "right", label: "Agent right", color: "var(--series-1)", values: m.days.map((d) => d.aiRight) },
    { key: "wrong", label: "Agent wrong", color: "var(--series-4)", values: m.days.map((d) => d.aiWrong) },
    { key: "open", label: "Not scored yet", color: "var(--border-strong)", values: m.days.map((d) => Object.values(d.byWorkflow).reduce((n, b) => n + b.opened - b.scored, 0)) },
  ];
  const side: Series[] = [
    { key: "agent", label: "Agent", color: "var(--series-1)", values: rolling(m.days, "aiRight") },
    { key: "team", label: "Team", color: "var(--series-2)", values: rolling(m.days, "teamRight") },
  ];
  const sideVals = side.flatMap((x) => x.values.filter((v): v is number => v != null));
  const total = (x: Series) => x.values.reduce<number>((n, v) => n + (v ?? 0), 0);
  const versions = a?.versions ?? [];
  const [now, before] = versions;
  const t = m.totals;
  return (
    <>
      <Crumbs trail={[{ label: "Agents", href: "/agents" }, { label: agent.name, icon: <AgentAvatar id={agent.id} name={agent.name} size={16} vendor={agent.vendor} /> }]} />
      <div className="flex min-h-0 flex-1 max-xl:flex-col max-xl:overflow-y-auto">
        <div className="min-w-0 flex-1 overflow-y-auto max-xl:overflow-visible">
          <div className="mx-auto flex max-w-[1040px] flex-col gap-6 px-8 pb-12 pt-8 max-md:px-4">
            <header className="flex items-start gap-4">
              <AgentAvatar id={agent.id} name={agent.name} size={40} vendor={agent.vendor} />
              <div className="min-w-0">
                <h1 className="text-[22px] font-semibold leading-8 tracking-[-0.02em] text-ink">{agent.name}</h1>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 text-body text-ink-secondary">
                  <span className="flex items-center gap-2"><StateDot tone={s.tone} />{s.word}</span>
                  <span className="text-ink-tertiary">·</span>
                  <span>{s.hint.replace(/\.$/, "")}</span>
                  {now && <><span className="text-ink-tertiary">·</span><span className="tabular">{now.model}</span></>}
                </p>
              </div>
            </header>
            {agent.tasks.length ? (
              <>
                <KeyFigures
                  className="grid-cols-5 max-lg:grid-cols-3 max-md:grid-cols-2"
                  items={[
                    { label: `Cases, ${DETAIL_WINDOW} days`, value: formatCount(t.cases) },
                    { label: "Agent accuracy", value: t.accuracy == null ? "None" : <>{pct(t.accuracy)}<span className="text-small text-ink-tertiary"> team {t.teamAccuracy == null ? "" : pct(t.teamAccuracy)}</span></>, hint: "Right against the real outcome on scored cases. The team's rate is on the same cases." },
                    { label: "Team errors it caught", value: formatCount(t.teamErrorsFound), hint: "Cases the team got wrong and this agent got right." },
                    { label: "Actions", value: <>{formatCount(t.actions)}<span className="text-small text-ink-tertiary"> {formatCount(a?.held ?? 0)} held</span></>, hint: "Writes it tried, answered by each workflow's level." },
                    { label: "Cost per case", value: t.costPerCase == null ? "None" : usd(t.costPerCase), hint: `Model spend on its calls. ${usd(t.cost)} over ${DETAIL_WINDOW} days.` },
                  ]}
                />
                <div className="grid grid-cols-2 gap-4 max-lg:grid-cols-1">
                  <ChartCard title="Cases" icon={<Workflow />} legend={work.map((x) => ({ label: x.label, color: x.color, value: formatCount(total(x)) }))}>
                    <StackedBars label="Cases per day: agent right, agent wrong, and not scored yet" labels={labels} series={work} />
                  </ChartCard>
                  <ChartCard title="Agent and team accuracy" icon={<ShieldCheck />} aside="7-day rolling" legend={[{ label: "Agent", color: "var(--series-1)", value: t.accuracy == null ? "None" : pct(t.accuracy) }, { label: "Team", color: "var(--series-2)", value: t.teamAccuracy == null ? "None" : pct(t.teamAccuracy) }]}>
                    <Lines label="Agent and team accuracy, seven-day rolling" labels={labels} series={side} min={sideVals.length ? Math.min(0.9, Math.floor(Math.min(...sideVals) * 50) / 50) : 0.9} max={1} format={(v) => pct(v, 0)} />
                  </ChartCard>
                </div>
                <section>
                  <SectionTitle aside={<Link href={`${docsHref}/autonomy`} className="hover:text-ink hover:underline">How the ladder works</Link>}>Autonomy</SectionTitle>
                  <ul className="overflow-hidden rounded-card border border-border">{agent.tasks.map((x) => <LadderTrack key={x.id} t={x} />)}</ul>
                </section>
                <section>
                  <SectionTitle>Versions</SectionTitle>
                  {versions.length ? (
                    <>
                      {now && before && now.scored && before.scored ? (
                        <p className="mb-3 max-w-[72ch] text-body text-ink-secondary">
                          On <span className="tabular text-ink">{now.model}</span> it is right on {pct(now.right / now.scored)} of scored cases, {now.right / now.scored >= before.right / before.scored ? "up" : "down"} from {pct(before.right / before.scored)} on <span className="tabular text-ink">{before.model}</span>. The team, on the same cases: {pct(now.teamRight / now.scored)} and {pct(before.teamRight / before.scored)}.
                        </p>
                      ) : null}
                      <div className="overflow-x-auto rounded-card border border-border">
                        <table className="w-full min-w-[560px] border-separate border-spacing-0 text-body">
                          <thead>
                            <tr className="text-left text-small text-ink-tertiary">
                              <th className="h-9 border-b border-border px-4 font-normal">Model</th>
                              <th className="h-9 border-b border-border px-3 font-normal">In use</th>
                              <th className="h-9 border-b border-border px-3 text-right font-normal">Cases</th>
                              <th className="h-9 border-b border-border px-3 text-right font-normal">Agent</th>
                              <th className="h-9 border-b border-border px-3 text-right font-normal">Team</th>
                              <th className="h-9 border-b border-border px-4 text-right font-normal">Cost / case</th>
                            </tr>
                          </thead>
                          <tbody>
                            {versions.map((v, i) => (
                              <tr key={v.model}>
                                <td className="h-10 border-b border-border px-4 [tr:last-child_&]:border-b-0"><span className="tabular font-medium text-ink">{v.model}</span>{i === 0 && <span className="ml-2 rounded-tiny bg-sunken px-1.5 py-0.5 text-small text-ink-secondary">Current</span>}</td>
                                <td className="h-10 border-b border-border px-3 text-ink-secondary [tr:last-child_&]:border-b-0">{formatShortDate(v.first)} to {i === 0 ? "now" : formatShortDate(v.last)}</td>
                                <td className="tabular h-10 border-b border-border px-3 text-right [tr:last-child_&]:border-b-0">{formatCount(v.cases)}</td>
                                <td className="tabular h-10 border-b border-border px-3 text-right [tr:last-child_&]:border-b-0">{rate(v.right, v.scored)}</td>
                                <td className="tabular h-10 border-b border-border px-3 text-right text-ink-secondary [tr:last-child_&]:border-b-0">{rate(v.teamRight, v.scored)}</td>
                                <td className="tabular h-10 border-b border-border px-4 text-right text-ink-secondary [tr:last-child_&]:border-b-0">{v.cases ? usd(v.cost / v.cases) : "None"}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  ) : (
                    <p className="text-body text-ink-tertiary">Send the model on each model-call span, and every version it runs on is compared here on the same work.</p>
                  )}
                </section>
                <section>
                  <SectionTitle aside={<Link href="/cases" className="hover:text-ink hover:underline">Every case</Link>}>Latest cases</SectionTitle>
                  <ul className="overflow-hidden rounded-card border border-border">
                    {recent.map((c) => {
                      const task = agent.tasks.find((x) => x.id === c.taskId);
                      return (
                        <li key={c.id} className="relative grid h-10 grid-cols-[16px_minmax(0,1fr)_minmax(0,160px)_96px_80px] items-center gap-4 border-b border-border px-4 text-body last:border-b-0 hover:bg-hover max-md:grid-cols-[16px_minmax(0,1fr)_80px]">
                          <ResultDot kind={resultOf(c.grade)} />
                          <Link href={`/cases/${c.id}`} className="focus-ring truncate rounded-tiny text-ink after:absolute after:inset-0">{c.title ?? c.ref}</Link>
                          <span className="truncate text-ink-secondary max-md:hidden">{task?.name}</span>
                          <span className="tabular truncate text-ink-tertiary max-md:hidden">{c.ref}</span>
                          <span className="tabular text-right text-ink-tertiary">{c.openedAt ? formatWhen(c.openedAt) : ""}</span>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              </>
            ) : (
              <p className="text-body text-ink-tertiary">Not on a workflow yet. Import last month&apos;s cases with its answers, or shadow it on live cases.</p>
            )}
            <section>
              <SectionTitle aside={<a href={`${docsHref}/mcp-proxy`} className="hover:text-ink hover:underline">Connect with no code, over MCP</a>}>Connect from your code</SectionTitle>
              <pre className="overflow-x-auto rounded-card border border-border bg-section p-4 font-mono text-small leading-relaxed text-ink" aria-label="Code to shadow this agent">{SNIPPET}</pre>
            </section>
          </div>
        </div>
        <PropertiesPanel>
          <PropertyGroup title="Properties">
            <Property label="Status"><span className="flex items-center gap-2"><StateDot tone={s.tone} />{s.word}</span></Property>
            {agent.vendor && <Property label="Vendor"><span>{agent.vendor}</span></Property>}
            {agent.owner && <Property label="Owner"><span>{agent.owner}</span></Property>}
            {now && <Property label="Model"><span className="tabular">{now.model}</span></Property>}
            {agent.connectedAt && <Property label="Connected"><span>{formatLongDate(agent.connectedAt)}</span></Property>}
            {a?.lastActive && <Property label="Last step"><span>{ago(a.lastActive)}</span></Property>}
          </PropertyGroup>
          {agent.tasks.length > 0 && (
            <PropertyGroup title="Workflows">
              {agent.tasks.map((x) => (
                <Property key={x.id} label={x.name}><span className="flex items-center gap-2"><LevelBars level={x.autonomy.level} />{levelWords(x.autonomy, x.fields)}</span></Property>
              ))}
            </PropertyGroup>
          )}
          {!live && (
            <a href={`${docsHref}/first-verdict`} className="focus-ring inline-flex items-center gap-1.5 self-start rounded-tiny px-1 text-small text-ink-secondary hover:text-ink">
              <BookOpen className="size-3.5" aria-hidden /> The quickstart
            </a>
          )}
        </PropertiesPanel>
      </div>
    </>
  );
}
