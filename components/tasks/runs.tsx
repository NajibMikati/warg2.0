"use client";

import { ArrowRight, Check, Copy, Download, Play } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, InlineState, Input, SegmentedControl, toast } from "@/components/ui";
import { PageHeader, PageLoading } from "@/components/shell/page-header";
import { useLive } from "@/components/live/live-provider";
import { getUser } from "@/lib/workspace";
import { cn } from "@/lib/cn";
import { formatCount, formatShortDate } from "@/lib/format";
import { demoDataset, pct, stepLabel, type RunView, type TaskView } from "@/lib/tasks";
import type { FeedEvent, RunReport } from "@/server/core/run";
import { ColumnHeads, Crumbs, KeyFigures, PropertiesPanel, Property, PropertyGroup, QuietLink, ResultDot, resultOf, SectionTitle, StatusGlyph, ViewTab } from "./bits";
import { levelWords } from "./ladder";
import { useTasks } from "./use-tasks";
import { startRun, useLearned, useRun, useRuns } from "./use-runs";

const time = (iso: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/New_York" }).format(new Date(iso));
const weekday = (iso: string) => new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "America/New_York" }).format(new Date(iso));

/** Running with a live dot and the day it is on, done, or not started yet. */
export function RunStatus({ report }: { report: RunReport }) {
  if (report.status === "running")
    return (
      <span className="inline-flex items-center gap-2">
        <span className="relative flex size-2">
          <span className="absolute inset-0 animate-ping rounded-full bg-accent/50 motion-reduce:hidden" />
          <span className="relative size-2 rounded-full bg-accent" />
        </span>
        <span>Day {report.day} of {report.days}</span>
      </span>
    );
  if (report.status === "done") return <span className="inline-flex items-center gap-2"><span className="size-2 rounded-full bg-ink-tertiary" />Done</span>;
  return <span className="inline-flex items-center gap-2"><span className="size-2 rounded-full border border-ink-tertiary" />Starts {formatShortDate(report.byDay[0]?.date ?? "")}</span>;
}

const RUN_COLS = "grid-cols-[minmax(0,1fr)_140px_160px_72px_100px_100px] max-lg:grid-cols-[minmax(0,1fr)_120px_72px]";

/** A workflow's runs, newest first, as LangSmith lists experiments: one row each, the result in columns. */
export function RunsList({ task }: { task: TaskView }) {
  const { data: runs } = useRuns(task.id);
  const [open, setOpen] = useState(false);
  if (!runs) return <p className="px-5 py-8 text-body text-ink-tertiary">Loading runs.</p>;
  return (
    <>
      <div className="flex h-10 items-center justify-between border-b border-border px-5 max-md:px-4">
        <p className="text-small text-ink-tertiary">A run is a window of real work, three days unless you set it, with the agent beside your team.</p>
        <Button size="sm" variant="primary" icon={<Play />} onClick={() => setOpen(true)}>New run</Button>
      </div>
      {runs.length ? (
        <div role="table" aria-label="Shadow runs">
          <ColumnHeads cols={RUN_COLS}>
            <span>Run</span>
            <span>Status</span>
            <span className="max-lg:hidden">Window</span>
            <span className="text-right">Cases</span>
            <span className="text-right max-lg:hidden">Agent right</span>
            <span className="text-right max-lg:hidden">To read</span>
          </ColumnHeads>
          {runs.map((r) => (
            <div role="row" key={r.id} className={cn("relative grid h-10 items-center gap-4 border-b border-border px-5 text-body hover:bg-hover max-md:px-4", RUN_COLS)}>
              <Link href={`/runs/${r.id}`} className="focus-ring truncate rounded-tiny font-medium text-ink after:absolute after:inset-0">{r.name}</Link>
              <span className="text-ink-secondary"><RunStatus report={r.report} /></span>
              <span className="truncate text-ink-tertiary max-lg:hidden">{formatShortDate(r.starts_at)} to {formatShortDate(r.ends_at)}</span>
              <span className="tabular text-right">{formatCount(r.report.cases)}</span>
              <span className="tabular text-right text-ink-secondary max-lg:hidden">{r.report.verdict.graded ? pct(r.report.verdict.rate) : "None yet"}</span>
              <span className="tabular text-right text-ink-secondary max-lg:hidden">{formatCount(r.report.disagreements.length)}</span>
            </div>
          ))}
        </div>
      ) : (
        <InlineState className="py-12" title="No runs yet." description="Start one, and the agent works the next three days of real cases beside your team." />
      )}
      <NewRunDialog task={task} open={open} onOpenChange={setOpen} />
    </>
  );
}

