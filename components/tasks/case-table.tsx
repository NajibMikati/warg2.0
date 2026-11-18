"use client";

import Link from "next/link";
import { memo } from "react";
import { cn } from "@/lib/cn";
import { formatShortDate } from "@/lib/format";
import { spansOf, stepLabel, type CaseView, type GradeField, type TaskView } from "@/lib/tasks";
import { decisionOf, matches, type Value } from "@/server/core/grade";
import { RESULT_WORDS, ResultDot, resultOf } from "./bits";

/**
 * Cases as a table of their data: for each field the workflow is scored on, what the team decided, what the agent
 * decided and what really happened, with every value that disagrees with the outcome marked. Then what the agent's work
 * cost and how long it took. One workflow's fields at a time; across workflows, each side's decision in a line.
 */

const money = (cents: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
export function valueText(f: GradeField | undefined, v: Value | undefined) {
  if (v === undefined) return "";
  if (typeof v === "boolean") return v ? "yes" : "no";
  if (typeof v === "number" && f?.kind === "amount") return money(v);
  return String(v);
}
const decisionLine = (t: TaskView | undefined, d: Record<string, Value>) =>
  (t?.fields ?? Object.keys(d).map((name) => ({ name, kind: "exact" as const }))).filter((f) => f.name in d).map((f) => valueText(f, d[f.name])).join(", ");

/** What the agent's work on a case cost, and how long it took: from its first span to the end of its last. */
export function costAndTime(c: CaseView) {
  const spans = spansOf(c.ai);
  const cost = spans.reduce((n, s) => n + (s.cost ?? 0), 0);
  const timed = spans.filter((s) => s.at);
  const ms = timed.length ? Math.max(...timed.map((s) => Date.parse(s.at!) + (s.ms ?? 0))) - Math.min(...timed.map((s) => Date.parse(s.at!))) : spans.reduce((n, s) => n + (s.ms ?? 0), 0);
  return { cost, ms: ms || null };
}
const secs = (ms: number | null) => (ms == null ? "" : ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(1)}s`);
const usd = (n: number) => (n ? (n < 0.01 ? `$${n.toFixed(4)}` : `$${n.toFixed(3)}`) : "");

function Cell({ f, v, right, outcome }: { f: GradeField; v: Value | undefined; right: Value | undefined; outcome: boolean }) {
  const wrong = outcome && !matches(f, v, right);
  return <td className={cn("tabular h-9 truncate border-b border-border px-3", v === undefined ? "text-ink-tertiary" : wrong ? "text-rejected" : "text-ink-secondary")} title={wrong ? `Outcome: ${valueText(f, right) || "not set"}` : undefined}>{v === undefined ? (wrong ? "Not set" : "") : valueText(f, v)}</td>;
}

const Row = memo(function Row({ c, task, name, selected }: { c: CaseView; task: TaskView | undefined; name?: string; selected: boolean }) {
  const kind = resultOf(c.grade);
  const team = decisionOf(c.team);
  const ai = decisionOf(c.ai);
  const out = c.outcome?.fields ?? {};
  const { cost, ms } = costAndTime(c);
  const single = !name && task;
  return (
    <tr data-row={c.id} className={cn("relative hover:bg-hover", selected && "bg-selected hover:bg-selected")}>
      <td className="sticky left-0 z-[1] h-9 border-b border-border bg-inherit px-4">
        <Link href={`/cases/${c.id}`} className="focus-ring flex min-w-0 items-baseline gap-2 rounded-tiny after:absolute after:inset-0">
          <span className="tabular shrink-0 text-ink-tertiary">{c.ref}</span>
          <span className="truncate text-ink">{c.title ?? ""}</span>
        </Link>
      </td>
      {name !== undefined && <td className="h-9 truncate border-b border-border px-3 text-ink-secondary">{name}</td>}
      <td className="h-9 border-b border-border px-3 text-ink-secondary"><span className="flex min-w-0 items-center gap-2"><ResultDot kind={kind} /><span className="truncate">{c.grade.status === "graded" && c.grade.ai === "wrong" && c.grade.where ? stepLabel(c.grade.where) : RESULT_WORDS[kind]}</span></span></td>
      {single ? (
        task.fields.map((f) => (
          <FieldCells key={f.name} f={f} team={team[f.name]} ai={ai[f.name]} out={out[f.name]} has={Boolean(c.outcome)} />
        ))
      ) : (
        <>
          <td className={cn("h-9 truncate border-b border-border px-3", c.grade.status === "graded" && c.grade.team === "wrong" ? "text-rejected" : "text-ink-secondary")}>{decisionLine(task, team)}</td>
          <td className={cn("h-9 truncate border-b border-border px-3", c.grade.status === "graded" && c.grade.ai === "wrong" ? "text-rejected" : "text-ink-secondary")}>{decisionLine(task, ai)}</td>
          <td className="h-9 truncate border-b border-border px-3 text-ink">{c.outcome ? decisionLine(task, out) : <span className="text-ink-tertiary">Waiting</span>}</td>
        </>
      )}
      <td className="tabular h-9 border-b border-border px-3 text-right text-ink-secondary">{usd(cost)}</td>
      <td className="tabular h-9 border-b border-border px-3 text-right text-ink-secondary">{secs(ms)}</td>
      <td className="tabular h-9 whitespace-nowrap border-b border-border px-4 text-right text-ink-tertiary">{c.openedAt ? formatShortDate(c.openedAt) : ""}</td>
    </tr>
  );
});

function FieldCells({ f, team, ai, out, has }: { f: GradeField; team: Value | undefined; ai: Value | undefined; out: Value | undefined; has: boolean }) {
  return (
    <>
      <Cell f={f} v={team} right={out} outcome={has} />
      <Cell f={f} v={ai} right={out} outcome={has} />
      <td className="tabular h-9 truncate border-b border-r border-border px-3 text-ink">{has ? valueText(f, out) : <span className="text-ink-tertiary">Waiting</span>}</td>
    </>
  );
}

const th = "h-8 border-b border-border px-3 text-left font-normal whitespace-nowrap";
/** Column widths, in pixels: wide enough for a money amount or a decision without cutting it. */
const W = { case: 340, workflow: 150, result: 170, field: 120, decision: 200, cost: 80, time: 68, opened: 80 };

export function CaseTable({ cases, task, name, selected }: { cases: CaseView[]; task?: TaskView; name?: (id: string) => TaskView | undefined; selected?: string | null }) {
  const fields = task?.fields ?? [];
  return (
    <table className="w-full table-fixed border-separate border-spacing-0 text-body" style={{ minWidth: W.case + (task ? 0 : W.workflow) + W.result + (task ? fields.length * 3 * W.field : 3 * W.decision) + W.cost + W.time + W.opened }} aria-label="Cases with each side's values">
      <colgroup>
        <col style={{ width: W.case }} />
        {!task && <col style={{ width: W.workflow }} />}
        <col style={{ width: W.result }} />
        {task ? fields.flatMap((f) => [<col key={`${f.name}t`} style={{ width: W.field }} />, <col key={`${f.name}a`} style={{ width: W.field }} />, <col key={`${f.name}o`} style={{ width: W.field }} />]) : [<col key="t" />, <col key="a" />, <col key="o" />]}
        <col style={{ width: W.cost }} />
        <col style={{ width: W.time }} />
        <col style={{ width: W.opened }} />
      </colgroup>
      <thead className="sticky top-0 z-[2] bg-panel text-small text-ink-tertiary">
        {task && (
          <tr>
            <th className="sticky left-0 border-b-0 bg-panel" />
            <th />
            {fields.map((f) => <th key={f.name} colSpan={3} className="h-7 border-r border-border px-3 text-left font-medium text-ink-secondary">{f.name.replace(/_/g, " ")}</th>)}
            <th colSpan={3} />
          </tr>
        )}
        <tr>
          <th className={cn(th, "sticky left-0 bg-panel px-4")}>Case</th>
          {!task && <th className={th}>Workflow</th>}
          <th className={th}>Result</th>
          {task ? fields.flatMap((f) => [<th key={`${f.name}t`} className={th}>Team</th>, <th key={`${f.name}a`} className={th}>Agent</th>, <th key={`${f.name}o`} className={cn(th, "border-r")}>Outcome</th>]) : [<th key="t" className={th}>Team decided</th>, <th key="a" className={th}>Agent decided</th>, <th key="o" className={th}>Outcome</th>]}
          <th className={cn(th, "text-right")}>Cost</th>
          <th className={cn(th, "text-right")}>Time</th>
          <th className={cn(th, "px-4 text-right")}>Opened</th>
        </tr>
      </thead>
      <tbody className="bg-panel">
        {cases.map((c) => {
          const t = task ?? name?.(c.taskId);
          return <Row key={c.id} c={c} task={t} name={task ? undefined : (t?.name ?? c.taskId)} selected={selected === c.id} />;
        })}
      </tbody>
    </table>
  );
}

/** The cases shown, as CSV: each side's value for every field, the outcome, and the agent's cost and time. */
export function casesCsv(cases: CaseView[], tasks: TaskView[]) {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const names = [...new Set(cases.flatMap((c) => byId.get(c.taskId)?.fields.map((f) => f.name) ?? []))];
  const esc = (v: unknown) => {
    const s = v === undefined || v === null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = ["case_id", "ref", "workflow", "source", "opened_at", "closed_at", "result", "agent_first_wrong_at", ...names.flatMap((n) => [`team_${n}`, `agent_${n}`, `outcome_${n}`]), "outcome_changed", "agent_cost_usd", "agent_ms"];
  const rows = cases.map((c) => {
    const t = byId.get(c.taskId);
    const team = decisionOf(c.team);
    const ai = decisionOf(c.ai);
    const out = c.outcome?.fields ?? {};
    const { cost, ms } = costAndTime(c);
    return [c.id, c.ref, t?.name ?? c.taskId, c.source, c.openedAt, c.closedAt, RESULT_WORDS[resultOf(c.grade)], c.grade.status === "graded" && c.grade.ai === "wrong" ? c.grade.where : "", ...names.flatMap((n) => [team[n], ai[n], out[n]]), c.outcome?.changed ?? "", cost ? cost.toFixed(6) : "", ms ?? ""].map(esc).join(",");
  });
  return [head.join(","), ...rows].join("\n");
}
