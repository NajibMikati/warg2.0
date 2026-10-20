"use client";

import { Check, X } from "lucide-react";
import { forwardRef } from "react";
import { AgentAvatar, Button, CountChip, Tooltip } from "@/components/ui";
import { cn } from "@/lib/cn";
import { getAgent, getVendor, queueMarkers, queueTitle } from "@/lib/data";
import { formatMoney, minutesUntil, waitedFor } from "@/lib/format";

const timeLeftShort = (iso: string) => {
  const m = Math.max(1, Math.round(minutesUntil(iso)));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr ${m % 60} min`;
};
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
    asked?: "waiting" | "replied";
    onSelect: () => void;
    onToggle: () => void;
  }
>(function QueueRow({ action, selected, ticked, decided, asked, onSelect, onToggle }, ref) {
  const agent = getAgent(action.agentId);
  const urgent = isCloseToTimeout(action);
  const markers = queueMarkers(action).filter((m) => m.kind !== "times_out");
  return (
    <li
      ref={ref}
      id={`queue-${action.id}`}
      role="option"
      aria-selected={selected}
      aria-label={`${action.summary}, ${agent?.name}, waiting ${waitedFor(action.requestedAt)}${urgent ? ", times out soon" : ""}${markers.length ? `, ${markers.map((m) => m.label).join(", ")}` : ""}${ticked ? ", selected for bulk approval" : ""}${decided ? `, ${decided.status === "rejected" ? "rejected" : "approved"}` : ""}`}
      onClick={onSelect}
      className={cn(
        "group/q flex min-h-14 cursor-default select-none items-center gap-3 rounded-card border px-3 py-2.5",
        selected ? "border-border-strong bg-panel" : "border-transparent hover:bg-hover",
        decided && !selected && "opacity-70",
      )}
    >
      <AgentAvatar id={action.agentId} name={agent?.name ?? "Agent"} size={32} vendor={getVendor(agent?.vendorId ?? "")?.name} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="min-w-0 flex-1 truncate text-body text-ink">{queueTitle(action)}</span>
          {action.amount != null && <span className="tabular shrink-0 text-body font-medium text-ink">{formatMoney(action.amount, action.currency)}</span>}
        </span>
        <span className="truncate text-small text-ink-secondary">
          {agent?.name},{" "}
          <span className={cn(urgent && !decided && "text-waiting")}>{urgent && !decided ? `times out in ${timeLeftShort(action.timesOutAt!)}` : waitedFor(action.requestedAt)}</span>
        </span>
        {(markers.length > 0 || asked) && !decided && (
          <span className="mt-1 flex flex-wrap gap-1">
            {asked && <span className="rounded-tiny bg-accent-soft px-1.5 py-px text-label text-accent">{asked === "waiting" ? "Waiting for agent" : "Agent replied"}</span>}
            {markers.map((m) => (
              <span key={m.kind} className={cn("rounded-tiny px-1.5 py-px text-label", m.kind === "over_limit" ? "bg-waiting-tint text-waiting" : "bg-accent-soft text-accent")}>
                {m.label}
              </span>
            ))}
          </span>
        )}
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
  asked,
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
  asked?: (id: string) => "waiting" | "replied" | undefined;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
  onSelectWithinPolicy: () => void;
  onApproveSelected: () => void;
  withinPolicyCount: number;
  rowRef: (id: string, el: HTMLLIElement | null) => void;
}) {
  const waiting = actions.filter((a) => !decisions[a.id]).length;
  return (
    <section data-tour="queue" aria-label="Queue" className="flex w-80 shrink-0 flex-col border-r border-border bg-panel max-md:w-full max-md:border-r-0">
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
                asked={asked?.(a.id)}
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
