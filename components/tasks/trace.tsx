"use client";

import { ArrowUpRight, BookOpen, Bot, Check, ChevronDown, Database, Sparkles, X } from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { formatCount } from "@/lib/format";
import { spansOf, stepLabel, type CaseView, type GradeField, type TaskView, type TraceSpan } from "@/lib/tasks";

/**
 * The agent's work on one case, as a trace: every model call, every read and every action, in order, with how long each
 * took, what went in and what came out. The tree on the left, the selected span on the right, as Braintrust and
 * LangSmith read a trace. An action is scored against the outcome right where it happened.
 */

const ms = (n?: number) => (n == null ? "" : n < 1000 ? `${Math.round(n)}ms` : `${(n / 1000).toFixed(n < 10_000 ? 2 : 1)}s`);
/** Below a tenth of a cent, a cost reads as under the smallest step shown. */
const TINY = 0.001;
const usd = (n?: number) => (n == null ? "" : n < TINY ? `under $${TINY}` : `$${n.toFixed(n < 0.1 ? 4 : 2)}`);
const KIND = {
  llm: { icon: Sparkles, word: "Model call", tone: "bg-[#6250d6]" },
  read: { icon: Database, word: "Read", tone: "bg-ink-tertiary" },
  write: { icon: ArrowUpRight, word: "Action", tone: "bg-accent" },
} as const;
const kindOf = (s: TraceSpan) => s.kind ?? (Object.keys(s.fields).length ? "write" : "read");

/** The fields an action set, each checked against the outcome: right, wrong, or not scored. */
function checks(s: TraceSpan, task: TaskView, outcome?: Record<string, string | number | boolean>) {
  if (!outcome) return [];
  return Object.entries(s.fields).map(([k, v]) => {
    const f = task.fields.find((x) => x.name === k);
    if (!f) return { field: k, value: v, scored: false as const };
    const r = outcome[k];
    const ok = f.kind === "amount" ? typeof v === "number" && typeof r === "number" && Math.abs(v - r) <= f.tolerance : v === r;
    return { field: k, value: v, expected: r, ok, scored: true as const, kind: f.kind };
  });
}

const show = (fields: GradeField[], k: string, v: unknown) =>
  typeof v === "number" && fields.find((f) => f.name === k)?.kind === "amount"
    ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(v / 100)
    : typeof v === "boolean"
      ? (v ? "yes" : "no")
      : String(v);

/** JSON, pretty, with keys and values told apart by tone, as a trace viewer shows it. */
export function JsonView({ value, depth = 0 }: { value: unknown; depth?: number }) {
  if (value === null || value === undefined) return <span className="text-ink-tertiary">null</span>;
  if (typeof value === "string") return <span className="text-ink">&quot;{value}&quot;</span>;
  if (typeof value === "number") return <span className="text-approved-ink">{value}</span>;
  if (typeof value === "boolean") return <span className="text-accent">{String(value)}</span>;
  const entries = Array.isArray(value) ? value.map((v, i) => [String(i), v] as const) : Object.entries(value as Record<string, unknown>);
  if (!entries.length) return <span className="text-ink-tertiary">{Array.isArray(value) ? "[]" : "{}"}</span>;
  return (
    <div className={cn(depth > 0 && "pl-4")}>
      {entries.map(([k, v]) => (
        <div key={k} className="flex gap-3">
          <span className="shrink-0 text-[#6250d6] dark:text-[#9085e9]">{k}</span>
          {v && typeof v === "object" ? <div className="min-w-0 flex-1"><JsonView value={v} depth={depth + 1} /></div> : <span className="min-w-0 break-words"><JsonView value={v} depth={depth + 1} /></span>}
        </div>
      ))}
    </div>
  );
}

function Section({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <section className="border-t border-border first:border-t-0">
      <button type="button" onClick={() => setOpen(!open)} className="focus-ring flex h-10 w-full items-center gap-2 px-4 text-left text-small font-medium text-ink-secondary hover:text-ink">
        {title}
        {aside && <span className="font-normal text-ink-tertiary">{aside}</span>}
        <ChevronDown className={cn("ml-auto size-3.5 transition-transform", !open && "-rotate-90")} aria-hidden />
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </section>
  );
}

