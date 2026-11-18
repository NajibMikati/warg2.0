"use client";

import { ArrowRight, EyeOff, Inbox } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, InlineState, Input, Kbd, toast } from "@/components/ui";
import { PageHeader, PageLoading } from "@/components/shell/page-header";
import { cn } from "@/lib/cn";
import { formatShortDate } from "@/lib/format";
import { isTyping, overlayOpen } from "@/lib/keyboard";
import { actionsOf, type CaseView, type GradeField, type TaskView } from "@/lib/tasks";
import { decisionOf, type Value } from "@/server/core/grade";
import { SideResult, ViewTab } from "./bits";
import { useCases } from "./use-tasks";
import { logDecision, settleOutcome, useQueue, type QueueItem } from "./use-queue";

/**
 * The team's queue, the way Linear's inbox works: a list on the left, the case on the right, one keystroke to the next.
 * Two jobs. Log what you decided on an open case, so the agent is compared with the work people really do; the agent's
 * answer stays hidden until you have, so your decision is your own. And settle the outcome of a case no system reported,
 * so both sides can be scored.
 */

type Kind = "decide" | "outcome";
const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
const show = (f: GradeField | undefined, v: Value | undefined) => (v === undefined ? "not set" : typeof v === "boolean" ? (v ? "yes" : "no") : typeof v === "number" && f?.kind === "amount" ? money(v) : String(v));
const words = (s: string) => s.replace(/_/g, " ");

/** The choices for each exact field: the values its outcomes have taken, most common first. */
function useOptions(task: TaskView | undefined) {
  const { data: cases } = useCases();
  return useMemo(() => {
    const out: Record<string, Value[]> = {};
    if (!task || !cases) return out;
    for (const f of task.fields) {
      if (f.kind !== "exact") continue;
      const n = new Map<string, { v: Value; n: number }>();
      for (const c of cases) {
        if (c.taskId !== task.id) continue;
        const v = c.outcome?.fields[f.name];
        if (v === undefined) continue;
        const k = JSON.stringify(v);
        n.set(k, { v, n: (n.get(k)?.n ?? 0) + 1 });
      }
      out[f.name] = [...n.values()].sort((a, b) => b.n - a.n).slice(0, 6).map((x) => x.v);
    }
    return out;
  }, [cases, task]);
}

function FieldInput({ f, value, onChange, options }: { f: GradeField; value: Value | undefined; onChange: (v: Value | undefined) => void; options: Value[] }) {
  const [other, setOther] = useState(false);
  if (f.kind === "amount")
    return (
      <Input
        type="number"
        min={0}
        step="0.01"
        aria-label={words(f.name)}
        className="w-48"
        value={typeof value === "number" ? String(value / 100) : ""}
        onChange={(e) => onChange(e.target.value === "" ? undefined : Math.round(Number(e.target.value) * 100))}
        icon={<span className="text-small text-ink-tertiary">$</span>}
      />
    );
  return (
    <div role="radiogroup" aria-label={words(f.name)} className="flex flex-wrap items-center gap-1.5">
      {options.map((o) => (
        <button
          key={String(o)}
          type="button"
          role="radio"
          aria-checked={value === o && !other}
          onClick={() => {
            setOther(false);
            onChange(o);
          }}
          className={cn("focus-ring h-7 rounded-control border px-2.5 text-body", value === o && !other ? "border-ink bg-ink text-on-solid" : "border-border-strong text-ink hover:bg-hover")}
        >
          {show(f, o)}
        </button>
      ))}
      {other ? (
        <Input size="sm" autoFocus aria-label={`${words(f.name)}, other`} className="w-40" value={typeof value === "string" ? value : ""} onChange={(e) => onChange(e.target.value || undefined)} />
      ) : (
        <button type="button" onClick={() => { setOther(true); onChange(undefined); }} className="focus-ring h-7 rounded-control px-2 text-body text-ink-tertiary hover:bg-hover hover:text-ink">Other</button>
      )}
    </div>
  );
}

