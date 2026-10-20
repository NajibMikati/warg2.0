"use client";

import Link from "next/link";
import { AgentAvatar, Badge, InlineState, Tooltip, type Tone } from "@/components/ui";
import { cn } from "@/lib/cn";
import { BrandLogo } from "@/components/brand/brand-logo";
import { controlFor, getAgent, getCustomer, getDecision, getVendor } from "@/lib/data";
import { useAppState } from "@/lib/store";
import { formatMoney, formatShortDate, formatWeekday, formatWhen } from "@/lib/format";
import type { Commitment, CustomerCheck, DataAccess, Reconciliation } from "@/lib/types";
import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { formatCount } from "@/lib/format";

const th = "h-8 whitespace-nowrap border-b border-border bg-panel px-4 text-left text-label font-normal text-ink-secondary first:pl-8 last:pr-8";
const td = "h-11 whitespace-nowrap border-b border-border px-4 first:pl-8 last:pr-8";

export const checkLabels: Record<Reconciliation["check"], string> = {
  matched: "Matched",
  amount_differs: "Amount differs",
  recipient_differs: "Recipient differs",
  no_valid_approval: "No valid approval",
  executed_twice: "Executed twice",
};

export const ruleLabels: Record<CustomerCheck["rule"], string> = {
  promise_kept: "Promise follow-through",
  required_disclosure: "Required terms",
  forbidden_statement: "Forbidden statements",
  escalation_honored: "Human handoff",
  repeat_contact: "Repeat contact",
  consistent_treatment: "Fair treatment",
};

const resultTone: Record<string, Tone> = {
  matched: "approved",
  passed: "approved",
  kept: "approved",
  exception: "rejected",
  flagged: "rejected",
  broken: "rejected",
  overdue: "waiting",
  pending: "neutral",
  open: "neutral",
  explained: "changed",
};

export function ResultChip({ value }: { value: string }) {
  return <Badge tone={resultTone[value] ?? "neutral"}>{value.charAt(0).toUpperCase() + value.slice(1)}</Badge>;
}

function CustomerLink({ id }: { id?: string }) {
  const c = id ? getCustomer(id) : undefined;
  if (!c) return <span className="text-ink-secondary">None</span>;
  return (
    <Link href={`/customers/${c.id}`} onClick={(e) => e.stopPropagation()} className="focus-ring block truncate rounded-tiny text-ink hover:underline">
      {c.name}
    </Link>
  );
}

function AgentCell({ id, vendor }: { id: string; vendor?: boolean }) {
  const a = getAgent(id);
  return (
    <span className="flex min-w-0 items-center gap-2">
      <AgentAvatar id={id} name={a?.name ?? "Agent"} size={20} />
      <span className="truncate">
        {a?.name}
        {vendor && <span className="text-ink-secondary">, {getVendor(a?.vendorId ?? "")?.name}</span>}
      </span>
    </span>
  );
}

function Row({ onClick, children, tone }: { onClick?: () => void; children: React.ReactNode; tone?: string }) {
  return (
    <tr
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(e) => onClick && (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onClick())}
      className={cn("group/row outline-none", onClick && "cursor-pointer hover:bg-hover focus-visible:bg-selected", tone)}
    >
      {children}
    </tr>
  );
}

/** The internal control a check satisfies: its id, with the full name on hover (ADDENDUM-02 B4.32). */
function ControlCell({ k }: { k: string }) {
  const { controlMap } = useAppState();
  const c = controlFor(k, controlMap);
  if (!c) return null;
  return (
    <Tooltip content={c.name}>
      <span tabIndex={0} className="focus-ring rounded-tiny font-mono text-label text-ink-secondary">
        {c.id}
      </span>
    </Tooltip>
  );
}

function Empty({ text }: { text: string }) {
  return <InlineState icon={<CheckCircle2 />} title={text} />;
}

const moneyGroups: { status: Reconciliation["status"]; label: string; tone: string }[] = [
  { status: "exception", label: "Exceptions", tone: "rejected" },
  { status: "pending", label: "Pending", tone: "neutral" },
  { status: "explained", label: "Explained", tone: "changed" },
  { status: "matched", label: "Matched", tone: "approved" },
];