export function TraceView({ c, task }: { c: CaseView; task: TaskView }) {
  const spans = useMemo(() => spansOf(c.ai), [c.ai]);
  const firstAction = spans.findIndex((s) => kindOf(s) === "write");
  const [picked, setPicked] = useState<number | "root">("root");
  const times = spans.map((s) => (s.at ? Date.parse(s.at) : NaN));
  const known = times.every((t) => Number.isFinite(t));
  const start = known && spans.length ? Math.min(...times) : 0;
  const end = known && spans.length ? Math.max(...spans.map((s, i) => times[i]! + (s.ms ?? 0))) : 1;
  const span = Math.max(1, end - start);
  const total = {
    ms: known && spans.length ? end - start : spans.reduce((n, s) => n + (s.ms ?? 0), 0),
    tokens: spans.reduce((n, s) => n + (s.tokens ? s.tokens.in + s.tokens.out : 0), 0),
    cost: spans.reduce((n, s) => n + (s.cost ?? 0), 0),
    llm: spans.filter((s) => kindOf(s) === "llm").length,
    reads: spans.filter((s) => kindOf(s) === "read").length,
    actions: spans.filter((s) => kindOf(s) === "write").length,
  };
  const outcome = c.outcome?.fields;
  const where = c.grade.status === "graded" ? c.grade.where : undefined;
  const errorAt = where ? spans.findIndex((s) => s.action === where && kindOf(s) === "write") : -1;
  const sel = picked === "root" ? null : spans[picked];
  if (!spans.length) return <p className="px-5 py-12 text-center text-body text-ink-tertiary">No trace yet. The agent&apos;s model calls, reads and actions appear here as it works the case.</p>;
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] max-lg:grid-cols-1" data-tour="trace">
      <div className="min-h-0 overflow-y-auto border-r border-border max-lg:border-r-0 max-lg:border-b">
        <ul role="tree" aria-label="Trace" className="py-1">
          <li role="treeitem" aria-selected={picked === "root"}>
            <button type="button" onClick={() => setPicked("root")} className={cn("focus-ring grid w-full grid-cols-[20px_minmax(0,1fr)_96px] items-center gap-2.5 px-3 py-1.5 text-left", picked === "root" ? "bg-selected" : "hover:bg-hover")}>
              <span className="flex size-5 items-center justify-center rounded-tiny bg-ink text-on-solid"><Bot className="size-3" aria-hidden /></span>
              <span className="min-w-0">
                <span className="block truncate text-body font-medium text-ink">{c.ref}</span>
                <span className="block truncate text-small text-ink-tertiary">{[ms(total.ms), total.tokens ? `${formatCount(total.tokens)} tok` : "", total.cost ? usd(total.cost) : ""].filter(Boolean).join(", ")}</span>
              </span>
              <span aria-hidden className="h-1.5 rounded-full bg-ink/70" />
            </button>
          </li>
          {spans.map((s, i) => {
            const k = kindOf(s);
            const K = KIND[k];
            const left = known ? ((times[i]! - start) / span) * 100 : 0;
            const width = known ? Math.max(1.5, ((s.ms ?? 0) / span) * 100) : 0;
            const bad = i === errorAt;
            return (
              <Fragment key={i}>
                <li role="treeitem" aria-selected={picked === i}>
                  <button type="button" onClick={() => setPicked(i)} className={cn("focus-ring grid w-full grid-cols-[20px_minmax(0,1fr)_96px] items-center gap-2.5 py-1.5 pl-7 pr-3 text-left", picked === i ? "bg-selected" : "hover:bg-hover")}>
                    <span className={cn("relative flex size-5 items-center justify-center rounded-tiny text-on-solid", K.tone)}>
                      <K.icon className="size-3" aria-hidden />
                      {bad && <span aria-label="First error" className="absolute -right-1 -top-1 size-2 rounded-full bg-rejected-solid ring-2 ring-panel" />}
                    </span>
                    <span className="min-w-0">
                      <span className={cn("block truncate text-body", bad ? "text-rejected" : "text-ink")}>{k === "llm" ? (s.model ?? "Model call") : stepLabel(s.action)}</span>
                      <span className="block truncate text-small text-ink-tertiary">
                        {[ms(s.ms), s.tokens ? `${formatCount(s.tokens.in + s.tokens.out)} tok` : "", s.cost ? usd(s.cost) : "", k === "write" && s.answer ? s.answer : "", k === "llm" ? s.text : ""].filter(Boolean).join(", ") || K.word}
                      </span>
                    </span>
                    <span aria-hidden className="relative h-1.5 rounded-full bg-sunken">{known && <span className={cn("absolute inset-y-0 rounded-full", bad ? "bg-rejected-solid" : K.tone)} style={{ left: `${Math.min(98.5, left)}%`, width: `${Math.min(width, 100 - left)}%` }} />}</span>
                  </button>
                </li>
              </Fragment>
            );
          })}
        </ul>
        <p className="border-t border-border px-4 py-2.5 text-small text-ink-tertiary">
          {formatCount(total.llm)} model {total.llm === 1 ? "call" : "calls"}, {formatCount(total.reads)} {total.reads === 1 ? "read" : "reads"}, {formatCount(total.actions)} {total.actions === 1 ? "action" : "actions"}
          {firstAction < 0 ? "" : ""}
        </p>
      </div>
      <div className="min-h-0 overflow-y-auto">
        {!sel ? <RootDetail c={c} task={task} total={total} /> : <SpanDetail s={sel} task={task} outcome={outcome} team={c.team.find((t) => t.action === sel.action)?.fields} bad={picked === errorAt} />}
      </div>
    </div>
  );
}