function Answers({ c, task }: { c: CaseView; task: TaskView }) {
  const team = decisionOf(c.team);
  const agent = decisionOf(actionsOf(c.ai));
  return (
    <div className="overflow-hidden rounded-card border border-border">
      <div className="grid grid-cols-[140px_minmax(0,1fr)_minmax(0,1fr)] border-b border-border bg-section text-small text-ink-tertiary">
        <span className="px-3 py-2">Field</span>
        <span className="border-l border-border px-3 py-2">Your team</span>
        <span className="border-l border-border px-3 py-2">The agent</span>
      </div>
      {task.fields.map((f) => (
        <div key={f.name} className="grid grid-cols-[140px_minmax(0,1fr)_minmax(0,1fr)] border-b border-border text-body last:border-b-0">
          <span className="px-3 py-2 text-ink-secondary">{words(f.name)}</span>
          <span className="tabular border-l border-border px-3 py-2 text-ink">{show(f, team[f.name])}</span>
          <span className={cn("tabular border-l border-border px-3 py-2", team[f.name] !== agent[f.name] ? "bg-waiting-tint text-ink" : "text-ink")}>{show(f, agent[f.name])}</span>
        </div>
      ))}
    </div>
  );
}

function Work({ item, live, onDone }: { item: QueueItem; live: boolean; onDone: () => void }) {
  const { c, task, kind } = item;
  const options = useOptions(task);
  const start = kind === "outcome" ? decisionOf(c.team) : {};
  const [values, setValues] = useState<Record<string, Value | undefined>>(start);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<CaseView | null>(null);
  const complete = task.fields.some((f) => values[f.name] !== undefined);
  const submit = async () => {
    if (!complete || busy) return;
    setBusy(true);
    const fields = Object.fromEntries(Object.entries(values).filter(([, v]) => v !== undefined)) as Record<string, Value>;
    const r = kind === "decide" ? await logDecision(live, item, fields, note.trim() || undefined) : await settleOutcome(live, item, fields, note.trim() || undefined);
    setBusy(false);
    if (!r.ok) return toast(r.reason);
    setDone(r.c);
  };
  const submitRef = useRef(submit);
  useEffect(() => {
    submitRef.current = submit;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        if (done) onDone();
        else void submitRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, onDone]);
  return (
    <div className="mx-auto flex max-w-[720px] flex-col gap-6 px-8 pb-12 pt-8 max-md:px-4">
      <header>
        <p className="text-small text-ink-tertiary">{task.name}, <Link href={`/cases/${c.id}`} className="hover:text-ink hover:underline">{c.ref}</Link>, opened {c.openedAt ? formatShortDate(c.openedAt) : ""}</p>
        <h1 className="mt-0.5 text-[22px] font-semibold leading-8 tracking-[-0.02em] text-ink">{c.title ?? c.ref}</h1>
        <p className="mt-1.5 text-body text-ink-secondary">
          {kind === "decide" ? "Record what you decided on this case, the way you would in your own system." : `No outcome has arrived from ${task.reads?.outcomes ?? "the system of record"}. Set what really happened, and both sides are scored against it.`}
        </p>
      </header>
      {done ? (
        <section className="flex flex-col gap-4">
          <div className="flex items-center gap-3 rounded-card border border-border bg-section px-4 py-3 text-body">
            <span className="font-medium text-ink">{kind === "decide" ? "Logged." : "Outcome set."}</span>
            {done.grade.status === "graded" ? (
              <span className="flex items-center gap-4 text-ink-secondary">Team <SideResult grade={done.grade} side="team" /> Agent <SideResult grade={done.grade} side="ai" /></span>
            ) : (
              <span className="text-ink-secondary">Scored when the outcome arrives.</span>
            )}
          </div>
          {actionsOf(done.ai).length > 0 && <Answers c={done} task={task} />}
          <div className="flex items-center gap-2">
            <Button variant="primary" icon={<ArrowRight />} onClick={onDone}>Next case</Button>
            <span className="flex items-center gap-1 text-small text-ink-tertiary"><Kbd>⌘</Kbd><Kbd>Enter</Kbd></span>
          </div>
        </section>
      ) : (
        <section className="flex flex-col gap-5">
          {kind === "outcome" && <Answers c={c} task={task} />}
          <div className="flex flex-col gap-4 rounded-card border border-border p-4">
            <h2 className="text-body font-medium text-ink">{kind === "decide" ? "Your decision" : "What really happened"}</h2>
            {task.fields.map((f) => (
              <div key={f.name} className="grid grid-cols-[140px_minmax(0,1fr)] items-center gap-3 max-md:grid-cols-1">
                <span className="text-body text-ink-secondary">{words(f.name)}</span>
                <FieldInput f={f} value={values[f.name]} onChange={(v) => setValues((x) => ({ ...x, [f.name]: v }))} options={options[f.name] ?? []} />
              </div>
            ))}
            <label className="grid grid-cols-[140px_minmax(0,1fr)] items-start gap-3 max-md:grid-cols-1">
              <span className="pt-1.5 text-body text-ink-secondary">{kind === "decide" ? "Note" : "Changed after closing"}</span>
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder={kind === "decide" ? "Why, if it helps the next person" : "Only if the first answer was reversed or reopened"} className="focus-ring min-h-16 rounded-control border border-border-strong bg-panel px-2.5 py-1.5 text-body text-ink placeholder:text-ink-tertiary" />
            </label>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="primary" loading={busy} disabled={!complete} onClick={() => void submit()}>{kind === "decide" ? "Log decision" : "Set outcome"}</Button>
            <span className="flex items-center gap-1 text-small text-ink-tertiary"><Kbd>⌘</Kbd><Kbd>Enter</Kbd></span>
            {kind === "decide" && actionsOf(c.ai).length > 0 && (
              <span className="ml-auto flex items-center gap-1.5 text-small text-ink-tertiary"><EyeOff className="size-3.5" aria-hidden />The agent&apos;s answer stays hidden until you log yours.</span>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

export function QueueView() {
  const { items, error, live } = useQueue();
  const [kind, setKind] = useState<Kind>("decide");
  // The case on screen. Kept as the item itself, so a case just logged stays open after it leaves the list.
  const [current, setCurrent] = useState<QueueItem | null>(null);
  const list = useMemo(() => (items ?? []).filter((i) => i.kind === kind), [items, kind]);
  const shown = current ?? list[0] ?? null;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e) || overlayOpen()) return;
      const k = e.key.toLowerCase();
      if (k !== "j" && k !== "k") return;
      const i = list.findIndex((x) => x.c.id === shown?.c.id);
      const next = list[Math.max(0, Math.min(list.length - 1, i + (k === "j" ? 1 : -1)))];
      if (next) {
        e.preventDefault();
        setCurrent(next);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [list, shown]);
  const icon = <Inbox aria-hidden strokeWidth={1.75} />;
  if (error) return <><PageHeader title="Queue" icon={icon} /><InlineState className="px-4 py-12" title="The queue did not load." description="Check your connection and reload the page." /></>;
  if (!items) return <PageLoading title="Queue" />;
  const decide = items.filter((i) => i.kind === "decide").length;
  const outcome = items.length - decide;
  const switchTo = (k: Kind) => {
    setKind(k);
    setCurrent(null);
  };
  return (
    <>
      <PageHeader
        title="Queue"
        icon={icon}
        views={
          <>
            <ViewTab active={kind === "decide"} onClick={() => switchTo("decide")} count={decide}>Your decision</ViewTab>
            <ViewTab active={kind === "outcome"} onClick={() => switchTo("outcome")} count={outcome}>Needs an outcome</ViewTab>
          </>
        }
      />
      <div className="flex min-h-0 flex-1 max-md:flex-col">
        <ul aria-label={kind === "decide" ? "Cases waiting for your decision" : "Cases waiting for an outcome"} className="w-[360px] shrink-0 overflow-y-auto border-r border-border max-md:max-h-64 max-md:w-full max-md:border-b max-md:border-r-0">
          {list.map((i) => (
            <li key={i.c.id}>
              <button
                type="button"
                onClick={() => setCurrent(i)}
                className={cn("focus-ring flex w-full flex-col gap-0.5 border-b border-border px-4 py-2.5 text-left", shown?.c.id === i.c.id ? "bg-selected" : "hover:bg-hover")}
              >
                <span className="truncate text-body font-medium text-ink">{i.c.title ?? i.c.ref}</span>
                <span className="truncate text-small text-ink-tertiary">{i.c.ref}, {i.task.name}{i.c.openedAt ? `, ${formatShortDate(i.c.openedAt)}` : ""}</span>
              </button>
            </li>
          ))}
          {!list.length && <li className="px-4 py-10 text-center text-body text-ink-tertiary">{kind === "decide" ? "Nothing waiting for a decision." : "Every case has its outcome."}</li>}
        </ul>
        <div className="min-w-0 flex-1 overflow-y-auto">
          {shown ? (
            <Work key={shown.c.id} item={shown} live={live} onDone={() => setCurrent(list.find((x) => x.c.id !== shown.c.id) ?? null)} />
          ) : (
            <InlineState className="px-4 py-16" title="You are all caught up." description={kind === "decide" ? "New cases appear here as they open." : "Cases appear here when no system reports their outcome."} />
          )}
        </div>
      </div>
    </>
  );
}
