"use client";

import { Check, ChevronDown, Lock } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, Input, Popover, PopoverContent, PopoverTrigger, toast } from "@/components/ui";
import { getUser } from "@/lib/workspace";
import { cn } from "@/lib/cn";
import { formatShortDate } from "@/lib/format";
import { earned } from "@/server/core/ladder";
import { LEVEL_NAMES, LEVELS, pct, stepLabel, type GradeField, type HoldView, type Level, type Limit, type TaskView } from "@/lib/tasks";
import { Property } from "./bits";
import { useLadder } from "./use-ladder";

const LINES: Record<Level, string> = {
  shadow: "Actions are captured and answered, never sent.",
  approve: "Every action waits for a person.",
  limit: "Actions at or under the limit run. The rest wait for a person.",
  auto: "Every action runs.",
};

/** A value as people read it: amounts are cents in the API and dollars on the screen. */
const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
export function limitWords(limit: Limit | null, fields: GradeField[]) {
  if (!limit) return "";
  const f = fields.find((x) => x.name === limit.field);
  return `${limit.field.replace(/_/g, " ")} up to ${f?.kind === "amount" ? money(limit.max) : limit.max.toLocaleString("en-US")}`;
}
export function levelWords(a: TaskView["autonomy"], fields: GradeField[]) {
  if (a.level !== "limit" || !a.limit) return LEVEL_NAMES[a.level];
  const f = fields.find((x) => x.name === a.limit!.field);
  return `Under ${f?.kind === "amount" ? money(a.limit.max) : a.limit.max.toLocaleString("en-US")}`;
}
const fieldValue = (fields: GradeField[], k: string, v: string | number | boolean) => {
  if (typeof v === "boolean") return v ? "yes" : "no";
  if (typeof v === "number" && fields.find((f) => f.name === k)?.kind === "amount") return money(v);
  return String(v);
};

/** Four bars, filled to the level, like a signal meter: how far the agent may act, at a glance. */
export function LevelBars({ level }: { level: Level }) {
  const n = LEVELS.indexOf(level);
  return (
    <span aria-hidden className="flex h-3 items-end gap-[2px]">
      {LEVELS.map((l, i) => (
        <span key={l} className={cn("w-[3px] rounded-[1px]", i <= n && n > 0 ? "bg-ink" : "bg-border-strong")} style={{ height: `${4.5 + i * 2.5}px` }} />
      ))}
    </span>
  );
}

/**
 * The workflow's autonomy, as one property. It opens the ladder: four levels, the current one checked, the ones the
 * evidence does not support locked with the reason. Choosing a level says what changes; nothing happens until Apply.
 */