function Metrics({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-3 gap-x-4 gap-y-3 max-md:grid-cols-2">
      {items.filter(([, v]) => v !== "" && v != null).map(([k, v]) => (
        <div key={k}>
          <dt className="text-small text-ink-tertiary">{k}</dt>
          <dd className="tabular text-body text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function RootDetail({ c, task, total }: { c: CaseView; task: TaskView; total: { ms: number; tokens: number; cost: number; llm: number; reads: number; actions: number } }) {
  const g = c.grade;
  return (
    <div>
      <header className="flex items-center gap-2 px-4 py-3">
        <span className="flex size-5 items-center justify-center rounded-tiny bg-ink text-on-solid"><Bot className="size-3" aria-hidden /></span>
        <h3 className="text-body font-medium text-ink">{task.agent ?? "The agent"} on {c.ref}</h3>
      </header>
      <Section title="Metrics">
        <Metrics items={[["Duration", ms(total.ms)], ["Model calls", formatCount(total.llm)], ["Tokens", total.tokens ? formatCount(total.tokens) : "None"], ["Cost", total.cost ? usd(total.cost) : "None"], ["Reads", formatCount(total.reads)], ["Actions", formatCount(total.actions)]]} />
      </Section>
      <Section title="Scores" aside="against the outcome">
        {g.status === "graded" ? (
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-border bg-border">
            {task.fields.map((f) => {
              const missed = g.aiMisses.includes(f.name);
              return (
                <div key={f.name} className="flex items-center justify-between bg-panel px-3 py-2">
                  <dt className="text-body text-ink-secondary">{f.name.replace(/_/g, " ")}</dt>
                  <dd className={cn("flex items-center gap-1 text-body", missed ? "text-rejected" : "text-approved-ink")}>{missed ? <X className="size-3.5" aria-hidden /> : <Check className="size-3.5" aria-hidden />}{missed ? "0%" : "100%"}</dd>
                </div>
              );
            })}
            {task.fields.length % 2 === 1 && <div aria-hidden className="bg-panel" />}
          </dl>
        ) : (
          <p className="text-body text-ink-tertiary">Scored when the outcome arrives.</p>
        )}
      </Section>
      {c.outcome && (
        <Section title="Outcome" aside={task.reads?.outcomes ? `from ${task.reads.outcomes}` : undefined}>
          <div className="rounded-card border border-border bg-section p-3 font-mono text-small leading-relaxed"><JsonView value={Object.fromEntries(Object.entries(c.outcome.fields).map(([k, v]) => [k, show(task.fields, k, v)]))} /></div>
        </Section>
      )}
    </div>
  );
}

function SpanDetail({ s, task, outcome, team, bad }: { s: TraceSpan; task: TaskView; outcome?: Record<string, string | number | boolean>; team?: Record<string, string | number | boolean>; bad: boolean }) {
  const k = kindOf(s);
  const K = KIND[k];
  const scored = k === "write" ? checks(s, task, outcome) : [];
  return (
    <div>
      <header className="flex items-center gap-2 px-4 py-3">
        <span className={cn("flex size-5 items-center justify-center rounded-tiny text-on-solid", K.tone)}><K.icon className="size-3" aria-hidden /></span>
        <h3 className={cn("text-body font-medium", bad ? "text-rejected" : "text-ink")}>{k === "llm" ? (s.model ?? "Model call") : stepLabel(s.action)}</h3>
        <span className="rounded-tiny bg-sunken px-1.5 py-0.5 text-small text-ink-secondary">{K.word}</span>
        {bad && <span className="rounded-tiny bg-rejected-tint px-1.5 py-0.5 text-small text-rejected">First error</span>}
        {k === "write" && s.answer && <span className="ml-auto text-small text-ink-tertiary">{s.answer === "captured" ? "Captured, never sent" : s.answer === "held" ? "Held for a person" : "Allowed"}</span>}
      </header>
      <Section title="Metrics">
        <Metrics items={[["Start", s.at ? new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit", timeZone: "America/New_York" }).format(new Date(s.at)) : ""], ["Duration", ms(s.ms)], ["Model", s.model ?? ""], ["Prompt tokens", s.tokens ? formatCount(s.tokens.in) : ""], ["Completion tokens", s.tokens ? formatCount(s.tokens.out) : ""], ["Cost", s.cost ? usd(s.cost) : ""]]} />
      </Section>
      {scored.length > 0 && (
        <Section title="Scores" aside="against the outcome">
          <ul className="overflow-hidden rounded-card border border-border">
            {scored.map((x) => (
              <li key={x.field} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-3 py-2 text-body last:border-b-0">
                <span className="min-w-0">
                  <span className="text-ink-secondary">{x.field.replace(/_/g, " ")}</span> <span className="tabular text-ink">{show(task.fields, x.field, x.value)}</span>
                  {x.scored && !x.ok && <span className="text-ink-tertiary">, outcome {show(task.fields, x.field, x.expected)}</span>}
                  {team && x.field in team && team[x.field] !== x.value && <span className="text-ink-tertiary">, your team {show(task.fields, x.field, team[x.field])}</span>}
                </span>
                {x.scored ? (
                  <span className={cn("flex items-center gap-1", x.ok ? "text-approved-ink" : "text-rejected")}>{x.ok ? <Check className="size-3.5" aria-hidden /> : <X className="size-3.5" aria-hidden />}{x.ok ? "Right" : "Wrong"}</span>
                ) : (
                  <span className="text-small text-ink-tertiary">Not scored</span>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}
      {s.text && (
        <Section title="Reasoning">
          <p className="flex gap-2 text-body text-ink"><BookOpen className="mt-0.5 size-3.5 shrink-0 text-ink-tertiary" aria-hidden />{s.text}</p>
        </Section>
      )}
      <Section title="Input">
        <div className="rounded-card border border-border bg-section p-3 font-mono text-small leading-relaxed">{s.input === undefined ? <span className="text-ink-tertiary">Not recorded</span> : <JsonView value={s.input} />}</div>
      </Section>
      <Section title="Output" aside={k === "write" && s.answer === "captured" ? "the reply Warg gave in shadow" : undefined}>
        <div className="rounded-card border border-border bg-section p-3 font-mono text-small leading-relaxed">{s.output === undefined ? <span className="text-ink-tertiary">Not recorded</span> : <JsonView value={s.output} />}</div>
      </Section>
    </div>
  );
}
