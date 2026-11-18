"use client";

import { Check, Lock } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, Input, toast, Tooltip } from "@/components/ui";
import { getUser } from "@/lib/data";
import { cn } from "@/lib/cn";
import { formatShortDate } from "@/lib/format";
import { earned } from "@/server/core/ladder";
import { LEVEL_NAMES, LEVELS, pct, stepLabel, type GradeField, type HoldView, type Level, type Limit, type TaskView } from "@/lib/tasks";
import { PropertyGroup, SectionTitle } from "./bits";
import { useLadder } from "./use-ladder";

const LINES: Record<Level, string> = {
  shadow: "Every action is captured and answered, and never sent.",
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

/**
 * The ladder, in the workflow's properties panel. Four rungs; the current one is marked. A rung the evidence does not
 * support is locked, and says what is missing. Choosing a rung shows what will change, and nothing happens until Apply.
 */
export function LadderPanel({ task }: { task: TaskView }) {
  const { autonomy, setLevel } = useLadder(task);
  const amounts = task.fields.filter((f) => f.kind === "amount");
  const [picked, setPicked] = useState<Level | null>(null);
  const [field, setField] = useState(autonomy.limit?.field ?? amounts[0]?.name ?? "");
  const kind = task.fields.find((f) => f.name === field)?.kind;
  const [max, setMax] = useState(() => (autonomy.limit ? String(kind === "amount" ? autonomy.limit.max / 100 : autonomy.limit.max) : ""));
  const [busy, setBusy] = useState(false);
  const limit: Limit | null = field && Number(max) > 0 ? { field, max: kind === "amount" ? Math.round(Number(max) * 100) : Number(max) } : null;
  const sameLimit = limit && autonomy.limit && limit.field === autonomy.limit.field && limit.max === autonomy.limit.max;
  // The same rule the API applies. For the current limit, the API's own verdict under it; for a new one, the API decides.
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
  const target = picked ?? autonomy.level;
  const changed = picked !== null && (picked !== autonomy.level || (picked === "limit" && !sameLimit));
  const apply = async () => {
    if (!picked) return;
    setBusy(true);
    const r = await setLevel(picked, picked === "limit" ? limit : null);
    setBusy(false);
    if (!r.ok) {
      toast("Not yet.", { body: r.reason });
      return;
    }
    toast(`${task.name}: ${LEVEL_NAMES[picked]}.`, { body: picked === "limit" ? `${LINES.limit} The limit is ${limitWords(limit, task.fields)}.` : LINES[picked] });
    setPicked(null);
  };
  const by = autonomy.changed_by === "warg" ? "Warg" : autonomy.changed_by ? (getUser(autonomy.changed_by)?.name ?? "a person") : null;
  return (
    <div data-tour="ladder">
    <PropertyGroup title="Autonomy">
      <div role="radiogroup" aria-label="Autonomy level" className="flex flex-col gap-1">
        {LEVELS.map((l, i) => {
          const locked = lock(l);
          const current = autonomy.level === l;
          const on = target === l;
          return (
            <Tooltip key={l} content={locked ?? LINES[l]}>
              <button
                type="button"
                role="radio"
                aria-checked={on}
                aria-disabled={Boolean(locked) || undefined}
                onClick={() => !locked && setPicked(l === autonomy.level && l !== "limit" ? null : l)}
                className={cn(
                  "focus-ring flex items-center gap-2.5 rounded-control px-2 py-1.5 text-left text-body",
                  on ? "bg-selected text-ink" : "text-ink-secondary hover:bg-hover",
                  locked && "cursor-not-allowed text-ink-tertiary hover:bg-transparent",
                )}
              >
                <span className={cn("tabular flex size-5 shrink-0 items-center justify-center rounded-full text-micro", current ? "bg-accent text-on-solid" : "bg-sunken text-ink-tertiary")}>
                  {locked ? <Lock className="size-3" aria-hidden /> : current ? <Check className="size-3" aria-hidden /> : i + 1}
                </span>
                <span className="flex-1">{l === "limit" && autonomy.level === "limit" ? levelWords(autonomy, task.fields) : LEVEL_NAMES[l]}</span>
                {current && <span className="text-micro text-ink-tertiary">Now</span>}
              </button>
            </Tooltip>
          );
        })}
      </div>
      {target === "limit" && amounts.length > 0 && (
        <div className="mt-2 flex items-center gap-2 pl-2">
          {amounts.length > 1 && (
            <select aria-label="Field to limit" value={field} onChange={(e) => setField(e.target.value)} className="focus-ring h-8 rounded-control border border-border-strong bg-panel px-2 text-small text-ink">
              {amounts.map((f) => (
                <option key={f.name} value={f.name}>{f.name.replace(/_/g, " ")}</option>
              ))}
            </select>
          )}
          <span className="text-small text-ink-secondary">{amounts.length > 1 ? "up to" : `${field.replace(/_/g, " ")} up to`}</span>
          <Input size="sm" type="number" min={0} aria-label="Limit" className="w-28" value={max} onChange={(e) => { setMax(e.target.value); setPicked("limit"); }} icon={kind === "amount" ? <span className="text-small text-ink-tertiary">$</span> : undefined} />
        </div>
      )}
      {autonomy.level === "limit" && autonomy.under_limit && !changed && (
        <p className="mt-2 pl-2 text-small text-ink-tertiary">
          Proven {pct(autonomy.under_limit.lower)} on {autonomy.under_limit.graded.toLocaleString("en-US")} cases under the limit, target {pct(task.bar, 0)}.
        </p>
      )}
      {changed && (
        <div className="mt-3 flex flex-col gap-2 rounded-control border border-border bg-section p-3">
          <p className="text-small text-ink">{picked === "limit" ? `${LINES.limit} Limit: ${limitWords(limit, task.fields) || "set one above"}.` : LINES[picked!]}</p>
          <p className="text-micro text-ink-tertiary">Warg checks the evidence when you apply, and steps the workflow down to Approve each if it stops holding.</p>
          <div className="flex gap-2">
            <Button size="sm" variant="primary" loading={busy} disabled={picked === "limit" && !limit} onClick={() => void apply()}>Apply</Button>
            <Button size="sm" variant="ghost" onClick={() => setPicked(null)}>Cancel</Button>
          </div>
        </div>
      )}
      {by && autonomy.changed_at && !changed && (
        <p className="mt-2 pl-2 text-small text-ink-tertiary">
          {autonomy.changed_by === "warg" ? `Stepped down by Warg on ${formatShortDate(autonomy.changed_at)}: the evidence stopped holding.` : `Set by ${by} on ${formatShortDate(autonomy.changed_at)}.`}
        </p>
      )}
    </PropertyGroup>
    </div>
  );
}

/** The writes held for a person on this workflow, oldest first, each approved or rejected where it is. */
export function HoldsSection({ task }: { task: TaskView }) {
  const { autonomy, holds, decide } = useLadder(task);
  const waiting = holds.filter((h) => h.status === "pending");
  const decided = holds.filter((h) => h.status !== "pending");
  if (autonomy.level !== "approve" && autonomy.level !== "limit" && !waiting.length) return null;
  const act = async (h: HoldView, d: "approve" | "reject") => {
    const r = await decide(h, d);
    toast(r.ok ? (d === "approve" ? `Approved. The agent runs ${stepLabel(h.action).toLowerCase()}.` : "Rejected. The agent is told it may not.") : r.reason);
  };
  return (
    <section className="border-t border-border px-8 py-6 max-md:px-4" aria-label="Waiting for a person" data-tour="holds">
      <SectionTitle aside={decided.length ? `${decided.length} decided` : undefined}>Waiting for a person</SectionTitle>
      {waiting.length ? (
        <ul className="flex flex-col">
          {waiting.map((h) => (
            <li key={h.id} className="grid min-h-12 grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border py-2 last:border-b-0">
              <div className="min-w-0">
                <div className="flex min-w-0 items-baseline gap-2">
                  <span className="text-body font-medium text-ink">{stepLabel(h.action)}</span>
                  <span className="tabular truncate text-small text-ink-secondary">
                    {Object.entries(h.fields).map(([k, v]) => `${k.replace(/_/g, " ")} ${fieldValue(task.fields, k, v)}`).join(", ")}
                  </span>
                </div>
                <Link href={`/cases/${h.case_id}`} className="focus-ring rounded-tiny text-small text-ink-tertiary hover:text-ink">
                  {h.ref ?? h.case_id}{h.title ? `, ${h.title}` : ""}
                </Link>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => void act(h, "reject")}>Reject</Button>
                <Button size="sm" variant="primary" onClick={() => void act(h, "approve")}>Approve</Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body text-ink-tertiary">Nothing is waiting. Actions the level holds appear here as the agent asks.</p>
      )}
    </section>
  );
}