/** Starting a run, as simply as Stack AI starts a workflow: a length, an optional name, Start. */
function NewRunDialog({ task, open, onOpenChange }: { task: TaskView; open: boolean; onOpenChange: (o: boolean) => void }) {
  const live = useLive();
  const router = useRouter();
  const [days, setDays] = useState("3");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const start = async () => {
    setBusy(true);
    const r = await startRun(Boolean(live), task.id, { days: Number(days), ...(name.trim() ? { name: name.trim() } : {}) });
    setBusy(false);
    if (!r.ok) return toast(r.reason);
    onOpenChange(false);
    toast("The run has started.", { body: `The agent works every new ${task.noun ?? "case"} beside your team for ${days} ${days === "1" ? "day" : "days"}.` });
    router.push(`/runs/${r.id}`);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent width={460}>
        <DialogHeader title="New shadow run" description={`${task.name}, at its current level: ${levelWords(task.autonomy, task.fields).toLowerCase()}.`} />
        <DialogBody className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5 text-small text-ink-secondary">
            How long
            <SegmentedControl label="How long" value={days} onValueChange={setDays} options={[{ value: "1", label: "1 day" }, { value: "3", label: "3 days" }, { value: "7", label: "7 days" }, { value: "14", label: "14 days" }]} />
          </div>
          <label className="flex flex-col gap-1.5 text-small text-ink-secondary">
            Name, if you want one
            <Input placeholder={`${days}-day shadow run`} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <p className="text-small text-ink-tertiary">It starts now and reads every case opened before it ends. Outcomes that arrive later still count.</p>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" size="footer" block onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="primary" size="footer" block loading={busy} onClick={() => void start()}>Start run</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** The latest run, as one line on a workflow's overview. */
export function LatestRun({ task, onOpen }: { task: TaskView; onOpen: () => void }) {
  const { data: runs } = useRuns(task.id);
  const r = runs?.[0];
  if (!r) return null;
  return (
    <Link href={`/runs/${r.id}`} className="focus-ring -my-2 flex h-10 items-center gap-3 rounded-card border border-border px-4 text-body hover:bg-hover" onClick={onOpen}>
      <span className="text-ink-secondary"><RunStatus report={r.report} /></span>
      <span className="flex-1 truncate text-ink"><span className="font-medium">{r.name}</span><span className="text-ink-tertiary">, {formatCount(r.report.cases)} cases so far</span></span>
      <ArrowRight className="size-4 text-ink-tertiary" aria-hidden />
    </Link>
  );
}

const ANSWER: Record<string, string> = { captured: "captured", held: "held for a person", allowed: "allowed" };

function FeedRow({ e }: { e: FeedEvent }) {
  const text =
    e.kind === "opened" ? <>Case opened</>
    : e.kind === "agent_step" ? <><span className="text-ink">Agent</span> {e.read ? `read ${stepLabel(e.action ?? "").toLowerCase().replace(/^read |^look up /, "")}` : <>{stepLabel(e.action ?? "").toLowerCase()}, {ANSWER[e.answer ?? "captured"]}</>}</>
    : <><span className="text-ink">Outcome</span>{e.grade && e.grade.status === "graded" ? (e.grade.ai === "wrong" ? `, the agent was wrong at ${stepLabel(e.grade.where ?? "").toLowerCase()}` : e.grade.team === "wrong" ? ", the team was wrong and the agent right" : ", both right") : ""}</>;
  const kind = e.kind === "outcome" && e.grade ? resultOf(e.grade) : null;
  return (
    <li className="relative grid h-9 grid-cols-[112px_16px_minmax(0,1fr)_minmax(0,220px)] items-center gap-3 border-b border-border px-5 text-body hover:bg-hover max-md:grid-cols-[88px_16px_minmax(0,1fr)] max-md:px-4">
      <span className="tabular text-small text-ink-tertiary">{time(e.at)}</span>
      <span className="flex justify-center">{kind ? <ResultDot kind={kind} /> : <span className={cn("size-1.5 rounded-full", e.kind === "agent_step" ? "bg-accent" : "bg-border-strong")} />}</span>
      <span className="truncate text-ink-secondary">{text}</span>
      <Link href={`/cases/${e.caseId}`} className="focus-ring truncate rounded-tiny text-ink-tertiary after:absolute after:inset-0 hover:text-ink max-md:hidden">{e.ref}{e.title ? `, ${e.title}` : ""}</Link>
    </li>
  );
}

type Feed = "all" | "agent" | "outcomes";

/** One run: what the agent did, day by day, as it happens, and what it shows so far. */
export function RunPage({ id }: { id: string }) {
  const { data: run, error } = useRun(id);
  const { data: tasks } = useTasks();
  const [feed, setFeed] = useState<Feed>("all");
  if (run === undefined && !error) return <PageLoading title="Run" />;
  if (!run) return <><PageHeader title="Run" /><InlineState className="px-4 py-12" title="No such run." description={<Link href="/tasks" className="underline">Every workflow</Link>} /></>;
  const task = tasks?.find((t) => t.id === run.task_id);
  return <RunBody run={run} task={task} feed={feed} setFeed={setFeed} />;
}

function RunBody({ run, task, feed, setFeed }: { run: RunView; task?: TaskView; feed: Feed; setFeed: (f: Feed) => void }) {
  const r = run.report;
  const v = r.verdict;
  const events = r.feed.filter((e) => feed === "all" || (feed === "agent" ? e.kind === "agent_step" : e.kind === "outcome"));
  const by = getUser(run.created_by)?.name ?? run.created_by;
  return (
    <>
      <Crumbs
        trail={[{ label: "Workflows", href: "/tasks" }, { label: task?.name ?? "Workflow", href: `/tasks/${run.task_id}?view=runs` }, { label: run.name }]}
        views={
          <>
            <ViewTab active={feed === "all"} onClick={() => setFeed("all")}>Everything</ViewTab>
            <ViewTab active={feed === "agent"} onClick={() => setFeed("agent")}>Agent</ViewTab>
            <ViewTab active={feed === "outcomes"} onClick={() => setFeed("outcomes")}>Outcomes</ViewTab>
          </>
        }
      />
      <div className="flex min-h-0 flex-1 max-xl:flex-col max-xl:overflow-y-auto">
        <div className="min-w-0 flex-1 overflow-y-auto max-xl:overflow-visible">
          <div className="mx-auto flex max-w-[880px] flex-col gap-6 px-8 pb-6 pt-8 max-md:px-4">
            <header>
              <p className="text-small text-ink-tertiary">{task?.name}</p>
              <h1 className="mt-0.5 text-[22px] font-semibold leading-8 tracking-[-0.02em] text-ink">{run.name}</h1>
              <div className="mt-3 flex items-center gap-3 text-body text-ink-secondary">
                <RunStatus report={r} />
                <span aria-hidden className="h-1 flex-1 overflow-hidden rounded-full bg-sunken"><span className="block h-full rounded-full bg-accent" style={{ width: `${r.progress * 100}%` }} /></span>
                <span className="tabular text-small text-ink-tertiary">{formatShortDate(run.starts_at)} to {formatShortDate(run.ends_at)}</span>
              </div>
            </header>
            <KeyFigures
              items={[
                { label: "Cases", value: formatCount(r.cases) },
                { label: "Agent right", value: v.graded ? pct(v.rate) : "None yet", hint: "On the run's cases whose outcome has arrived. Proven accuracy on these cases alone is shown in the panel." },
                { label: "To read", value: formatCount(r.disagreements.length), hint: "Scored cases where the agent or the team was wrong." },
                { label: "Still open", value: formatCount(v.open) },
              ]}
            />
            <section data-tour="run-days">
              <SectionTitle>Each day</SectionTitle>
              <table className="w-full border-separate border-spacing-0 overflow-hidden rounded-card border border-border text-body">
                <thead>
                  <tr className="text-left text-small text-ink-tertiary">
                    <th className="h-8 border-b border-border px-4 font-normal">Day</th>
                    <th className="h-8 border-b border-border px-4 text-right font-normal">Opened</th>
                    <th className="h-8 border-b border-border px-4 text-right font-normal">Scored</th>
                    <th className="h-8 border-b border-border px-4 text-right font-normal">Agent right</th>
                    <th className="h-8 border-b border-border px-4 text-right font-normal">Agent wrong</th>
                    <th className="h-8 border-b border-border px-4 text-right font-normal max-md:hidden">Team wrong</th>
                  </tr>
                </thead>
                <tbody>
                  {r.byDay.map((d, i) => {
                    const b = i < r.byDay.length - 1 ? "border-b border-border" : "";
                    const future = r.status !== "done" && i + 1 > r.day;
                    return (
                      <tr key={d.date} className={cn(future && "text-ink-tertiary")}>
                        <td className={`h-9 px-4 ${b}`}>Day {i + 1} <span className="text-ink-tertiary">{weekday(d.date)}</span></td>
                        <td className={`tabular h-9 px-4 text-right ${b}`}>{future ? "" : formatCount(d.opened)}</td>
                        <td className={`tabular h-9 px-4 text-right ${b}`}>{future ? "" : formatCount(d.graded)}</td>
                        <td className={`tabular h-9 px-4 text-right ${b}`}>{future ? "" : formatCount(d.aiRight)}</td>
                        <td className={`tabular h-9 px-4 text-right ${b} ${d.aiWrong ? "text-rejected" : ""}`}>{future ? "" : formatCount(d.aiWrong)}</td>
                        <td className={`tabular h-9 px-4 text-right max-md:hidden ${b}`}>{future ? "" : formatCount(d.teamWrong)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
            <SectionTitle aside={r.status === "running" ? "Updates as it happens" : undefined}>Activity</SectionTitle>
          </div>
          {events.length ? <ul aria-label="Activity" className="-mt-4 border-t border-border">{events.map((e, i) => <FeedRow key={`${e.caseId}-${e.kind}-${i}`} e={e} />)}</ul> : <p className="px-8 pb-10 text-body text-ink-tertiary">Nothing yet. Events appear here as cases arrive.</p>}
        </div>
        <PropertiesPanel>
          <PropertyGroup title="Properties">
            <Property label="Workflow">{task ? <QuietLink href={`/tasks/${task.id}`}>{task.name}</QuietLink> : <span>{run.task_id}</span>}</Property>
            <Property label="Status"><RunStatus report={r} /></Property>
            <Property label="Started"><span>{time(run.starts_at)}</span></Property>
            <Property label="Ends"><span>{time(run.ends_at)}</span></Property>
            <Property label="Started by"><span>{by}</span></Property>
            {task && <Property label="Autonomy"><span>{levelWords(task.autonomy, task.fields)}</span></Property>}
          </PropertyGroup>
          <PropertyGroup title="On this run's cases">
            <Property label="Proven"><span className="flex items-center gap-1.5"><StatusGlyph verdict={v} /><span className="tabular">{v.graded ? pct(v.lower) : "None yet"}</span></span></Property>
            <Property label="Target"><span className="tabular">{pct(v.bar, 0)}</span></Property>
            <Property label="Scored"><span className="tabular">{formatCount(v.graded)}</span></Property>
          </PropertyGroup>
          {r.disagreements.length > 0 && (
            <PropertyGroup title="Read these first">
              {r.disagreements.slice(0, 8).map((c) => (
                <Property key={c} label=""><QuietLink href={`/cases/${c}`}>{c.replace(/^cas_/, "")}</QuietLink></Property>
              ))}
            </PropertyGroup>
          )}
        </PropertiesPanel>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------------------------------------ Learned */

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button size="sm" variant="ghost" icon={done ? <Check /> : <Copy />} onClick={() => { void navigator.clipboard?.writeText(text); setDone(true); setTimeout(() => setDone(false), 1200); }}>
      {done ? "Copied" : "Copy"}
    </Button>
  );
}

/** What Warg learned from watching: how the agent differs from the team, a note for its builder, and the datasets. */
export function LearnedView({ task }: { task: TaskView }) {
  const live = useLive();
  const { data: l } = useLearned(task.id);
  if (!l) return <p className="px-5 py-8 text-body text-ink-tertiary">Loading.</p>;
  const download = (kind: "team" | "corrections") => {
    if (live) {
      const a = Object.assign(document.createElement("a"), { href: `/v1/tasks/${encodeURIComponent(task.id)}/dataset?kind=${kind}`, download: "" });
      return a.click();
    }
    const rows = demoDataset(task.id, kind);
    const url = URL.createObjectURL(new Blob([rows.map((x) => JSON.stringify(x)).join("\n") + "\n"], { type: "application/x-ndjson" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `warg-${task.id}-${kind}.jsonl` });
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="mx-auto flex max-w-[880px] flex-col gap-8 px-8 pb-12 pt-8 max-md:px-4">
      <header>
        <h1 className="text-[22px] font-semibold leading-8 tracking-[-0.02em] text-ink">What the team does that the agent does not</h1>
        <p className="mt-1.5 max-w-[68ch] text-body text-ink-secondary">
          Read from {formatCount(l.teachable)} scored cases where the outcome shows your team was right and the agent was not. Warg trains no model: what it learns is yours, to give to whoever builds the agent.
        </p>
      </header>
      <section>
        <SectionTitle aside={l.teamCaught ? `The agent was right where the team was not on ${formatCount(l.teamCaught)} cases` : undefined}>Differences</SectionTitle>
        {l.differences.length ? (
          <ul className="overflow-hidden rounded-card border border-border">
            {l.differences.map((d) => (
              <li key={`${d.step}-${d.field}`} className="flex flex-col gap-1.5 border-b border-border px-4 py-3 last:border-b-0">
                <p className="text-body text-ink">{d.sentence}</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {d.examples.map((c) => (
                    <Link key={c} href={`/cases/${c}`} className="focus-ring tabular rounded-tiny bg-sunken px-1.5 py-0.5 text-small text-ink-secondary hover:bg-selected hover:text-ink">{c.replace(/^cas_/, "")}</Link>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-body text-ink-tertiary">The agent matched the team on every scored case where the team was right.</p>
        )}
      </section>
      <section>
        <SectionTitle aside={<CopyButton text={l.note} />}>Note for whoever builds the agent</SectionTitle>
        <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-card border border-border bg-section p-4 font-mono text-small leading-relaxed text-ink">{l.note}</pre>
      </section>
      <section>
        <SectionTitle aside="One case per line, as JSON">Datasets</SectionTitle>
        <ul className="overflow-hidden rounded-card border border-border">
          {([
            ["team", "Your team's correct work", "Every scored case where the outcome shows the team was right: its steps and the outcome. For examples, evaluations or fine-tuning.", l.datasets.team],
            ["corrections", "Agent errors, with the team's fix", "Every scored case where only the team was right: the agent's steps beside the team's. The most useful rows for tuning.", l.datasets.corrections],
          ] as const).map(([kind, title, line, n]) => (
            <li key={kind} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border px-4 py-3 last:border-b-0">
              <div className="min-w-0">
                <p className="text-body font-medium text-ink">{title} <span className="tabular font-normal text-ink-tertiary">{formatCount(n)}</span></p>
                <p className="text-small text-ink-tertiary">{line}</p>
              </div>
              <Button size="sm" variant="outline" icon={<Download />} disabled={!n} onClick={() => download(kind)}>Download</Button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
