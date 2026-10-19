"use client";

import { Check, X } from "lucide-react";
import { forwardRef } from "react";
import { AgentAvatar, Button, CountChip, Tooltip } from "@/components/ui";
import { cn } from "@/lib/cn";
import { getAgent, getVendor } from "@/lib/data";
import { minutesUntil, waitedFor } from "@/lib/format";
import type { LocalDecision } from "@/lib/store";
import type { Action } from "@/lib/types";

export const CLOSE_TO_TIMEOUT_MIN = 30;

export function isCloseToTimeout(a: Action) {
  return a.timesOutAt != null && minutesUntil(a.timesOutAt) < CLOSE_TO_TIMEOUT_MIN;
}

/** 20px circle on the right of each row: empty, ticked for bulk, or filled with the decision. */
function StateCircle({
  decided,
  ticked,
  onToggle,
  label,
}: {
  decided?: LocalDecision;
  ticked: boolean;
  onToggle: () => void;
  label: string;
}) {
  if (decided) {
    const rejected = decided.status === "rejected";
    return (
      <span
        role="img"
        aria-label={rejected ? "Rejected" : decided.status === "approved" ? "Approved" : "Approved with changes"}
        className={cn(
          "flex size-5 shrink-0 items-center justify-center rounded-full text-on-solid [&_svg]:size-3",
          rejected ? "bg-rejected-solid" : decided.status === "approved" ? "bg-approved-solid" : "bg-changed-solid",
        )}
      >
        {rejected ? <X strokeWidth={3} /> : <Check strokeWidth={3} />}
      </span>
    );
  }
  // Not a separate control: the row is the option, and X toggles it from the keyboard.
  return (
    <span
      aria-hidden
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      title={label}
      className={cn(
        "flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-full border [&_svg]:size-3",
        ticked ? "border-primary bg-primary text-primary-ink" : "border-border-control bg-panel hover:border-ink-secondary",
      )}
    >
      {ticked && <Check strokeWidth={3} aria-hidden />}
    </span>
  );
}

const QueueRow = forwardRef<
  HTMLLIElement,
  {
    action: Action;
    selected: boolean;
    ticked: boolean;
    decided?: LocalDecision;
    onSelect: () => void;
    onToggle: () => void;
  }
>(function QueueRow({ action, selected, ticked, decided, onSelect, onToggle }, ref) {
  const agent = getAgent(action.agentId);
  const urgent = isCloseToTimeout(action);
  return (
    <li
      ref={ref}
      id={`queue-${action.id}`}
      role="option"
      aria-selected={selected}
      aria-label={`${action.summary}, ${agent?.name}, waiting ${waitedFor(action.requestedAt)}${ticked ? ", selected for bulk approval" : ""}${decided ? `, ${decided.status === "rejected" ? "rejected" : "approved"}` : ""}`}
      onClick={onSelect}
      className={cn(
        "group/q flex h-14 cursor-default select-none items-center gap-3 rounded-card border px-3",
        selected ? "border-border-strong bg-panel" : "border-transparent hover:bg-hover",
        decided && !selected && "opacity-70",
      )}
    >
      <AgentAvatar id={action.agentId} name={agent?.name ?? "Agent"} size={32} vendor={getVendor(agent?.vendorId ?? "")?.name} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-body text-ink">{action.summary}</span>
        <span className="truncate text-small text-ink-secondary">
          {agent?.name},{" "}
          <span className={cn(urgent && !decided && "text-waiting")}>{waitedFor(action.requestedAt)}</span>
        </span>
      </div>
      <StateCircle decided={decided} ticked={ticked} onToggle={onToggle} label={`Select ${action.summary} for bulk approval`} />
    </li>
  );
});

export function QueueColumn({
  actions,
  selectedId,
  ticked,
  decisions,
  onSelect,
  onToggle,
  onSelectWithinPolicy,
  onApproveSelected,
  withinPolicyCount,
  rowRef,
}: {
  actions: Action[];
  selectedId?: string;
  ticked: Set<string>;
  decisions: Record<string, LocalDecision>;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
  onSelectWithinPolicy: () => void;
  onApproveSelected: () => void;
  withinPolicyCount: number;
  rowRef: (id: string, el: HTMLLIElement | null) => void;
}) {
  const waiting = actions.filter((a) => !decisions[a.id]).length;
  return (
    <section data-tour="queue" aria-label="Queue" className="flex w-80 shrink-0 flex-col border-r border-border bg-panel">
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-border px-5">
        <h2 className="text-body font-medium text-ink">Queue</h2>
        <CountChip>{waiting}</CountChip>
      </div>
      <ul
        role="listbox"
        data-queue
        aria-label="Actions waiting for a decision"
        aria-activedescendant={selectedId ? `queue-${selectedId}` : undefined}
        tabIndex={0}
        className="focus-ring-inset min-h-0 flex-1 overflow-y-auto p-2"
      >
        {actions.map((a) => (
          <QueueRow
            key={a.id}
            ref={(el) => rowRef(a.id, el)}
            action={a}
            selected={a.id === selectedId}
            ticked={ticked.has(a.id)}
            decided={decisions[a.id]}
            onSelect={() => onSelect(a.id)}
            onToggle={() => onToggle(a.id)}
          />
        ))}
      </ul>
      <div className="flex shrink-0 flex-col gap-2 border-t border-border p-4">
        <Tooltip content="Selects actions up to twice the agent's automatic limit, from agents with no bad outcomes in 30 days.">
          <Button variant="outline" size="footer" block onClick={onSelectWithinPolicy} disabled={withinPolicyCount === 0}>
            Select all within policy
          </Button>
        </Tooltip>
        <Button variant={ticked.size > 0 ? "primary" : "soft"} size="footer" block disabled={ticked.size === 0} onClick={onApproveSelected}>
          <span className="tabular">Approve selected ({ticked.size})</span>
        </Button>
      </div>
    </section>
  );
}