/** Money checks, grouped by status. A pending item is only ever in Pending, and an explained one only in Explained. */
export function MoneyTable({ rows, onOpen, grouped }: { rows: Reconciliation[]; onOpen?: (r: Reconciliation) => void; grouped?: boolean }) {
  if (!rows.length) return <Empty text="No money movements to show." />;
  const groups = grouped ? moneyGroups.map((g) => ({ ...g, items: rows.filter((r) => r.status === g.status) })).filter((g) => g.items.length) : [{ status: "all", label: null, tone: "neutral", items: rows }];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-260 border-separate border-spacing-0 text-body">
        <thead className="sticky top-0 z-10">
          <tr>
            {["Action", "Customer", "Record", "Warg amount", "System amount", "System", "Check", "Control", "Status", "Time"].map((h) => (
              <th key={h} className={cn(th, h.includes("amount") && "text-right")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => (
            <GroupBlock key={g.status} label={g.label} tone={g.tone} count={g.items.length} colSpan={10} items={g.items}>
              {(r) => {
                const dec = getDecision(r.decisionId);
                const differs = r.systemAmount != null && Math.abs(r.systemAmount - r.wargAmount) > 0.001;
                return (
                  <Row key={r.id} onClick={onOpen ? () => onOpen(r) : undefined}>
                    <td className={cn(td, "max-w-80")}>
                      <span className="flex min-w-0 items-center gap-2.5">
                        {dec && <AgentAvatar id={dec.action.agentId} name={getAgent(dec.action.agentId)?.name ?? ""} size={20} />}
                        <span className="truncate">{dec?.action.summary}</span>
                      </span>
                    </td>
                    <td className={cn(td, "max-w-44")}>
                      <CustomerLink id={r.customerId} />
                    </td>
                    <td className={cn(td, "font-mono text-label text-ink-secondary")}>{r.decisionId}</td>
                    <td className={cn(td, "tabular text-right")}>{formatMoney(r.wargAmount)}</td>
                    <td className={cn(td, "tabular text-right", differs && "text-rejected")}>{r.systemAmount != null ? formatMoney(r.systemAmount) : <span className="text-ink-secondary">Pending</span>}</td>
                    <td className={td}>
                      <span className="flex items-center gap-2">
                        <BrandLogo name={r.system} size={16} />
                        {r.system}
                      </span>
                    </td>
                    <td className={cn(td, r.check !== "matched" && r.status === "exception" && "text-rejected")}>{checkLabels[r.check]}</td>
                    <td className={td}>
                      <ControlCell k={r.check} />
                    </td>
                    <td className={td}>
                      <ResultChip value={r.status} />
                    </td>
                    <td className={cn(td, "tabular text-ink-secondary")}>{formatWhen(r.at)}</td>
                  </Row>
                );
              }}
            </GroupBlock>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const groupTone: Record<string, string> = {
  approved: "bg-approved-tint text-approved",
  rejected: "bg-rejected-tint text-rejected",
  changed: "bg-changed-tint text-changed",
  neutral: "bg-section text-ink-secondary",
};
const PAGE = 50;

/** A labeled group of rows. Long groups show 50 rows at a time, so thousands of records stay fast. */
function GroupBlock<T>({ label, tone, count, colSpan, items, children }: { label: string | null; tone: string; count: number; colSpan: number; items: T[]; children: (x: T) => React.ReactNode }) {
  const [shown, setShown] = useState(PAGE);
  return (
    <>
      {label && (
        <tr>
          <td colSpan={colSpan} className={cn("h-9 border-b border-border px-8", groupTone[tone])}>
            {label} <span className="tabular ml-1.5 text-ink">{formatCount(count)}</span>
          </td>
        </tr>
      )}
      {items.slice(0, shown).map(children)}
      {items.length > shown && (
        <tr>
          <td colSpan={colSpan} className="h-11 border-b border-border px-8">
            <button type="button" onClick={() => setShown(shown + PAGE * 4)} className="focus-ring rounded-tiny text-small text-ink underline decoration-1 underline-offset-3 hover:decoration-accent">
              Show {formatCount(Math.min(PAGE * 4, items.length - shown))} more of {formatCount(items.length - shown)}
            </button>
          </td>
        </tr>
      )}
    </>
  );
}

const checkGroups: { result: CustomerCheck["result"]; label: string; tone: string }[] = [
  { result: "flagged", label: "Flagged", tone: "rejected" },
  { result: "pending", label: "Pending", tone: "neutral" },
  { result: "explained", label: "Explained", tone: "changed" },
  { result: "passed", label: "Passed", tone: "approved" },
];

export function ChecksTable({ rows, onOpen, grouped }: { rows: CustomerCheck[]; onOpen?: (c: CustomerCheck) => void; grouped?: boolean }) {
  if (!rows.length) return <Empty text="No customer checks to show." />;
  const groups = grouped ? checkGroups.map((g) => ({ ...g, items: rows.filter((r) => r.result === g.result) })).filter((g) => g.items.length) : [{ result: "all", label: null, tone: "neutral", items: rows }];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-240 border-separate border-spacing-0 text-body">
        <thead className="sticky top-0 z-10">
          <tr>
            {["Check", "Control", "Customer", "Agent", "What happened", "Evidence", "Result", "Time"].map((h) => (
              <th key={h} className={th}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => (
            <GroupBlock key={g.result} label={g.label} tone={g.tone} count={g.items.length} colSpan={8} items={g.items}>
              {(c) => (
                <Row key={c.id} onClick={onOpen ? () => onOpen(c) : undefined}>
                  <td className={cn(td, "whitespace-nowrap")}>{ruleLabels[c.rule]}</td>
                  <td className={td}>
                    <ControlCell k={c.rule} />
                  </td>
                  <td className={cn(td, "max-w-40")}>
                    <CustomerLink id={c.customerId} />
                  </td>
                  <td className={cn(td, "max-w-44")}>
                    <AgentCell id={c.agentId} />
                  </td>
                  <td className={cn(td, "max-w-96 truncate")}>{c.summary}</td>
                  <td className={cn(td, "font-mono text-label text-ink-secondary")}>{c.evidence.ref}</td>
                  <td className={td}>
                    <ResultChip value={c.result} />
                  </td>
                  <td className={cn(td, "tabular text-ink-secondary")}>{formatWhen(c.at)}</td>
                </Row>
              )}
            </GroupBlock>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CommitmentsTable({ rows, highlight }: { rows: Commitment[]; highlight?: string }) {
  if (!rows.length) return <Empty text="No promises to show." />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-220 border-separate border-spacing-0 text-body">
        <thead className="sticky top-0 z-10">
          <tr>
            {["Commitment", "Customer", "Made by", "Made on", "Due", "Status", "Linked action"].map((h) => (
              <th key={h} className={th}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <GroupBlock label={null} tone="neutral" count={rows.length} colSpan={7} items={rows}>
          {(c) => (
            <Row key={c.id} tone={highlight === c.id ? "bg-selected" : undefined}>
              <td className={td} id={c.id}>
                {c.text}
              </td>
              <td className={cn(td, "max-w-44")}>
                <CustomerLink id={c.customerId} />
              </td>
              <td className={cn(td, "max-w-44")}>
                <AgentCell id={c.agentId} />
              </td>
              <td className={cn(td, "tabular text-ink-secondary")}>{formatShortDate(c.madeAt)}</td>
              <td className={cn(td, "tabular", c.status === "overdue" ? "text-waiting" : c.status === "broken" ? "text-rejected" : "text-ink")}>{formatWeekday(c.dueAt)}</td>
              <td className={td}>
                <ResultChip value={c.status} />
              </td>
              <td className={cn(td, "font-mono text-label")}>
                {c.linkedDecisionId ? (
                  <Link href={`/decisions?record=${c.linkedDecisionId}`} className="focus-ring rounded-tiny text-ink-secondary hover:text-ink hover:underline">
                    {c.linkedDecisionId}
                  </Link>
                ) : (
                  <span className="font-sans text-body text-ink-secondary">None</span>
                )}
              </td>
            </Row>
          )}
          </GroupBlock>
        </tbody>
      </table>
    </div>
  );
}

export function DataAccessTable({ rows }: { rows: DataAccess[] }) {
  if (!rows.length) return <Empty text="No data access to show." />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-220 border-separate border-spacing-0 text-body">
        <thead className="sticky top-0 z-10">
          <tr>
            {["Agent", "Customer", "Data", "Access", "Reason", "Time"].map((h) => (
              <th key={h} className={th}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <GroupBlock label={null} tone="neutral" count={rows.length} colSpan={6} items={rows}>
          {(a) => {
            const dec = a.linkedDecisionId ? getDecision(a.linkedDecisionId) : undefined;
            return (
              <Row key={a.id}>
                <td className={cn(td, "max-w-56")}>
                  <AgentCell id={a.agentId} vendor />
                </td>
                <td className={cn(td, "max-w-44")}>
                  <CustomerLink id={a.customerId} />
                </td>
                <td className={td}>{a.data}</td>
                <td className={td}>{a.access === "read" ? "Read" : "Changed"}</td>
                <td className={cn(td, "max-w-80 truncate")}>
                  {dec ? (
                    <Link href={`/decisions?record=${dec.id}`} className="focus-ring rounded-tiny text-ink hover:underline">
                      {dec.action.summary}
                    </Link>
                  ) : (
                    <span className="text-rejected">No linked action</span>
                  )}
                </td>
                <td className={cn(td, "tabular text-ink-secondary")}>{formatWhen(a.at)}</td>
              </Row>
            );
          }}
          </GroupBlock>
        </tbody>
      </table>
    </div>
  );
}
