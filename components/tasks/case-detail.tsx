"use client";

import { ChevronDown, ChevronUp, History, Lock, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { AgentAvatar, IconButton, InlineState, Kbd, Tooltip } from "@/components/ui";
import { isTyping, overlayOpen } from "@/lib/keyboard";
import { PageHeader, PageLoading } from "@/components/shell/page-header";
import { cn } from "@/lib/cn";
import { formatLongDate, formatShortDate } from "@/lib/format";
import { spansOf, stepLabel, type CaseView, type GradeField, type Step, type TaskView } from "@/lib/tasks";
import { Crumbs, PropertiesPanel, Property, PropertyGroup, QuietLink, SideResult, ViewTab } from "./bits";
import { TraceView } from "./trace";
import { useCase, useTask } from "./use-tasks";

type Value = string | number | boolean;

/** A field's value in words: money fields are in cents, as the API sends them. */
function show(field: GradeField | undefined, name: string, v: Value | undefined) {
  if (v === undefined) return "not set";
  if (typeof v === "boolean") return v ? "yes" : "no";
  if (typeof v === "number" && (field?.kind === "amount" || ["amount", "reserve"].includes(name))) return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(v / 100);
  return String(v);
}

/** Whether a value differs from the outcome on a scored field. Amounts match within the field's tolerance. */
function differs(f: GradeField | undefined, v: Value, right?: Record<string, Value>) {
  if (!f || !right || !(f.name in right)) return false;
  const r = right[f.name];
  if (f.kind === "amount") return !(typeof v === "number" && typeof r === "number" && Math.abs(v - r) <= f.tolerance);
  return v !== r;
}

function Fields({ step, task, right }: { step?: Step; task: TaskView; right?: Record<string, Value> }) {
  if (!step) return <span className="text-body text-ink-tertiary">Not done</span>;
  const graded = new Map(task.fields.map((f) => [f.name, f]));
  const entries = Object.entries(step.fields);
  if (!entries.length) return <span className="text-body text-ink-tertiary">Done</span>;
  return (
    <dl className="flex flex-wrap gap-x-4 gap-y-0.5 text-body">
      {entries.map(([k, v]) => {
        const bad = differs(graded.get(k), v, right);
        return (
          <div key={k} className="flex gap-1.5 max-md:flex-col max-md:gap-0">
            <dt className="text-ink-tertiary">{k.replace(/_/g, " ")}</dt>
            <dd className={cn("tabular", bad ? "font-medium text-rejected" : "text-ink")}>{show(graded.get(k), k, v)}</dd>
          </div>
        );
      })}
    </dl>
  );
}

/**
 * The two runs, step by step, side by side: like a diff, so the step where the agent left the team's path is the row
 * that is marked. Steps line up by what was done, in the order the team did them.
 */
function Compare({ c, task }: { c: CaseView; task: TaskView }) {
  const right = c.outcome?.fields;
  const order: string[] = [];
  // Model calls are trace, not steps: the comparison lines up what each side did.
  const ai = spansOf(c.ai).filter((s) => s.kind !== "llm");
  for (const s of [...c.team, ...ai]) if (!order.includes(s.action)) order.push(s.action);
  const find = (steps: Step[], a: string) => steps.find((s) => s.action === a);
  const graded = new Map(task.fields.map((f) => [f.name, f]));
  const wrong = (s?: Step) => !!s && Object.entries(s.fields).some(([k, v]) => differs(graded.get(k), v, right));
  return (
    <div role="table" aria-label="The team's steps and the agent's, side by side" className="overflow-hidden rounded-card border border-border">
      <div role="row" className="grid grid-cols-[11rem_minmax(0,1fr)_minmax(0,1fr)] border-b border-border bg-section text-small max-md:grid-cols-[5.5rem_minmax(0,1fr)_minmax(0,1fr)]">
        <span role="columnheader" className="px-3 py-2 text-ink-tertiary">Step</span>
        <span role="columnheader" className="flex items-center gap-2 border-l border-border px-3 py-2"><Users className="size-3.5 text-ink-tertiary" aria-hidden /><span className="font-medium text-ink">Team</span><span className="text-ink-tertiary max-md:hidden">ran as usual</span></span>
        <span role="columnheader" className="flex items-center gap-2 border-l border-border px-3 py-2"><AgentAvatar id={task.agentId ?? task.id} name={task.agent ?? "Agent"} size={16} /><span className="font-medium text-ink">Agent</span><span className="text-ink-tertiary max-md:hidden">{c.ai.some((x) => (x as { answer?: string }).answer && (x as { answer?: string }).answer !== "captured") ? "acted at its autonomy level" : "captured, never sent"}</span></span>
      </div>
      {order.map((a, i) => {
        const t = find(c.team, a);
        const x = find(ai, a);
        const first = c.grade.status === "graded" && c.grade.where === a;
        return (
          <div role="row" key={a} className="grid grid-cols-[11rem_minmax(0,1fr)_minmax(0,1fr)] border-b border-border last:border-b-0 max-md:grid-cols-[5.5rem_minmax(0,1fr)_minmax(0,1fr)]">
            <span role="cell" className="flex items-center gap-2 px-3 py-2.5 max-md:px-3">
              <span className="tabular w-4 shrink-0 text-small text-ink-tertiary">{i + 1}</span>
              <span className="text-body text-ink">{stepLabel(a)}</span>
            </span>
            <span role="cell" className={cn("flex items-center border-l border-border px-3 py-2.5", wrong(t) && "bg-rejected-tint/40")}><Fields step={t} task={task} right={right} /></span>
            <span role="cell" className={cn("relative flex flex-col justify-center border-l border-border px-3 py-2.5", wrong(x) && "bg-rejected-tint/60")}>
              {first && <span className="absolute inset-y-0 left-0 w-0.5 bg-rejected-solid" aria-hidden />}
              <Fields step={x} task={task} right={right} />
              {first && <span className="mt-1 block text-micro font-medium text-rejected">First error</span>}
            </span>
          </div>
        );
      })}
      <div role="row" className="grid grid-cols-[11rem_minmax(0,1fr)] border-t border-border bg-section max-md:grid-cols-[5.5rem_minmax(0,1fr)]">
        <span role="cell" className="flex items-center px-3 py-2.5 text-body font-medium text-ink">Outcome</span>
        <span role="cell" className="flex items-center border-l border-border px-3 py-2.5">
          {right ? (
            <dl className="flex flex-wrap gap-x-5 gap-y-1 text-body">
              {task.fields.map((f) => (
                <div key={f.name} className="flex gap-1.5">
                  <dt className="text-ink-tertiary">{f.name.replace(/_/g, " ")}</dt>
                  <dd className="tabular font-medium text-ink">{show(f, f.name, right[f.name])}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <span className="text-small text-ink-tertiary">Still open. Scored once its outcome reaches {task.reads?.outcomes ?? "the system of record"}.</span>
          )}
        </span>
      </div>
    </div>
  );
}

const ANSWER_WORDS: Record<string, string> = { captured: "captured and answered, never sent", held: "held for a person", allowed: "allowed by the workflow's level" };

/** What happened to the case, in order: opened, each step the agent tried and how it was answered, the outcome. */
function activity(c: CaseView) {
  const out: { text: React.ReactNode; at?: string; tone?: "good" | "bad" }[] = [];
  out.push({ text: <>Opened, {c.source === "live" ? "live, with the agent in shadow" : "imported as a past case"}</>, at: c.openedAt });
  for (const s of spansOf(c.ai)) {
    if (s.kind === "llm") continue;
    if (s.kind === "read") {
      out.push({ text: <><b className="font-medium text-ink">Agent</b> read {stepLabel(s.action).toLowerCase().replace(/^read |^look up /, "")}</>, at: s.at });
      continue;
    }
    const answer = s.answer ?? (c.source === "live" ? "captured" : undefined);
    out.push({ text: <><b className="font-medium text-ink">Agent</b> tried {stepLabel(s.action).toLowerCase()}{answer ? `, ${ANSWER_WORDS[answer] ?? answer}` : ""}</>, at: s.at });
  }
  if (c.outcome) {
    const g = c.grade;
    out.push({ text: <><b className="font-medium text-ink">Outcome</b> recorded{c.outcome.changed ? `, changed after closing: ${c.outcome.changed.toLowerCase()}` : ""}</>, at: c.closedAt, tone: g.status === "graded" && g.ai === "wrong" ? "bad" : "good" });
  }
  return out;
}

/** One case, handled twice. The team's steps ran as usual. The AI's were captured, answered, and never sent. */
export function CaseDetail({ id }: { id: string }) {
  const { data, error } = useCase(id);
  if (error) return <><PageHeader title="Case" /><InlineState className="px-4 py-12" title="This case did not load." description="Check your connection and reload the page." /></>;
  if (data === undefined) return <PageLoading title="Case" />;
  if (data === null) return <><PageHeader title="Case" /><InlineState className="px-4 py-12" title="No such case." description={<Link href="/cases" className="underline">Every case</Link>} /></>;
  const { case: c, task } = data;
  return <CaseBody c={c} task={task} />;
}

/** K and J step to the newer and older case of the same task, in the order the task's page lists them. */
function useNeighbours(c: CaseView) {
  const router = useRouter();
  const list = useTask(c.taskId).data?.cases ?? [];
  const i = list.findIndex((x) => x.id === c.id);
  const newer = i > 0 ? list[i - 1] : undefined;
  const older = i >= 0 ? list[i + 1] : undefined;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e) || overlayOpen()) return;
      const k = e.key.toLowerCase();
      const to = k === "j" ? older : k === "k" ? newer : undefined;
      if (to) {
        e.preventDefault();
        router.push(`/cases/${to.id}`);
      } else if (e.key === "Escape") router.push(`/tasks/${c.taskId}`);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [newer, older, router, c.taskId]);
  return { newer, older, go: (x: CaseView) => router.push(`/cases/${x.id}`) };
}

function CaseBody({ c, task }: { c: CaseView; task: TaskView }) {
  const g = c.grade;
  const n = useNeighbours(c);
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const view = (["compare", "activity"].includes(params.get("view") ?? "") ? params.get("view") : "trace") as "trace" | "compare" | "activity";
  const go = (v: string) => router.replace(v === "trace" ? path : `${path}?view=${v}`, { scroll: false });
  return (
    <>
      <Crumbs
        views={
          <>
            <ViewTab active={view === "trace"} onClick={() => go("trace")}>Trace</ViewTab>
            <ViewTab active={view === "compare"} onClick={() => go("compare")}>Compare</ViewTab>
            <ViewTab active={view === "activity"} onClick={() => go("activity")}>Activity</ViewTab>
          </>
        }
        trail={[{ label: "Workflows", href: "/tasks" }, { label: task.name, href: `/tasks/${task.id}` }, { label: c.ref }]}
        actions={
          <>
            <Tooltip content="Newer case" shortcut="K">
              <IconButton label="Newer case" variant="ghost" disabled={!n.newer} onClick={() => n.newer && n.go(n.newer)}><ChevronUp /></IconButton>
            </Tooltip>
            <Tooltip content="Older case" shortcut="J">
              <IconButton label="Older case" variant="ghost" disabled={!n.older} onClick={() => n.older && n.go(n.older)}><ChevronDown /></IconButton>
            </Tooltip>
          </>
        }
      />
      {view === "trace" ? (
        <>
          <div className="border-b border-border px-5 pb-4 pt-5 max-md:px-4">
          <p className="tabular text-small text-ink-tertiary">{c.ref}</p>
          <h1 className="mt-0.5 text-[22px] font-semibold leading-8 tracking-[-0.02em] text-ink">{c.title ?? c.ref}</h1>
          <p className="mt-1 max-w-3xl text-body text-ink-secondary">
            {g.status === "open"
              ? "Still open. Both runs are recorded and are scored when the outcome arrives."
              : g.where
                ? <>The agent first left the right path at <b className="font-medium text-ink">{stepLabel(g.where).toLowerCase()}</b>, on {g.aiMisses.join(" and ")}.{g.team === "wrong" ? " The team was wrong too." : ""}</>
                : g.team === "wrong"
                  ? "The agent was right and the team was not. This case counts as a team error the agent would have caught."
                  : "The agent and the team both matched the outcome."}
          </p>
          {c.outcome?.changed && (
            <p className="mt-4 flex items-start gap-2 rounded-control bg-reversed-tint px-3 py-2 text-small text-ink">
              <History className="mt-0.5 size-3.5 shrink-0 text-ink-secondary" aria-hidden />
              <span><b className="font-medium">Changed after closing.</b> {c.outcome.changed}. Both sides are scored against the final outcome.</span>
            </p>
          )}
          </div>
          <TraceView c={c} task={task} />
        </>
      ) : (
      <div className="flex min-h-0 flex-1 max-xl:flex-col max-xl:overflow-y-auto">
        <div className="min-w-0 flex-1 overflow-y-auto max-xl:overflow-visible"><div className="mx-auto max-w-[880px] px-8 pb-12 pt-8 max-md:px-4">
          <p className="tabular text-small text-ink-tertiary">{c.ref}</p>
          <h1 className="mt-0.5 text-[22px] font-semibold leading-8 tracking-[-0.02em] text-ink">{c.title ?? c.ref}</h1>
          <p className="mt-2 max-w-3xl text-body text-ink-secondary">
            {g.status === "open"
              ? "Still open. Both runs are recorded and are scored when the outcome arrives."
              : g.where
                ? <>The agent first left the right path at <b className="font-medium text-ink">{stepLabel(g.where).toLowerCase()}</b>, on {g.aiMisses.join(" and ")}.{g.team === "wrong" ? " The team was wrong too." : ""}</>
                : g.team === "wrong"
                  ? "The agent was right and the team was not. This case counts as a team error the agent would have caught."
                  : "The agent and the team both matched the outcome."}
          </p>
          {c.outcome?.changed && (
            <p className="mt-4 flex items-start gap-2 rounded-control bg-reversed-tint px-3 py-2 text-small text-ink">
              <History className="mt-0.5 size-3.5 shrink-0 text-ink-secondary" aria-hidden />
              <span><b className="font-medium">Changed after closing.</b> {c.outcome.changed}. Both sides are scored against the final outcome.</span>
            </p>
          )}
          {view === "compare" ? <div className="mt-6" data-tour="compare"><Compare c={c} task={task} /></div> : (
          <section className="mt-6">
            <h2 className="mb-2 flex h-7 items-center text-body font-medium text-ink">Activity</h2>
            <ol className="relative flex flex-col before:absolute before:bottom-3 before:left-[3px] before:top-3 before:w-px before:bg-border">
              {activity(c).map((e, i) => (
                <li key={i} className="relative flex min-h-8 items-center gap-3 pl-5 text-body">
                  <span aria-hidden className={cn("absolute left-0 size-[7px] rounded-full ring-2 ring-panel", e.tone === "bad" ? "bg-rejected-solid" : e.tone === "good" ? "bg-approved-solid" : "bg-border-strong")} />
                  <span className="min-w-0 flex-1 truncate text-ink-secondary">{e.text}</span>
                  {e.at && <span className="tabular shrink-0 text-small text-ink-tertiary">{formatShortDate(e.at)}</span>}
                </li>
              ))}
            </ol>
            <p className="mt-3 flex items-center gap-2 text-small text-ink-tertiary">
              <Lock className="size-3.5" aria-hidden /> Warg sends nothing itself. Every step the agent tried is on the record, with how it was answered.
            </p>
          </section>
          )}
        </div></div>
        <PropertiesPanel>
          <PropertyGroup title="Result">
            <Property label="Team"><SideResult grade={g} side="team" /></Property>
            <Property label="Agent"><SideResult grade={g} side="ai" /></Property>
            {g.status === "graded" && g.where && <Property label="First error"><span>{stepLabel(g.where)}</span></Property>}
          </PropertyGroup>
          <PropertyGroup title="Properties">
            <Property label="Workflow"><QuietLink href={`/tasks/${task.id}`}>{task.name}</QuietLink></Property>
            <Property label="Source"><span className={cn("size-1.5 rounded-full", c.source === "live" ? "bg-accent" : "bg-ink-tertiary/50")} aria-hidden /><span>{c.source === "live" ? "Live, in shadow" : "Past case"}</span></Property>
            {c.openedAt && <Property label="Opened"><span>{formatLongDate(c.openedAt)}</span></Property>}
            {c.closedAt && <Property label="Closed"><span>{formatLongDate(c.closedAt)}</span></Property>}
            {task.reads && <Property label="Outcome from"><span>{task.reads.outcomes}</span></Property>}
          </PropertyGroup>
          <p className="flex items-center gap-1.5 text-small text-ink-tertiary"><Kbd>J</Kbd><Kbd>K</Kbd> next and previous case, <Kbd>Esc</Kbd> back</p>
        </PropertiesPanel>
      </div>
      )}
    </>
  );
}
