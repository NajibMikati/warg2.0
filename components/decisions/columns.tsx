import Link from "next/link";
import { AgentAvatar, Avatar, StatusChip } from "@/components/ui";
import { getAgent, getPolicyHeader, getUser, getVendor, type DecisionRow } from "@/lib/data";
import { formatMoney, formatTime, formatWhen, formatDuration } from "@/lib/format";
import { cn } from "@/lib/cn";

export type ColumnId = "customer" | "record" | "amount" | "status" | "decidedBy" | "decidedIn" | "reason" | "outcome" | "time";

export const columnLabels: Record<ColumnId, string> = {
  customer: "Customer",
  record: "Record",
  amount: "Amount",
  status: "Status",
  decidedBy: "Decided by",
  decidedIn: "Decided in",
  reason: "Reason",
  outcome: "Outcome",
  time: "Time",
};

export const columnWidths: Record<ColumnId | "action", string> = {
  action: "w-90",
  customer: "w-48",
  record: "w-32",
  amount: "w-32",
  status: "w-48",
  decidedBy: "w-52",
  decidedIn: "w-28",
  reason: "w-72",
  outcome: "w-56",
  time: "w-28",
};

/** An empty cell: one muted dash, read as "None" by screen readers (ADDENDUM-02 A2.9). */
export function Blank() {
  return (
    <span aria-label="None" className="text-ink-tertiary">
      -
    </span>
  );
}

export function decidedByText(row: DecisionRow) {
  const d = row.decidedBy;
  if (!d) return "";
  if (d.kind === "user") return getUser(d.userId)?.name ?? "Person";
  if (d.kind === "policy") return `Policy, ${getPolicyHeader(d.policyId)?.name ?? ""}`;
  return d.kind === "agent" ? getAgent(d.agentId)?.name ?? "Agent" : d.name;
}

/** How long a decision took: "Instant" for policy, "14 min" for a person. Empty while it waits. */
export function decidedInText(row: DecisionRow) {
  if (!row.decidedAt) return "";
  if (row.decidedBy?.kind === "policy") return "Instant";
  return formatDuration(new Date(row.decidedAt).getTime() - new Date(row.action.requestedAt).getTime());
}

export function outcomeText(row: DecisionRow) {
  if (!row.outcome) return row.status === "waiting" ? "" : "Not executed";
  return row.outcome.note;
}

export function ActionCell({ row }: { row: DecisionRow }) {
  const agent = getAgent(row.action.agentId);
  return (
    <span className="flex min-w-0 items-center gap-3">
      <AgentAvatar id={row.action.agentId} name={agent?.name ?? "Agent"} size={28} />
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-ink">{row.action.summary}</span>
        <span className="truncate text-small text-ink-secondary">
          {agent?.name}, {getVendor(agent?.vendorId ?? "")?.name}
        </span>
      </span>
    </span>
  );
}

export function Cell({ id, row }: { id: ColumnId; row: DecisionRow }) {
  switch (id) {
    case "customer":
      return row.customerId ? (
        <Link
          href={`/customers/${row.customerId}`}
          onClick={(e) => e.stopPropagation()}
          className="focus-ring block truncate rounded-tiny text-ink hover:underline hover:decoration-1 hover:underline-offset-3"
        >
          {row.action.subject.name}
        </Link>
      ) : (
        <span className="block truncate text-ink-secondary">{row.action.subject.name}</span>
      );
    case "record":
      return (
        // Real ids are long and start with their time, so the start is kept and the full id is a hover away.
        <span title={row.id} className="block truncate font-mono text-label text-ink-secondary">
          {row.id}
        </span>
      );
    case "amount":
      return row.action.amount != null ? <span className="tabular">{formatMoney(row.action.amount, row.action.currency)}</span> : <Blank />;
    case "status":
      return <StatusChip status={row.status} />;
    case "decidedBy": {
      const d = row.decidedBy;
      if (d?.kind === "user") {
        const u = getUser(d.userId);
        return (
          <span className="flex min-w-0 items-center gap-2">
            <Avatar name={u?.name ?? "Person"} size={20} />
            <span className="truncate">{u?.name}</span>
          </span>
        );
      }
      return d ? <span className="block truncate text-ink">{decidedByText(row)}</span> : <Blank />;
    }
    case "reason":
      return row.reason ? <span className="block truncate text-ink" title={row.reason}>{row.reason}</span> : <Blank />;
    case "outcome":
      return (
        <span className={cn("block truncate", row.outcome?.status === "bad" ? "text-rejected" : row.outcome?.status === "good" ? "text-ink" : "text-ink-secondary")}>
          {outcomeText(row) || <Blank />}
        </span>
      );
    case "decidedIn": {
      const t = decidedInText(row);
      return t ? <span className="tabular text-ink-secondary">{t}</span> : <Blank />;
    }
    case "time": {
      const at = row.decidedAt ?? row.action.requestedAt;
      return <span className="tabular text-ink-secondary" title={formatTime(at)}>{formatWhen(at)}</span>;
    }
  }
}