export function AutonomyProperty({ task }: { task: TaskView }) {
  const { autonomy, setLevel } = useLadder(task);
  const amounts = task.fields.filter((f) => f.kind === "amount");
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<Level>(autonomy.level);
  const [field, setField] = useState(autonomy.limit?.field ?? amounts[0]?.name ?? "");
  const kind = task.fields.find((f) => f.name === field)?.kind;
  const [max, setMax] = useState(() => (autonomy.limit ? String(kind === "amount" ? autonomy.limit.max / 100 : autonomy.limit.max) : ""));
  const [busy, setBusy] = useState(false);
  const limit: Limit | null = field && Number(max) > 0 ? { field, max: kind === "amount" ? Math.round(Number(max) * 100) : Number(max) } : null;
  const sameLimit = Boolean(limit && autonomy.limit && limit.field === autonomy.limit.field && limit.max === autonomy.limit.max);
  // The rule the API applies. For the current limit, the API's own verdict under it; for a new one, the API decides.
  const lock = (l: Level) => {
    if (l === "limit") {
      if (!amounts.length) return "This workflow has no amount to set a limit on.";
      if (sameLimit && autonomy.under_limit) {
        const r = earned("limit", task.verdict, autonomy.under_limit);
        return r.ok ? null : r.reason;
      }
      return null;
    }
    const r = earned(l, task.verdict);
    return r.ok ? null : r.reason;
  };
  const changed = picked !== autonomy.level || (picked === "limit" && !sameLimit);
  const apply = async () => {
    setBusy(true);
    const r = await setLevel(picked, picked === "limit" ? limit : null);
    setBusy(false);
    if (!r.ok) {
      toast("Not yet.", { body: r.reason });
      return;
    }
    toast(`${task.name}: ${picked === "limit" ? limitWords(limit, task.fields) : LEVEL_NAMES[picked]}.`, { body: LINES[picked] });
    setOpen(false);
  };
  const by = autonomy.changed_by === "warg" ? "Warg" : autonomy.changed_by ? (getUser(autonomy.changed_by)?.name ?? "a person") : null;
  return (
    <div data-tour="ladder">
      <Property label="Autonomy">
        <Popover
          open={open}
          onOpenChange={(o) => {
            setOpen(o);
            if (o) setPicked(autonomy.level);
          }}
        >
          <PopoverTrigger asChild>
            <button type="button" className="focus-ring -ml-1.5 flex h-7 min-w-0 items-center gap-2 rounded-control px-1.5 text-ink hover:bg-hover">
              <LevelBars level={autonomy.level} />
              <span className="truncate">{levelWords(autonomy, task.fields)}</span>
              <ChevronDown className="size-3.5 shrink-0 text-ink-tertiary" aria-hidden />
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" width={312} className="p-1">
            <div role="radiogroup" aria-label="Autonomy level" className="flex flex-col">
              {LEVELS.map((l) => {
                const locked = lock(l);
                const on = picked === l;
                return (
                  <button
                    key={l}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    aria-disabled={Boolean(locked) || undefined}
                    onClick={() => !locked && setPicked(l)}
                    className={cn("focus-ring flex items-start gap-2.5 rounded-control px-2 py-1.5 text-left", on ? "bg-selected" : "hover:bg-hover", locked && "cursor-not-allowed hover:bg-transparent")}
                  >
                    <span className="mt-1"><LevelBars level={l} /></span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block text-body", locked ? "text-ink-tertiary" : "text-ink")}>{LEVEL_NAMES[l]}</span>
                      <span className="block text-small text-ink-tertiary">{locked ?? LINES[l]}</span>
                    </span>
                    {locked ? <Lock className="mt-0.5 size-3.5 text-ink-tertiary" aria-hidden /> : autonomy.level === l ? <Check className="mt-0.5 size-3.5 text-ink-secondary" aria-hidden /> : null}
                  </button>
                );
              })}
            </div>
            {picked === "limit" && amounts.length > 0 && (
              <div className="mx-1 mt-1 flex items-center gap-2 border-t border-border px-1 pt-2">
                {amounts.length > 1 ? (
                  <select aria-label="Field to limit" value={field} onChange={(e) => setField(e.target.value)} className="focus-ring h-7 rounded-control border border-border-strong bg-panel px-1.5 text-body text-ink">
                    {amounts.map((f) => <option key={f.name} value={f.name}>{f.name.replace(/_/g, " ")}</option>)}
                  </select>
                ) : (
                  <span className="text-body text-ink-secondary">{field.replace(/_/g, " ")}</span>
                )}
                <span className="text-body text-ink-secondary">up to</span>
                <Input size="sm" type="number" min={0} aria-label="Limit" className="w-28" value={max} onChange={(e) => setMax(e.target.value)} icon={kind === "amount" ? <span className="text-small text-ink-tertiary">$</span> : undefined} />
              </div>
            )}
            <div className="mx-1 mt-1 flex items-center justify-between gap-2 border-t border-border px-1 pb-1 pt-2">
              <span className="text-small text-ink-tertiary">Checked again as outcomes arrive.</span>
              <Button size="sm" variant="primary" loading={busy} disabled={!changed || (picked === "limit" && !limit)} onClick={() => void apply()}>Apply</Button>
            </div>
          </PopoverContent>
        </Popover>
      </Property>
      {autonomy.level === "limit" && autonomy.under_limit && (
        <p className="pb-1 pl-[109px] text-small text-ink-tertiary">Proven {pct(autonomy.under_limit.lower)} on {autonomy.under_limit.graded.toLocaleString("en-US")} cases under it</p>
      )}
      {by && autonomy.changed_at && (
        <p className="pb-1 pl-[109px] text-small text-ink-tertiary">{autonomy.changed_by === "warg" ? `Stepped down by Warg, ${formatShortDate(autonomy.changed_at)}` : `Set by ${by}, ${formatShortDate(autonomy.changed_at)}`}</p>
      )}
    </div>
  );
}

/** The actions held for a person on this workflow, oldest first, each approved or rejected where it is. */
export function HoldsList({ task }: { task: TaskView }) {
  const { holds, decide } = useLadder(task);
  const waiting = holds.filter((h) => h.status === "pending");
  const act = async (h: HoldView, d: "approve" | "reject") => {
    const r = await decide(h, d);
    toast(r.ok ? (d === "approve" ? `Approved. The agent runs ${stepLabel(h.action).toLowerCase()}.` : "Rejected. The agent is told it may not.") : r.reason);
  };
  if (!waiting.length) return <p className="px-5 py-12 text-center text-body text-ink-tertiary">Nothing is waiting. Actions the workflow&apos;s level holds appear here as the agent asks.</p>;
  return (
    <ul data-tour="holds" aria-label="Waiting for a person">
      {waiting.map((h) => (
        <li key={h.id} className="grid h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border px-5 hover:bg-hover max-md:px-4">
          <div className="flex min-w-0 items-baseline gap-2.5 text-body">
            <span className="shrink-0 font-medium text-ink">{stepLabel(h.action)}</span>
            <span className="tabular truncate text-ink-secondary">{Object.entries(h.fields).map(([k, v]) => `${k.replace(/_/g, " ")} ${fieldValue(task.fields, k, v)}`).join(", ")}</span>
            <Link href={`/cases/${h.case_id}`} className="focus-ring shrink-0 truncate rounded-tiny text-ink-tertiary hover:text-ink max-md:hidden">{h.ref ?? h.case_id}{h.title ? `, ${h.title}` : ""}</Link>
          </div>
          <div className="flex gap-1.5">
            <Button size="sm" variant="ghost" onClick={() => void act(h, "reject")}>Reject</Button>
            <Button size="sm" variant="outline" onClick={() => void act(h, "approve")}>Approve</Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
