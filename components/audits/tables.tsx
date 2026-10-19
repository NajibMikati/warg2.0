"use client";

import Link from "next/link";
import { AgentAvatar, Badge, InlineState, type Tone } from "@/components/ui";
import { cn } from "@/lib/cn";
import { BrandLogo } from "@/components/brand/brand-logo";
import { getAgent, getCustomer, getDecision, getVendor } from "@/lib/data";
import { formatMoney, formatShortDate, formatWeekday, formatWhen } from "@/lib/format";
import type { Commitment, CustomerCheck, DataAccess, Reconciliation } from "@/lib/types";
import { CheckCircle2 } from "lucide-react";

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
  promise_kept: "Promise kept",
  required_disclosure: "Required disclosure",
  forbidden_statement: "Forbidden statement",
  escalation_honored: "Escalation honored",
  repeat_contact: "Repeat contact",
  consistent_treatment: "Consistent treatment",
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

function Empty({ text }: { text: string }) {
  return <InlineState icon={<CheckCircle2 />} title={text} />;
}

export function MoneyTable({ rows, onOpen, groupByCheck }: { rows: Reconciliation[]; onOpen?: (r: Reconciliation) => void; groupByCheck?: boolean }) {
  if (!rows.length) return <Empty text="No money movements to show." />;
  const order: Reconciliation["check"][] = ["amount_differs", "recipient_differs", "no_valid_approval", "executed_twice", "matched"];
  const groups = groupByCheck ? order.map((c) => ({ c, items: rows.filter((r) => r.check === c) })).filter((g) => g.items.length) : [{ c: null, items: rows }];
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-260 border-separate border-spacing-0 text-body">
        <thead className="sticky top-0 z-10">
          <tr>
            {["Action", "Customer", "Record", "Warg amount", "System amount", "System", "Check", "Status", "Time"].map((h) => (
              <th key={h} className={cn(th, h.includes("amount") && "text-right")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {groups.map((g) => (
            <GroupBlock key={g.c ?? "all"} label={g.c ? checkLabels[g.c] : null} tone={g.c === "matched" ? "approved" : "rejected"} count={g.items.length} colSpan={9}>
              {g.items.slice(0, g.c === "matched" ? 40 : undefined).map((r) => {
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
                    <td className={cn(td, r.check !== "matched" && "text-rejected")}>{checkLabels[r.check]}</td>
                    <td className={td}>
                      <ResultChip value={r.status} />
                    </td>
                    <td className={cn(td, "tabular text-ink-secondary")}>{formatWhen(r.at)}</td>
                  </Row>
                );
              })}
            </GroupBlock>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GroupBlock({ label, tone, count, colSpan, children }: { label: string | null; tone: string; count: number; colSpan: number; children: React.ReactNode }) {
  return (
    <>
      {label && (
        <tr>
          <td colSpan={colSpan} className={cn("h-9 border-b border-border px-8", tone === "approved" ? "bg-approved-tint text-approved" : "bg-rejected-tint text-rejected")}>
            {label} <span className="tabular ml-1.5 text-ink">{count}</span>
          </td>
        </tr>
      )}
      {children}
    </>
  );
}

export function ChecksTable({ rows, onOpen }: { rows: CustomerCheck[]; onOpen?: (c: CustomerCheck) => void }) {
  if (!rows.length) return <Empty text="No customer checks to show." />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-240 border-separate border-spacing-0 text-body">
        <thead className="sticky top-0 z-10">
          <tr>
            {["Check", "Customer", "Agent", "What happened", "Evidence", "Result", "Time"].map((h) => (
              <th key={h} className={th}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <Row key={c.id} onClick={onOpen ? () => onOpen(c) : undefined}>
              <td className={cn(td, "whitespace-nowrap")}>{ruleLabels[c.rule]}</td>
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
          {rows.map((c) => (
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
          ))}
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
          {rows.map((a) => {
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
          })}
        </tbody>
      </table>
    </div>
  );
}
