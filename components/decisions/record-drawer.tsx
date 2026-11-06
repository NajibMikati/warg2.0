"use client";

import { ChevronDown, ChevronUp, Copy, Download, MoreHorizontal, Undo2, Flag } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import {
  AgentAvatar,
  DateSeparator,
  Drawer,
  DrawerContent,
  DrawerHeader,
  FieldRow,
  FieldRows,
  IconButton,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  StatusChip,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TimelineItem,
  Tooltip,
  toast,
} from "@/components/ui";
import { ActorAvatar, actorName } from "@/components/shell/actor";
import { liveData } from "@/lib/live";
import { getActionType, getAgent, getDecisionTimeline, getPolicyHeader, getVendor, type DecisionRow } from "@/lib/data";
import { dayKey, formatLongDate, formatMoney, formatShortDate, formatTime } from "@/lib/format";
import type { TimelineEvent } from "@/lib/types";
import { Blank, decidedByText, outcomeText } from "./columns";
import { isTyping } from "@/lib/keyboard";
import { inDemoWindow } from "@/lib/hand-out";

/** One sentence per event, built from the event kind and the action type's noun. */
function sentence(e: TimelineEvent, row: DecisionRow) {
  const a = row.action;
  const noun = getActionType(a.type)?.noun ?? "action";
  const what = a.amount != null ? `${noun} of ${formatMoney(a.amount, a.currency)}` : noun;
  const subject = row.customerId ? (
    <Link href={`/customers/${row.customerId}`}>{a.subject.name}</Link>
  ) : (
    <b>{a.subject.name}</b>
  );
  const policyLink = <Link href={`/policies/${row.policyId}`}>{getPolicyHeader(row.policyId)?.name}, version {row.policyVersion}</Link>;
  switch (e.subtype) {
    case "proposed":
      return (
        <>
          <b>{actorName(e.actor)}</b> proposed a {what} to {subject}
        </>
      );
    case "routed":
      return (
        <>
          {policyLink} sent it to {row.decidedBy?.kind === "user" ? <b>{actorName(row.decidedBy)}</b> : "a person"}
        </>
      );
    case "decided":
      if (e.actor.kind === "policy")
        return row.status === "blocked" ? <>{policyLink} blocked it</> : <>{policyLink} approved it automatically</>;
      return (
        <>
          <b>{actorName(e.actor)}</b> {row.status === "rejected" ? "rejected" : row.status === "approved_with_changes" ? "approved a changed version" : "approved"} it: {row.reason}
        </>
      );
    case "executed":
      return (
        <>
          Warg sent the {noun} through <b>{a.reversibility.via ?? "the system of record"}</b>
        </>
      );
    case "reversed":
      return (
        <>
          <b>{actorName(e.actor)}</b> reversed it
        </>
      );
    case "outcome":
    case "authority":
      return <>{e.text}</>;
    default:
      return <>{e.text}</>;
  }
}

export function RecordDrawer({
  row,
  onClose,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
}: {
  row: DecisionRow | undefined;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
}) {
  useEffect(() => {
    if (!row) return;
    function onKey(e: KeyboardEvent) {
      if (isTyping(e) || e.metaKey || e.ctrlKey || document.querySelector('[role="menu"]')) return;
      if ((e.key === "j" || e.key === "ArrowDown") && hasNext) {
        e.preventDefault();
        onNext();
      } else if ((e.key === "k" || e.key === "ArrowUp") && hasPrev) {
        e.preventDefault();
        onPrev();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [row, hasNext, hasPrev, onNext, onPrev]);

  const events = row ? getDecisionTimeline(row) : [];
  const days: { key: string; at: string; items: TimelineEvent[] }[] = [];
  for (const e of events) {
    const k = dayKey(e.at);
    const last = days[days.length - 1];
    if (last?.key === k) last.items.push(e);
    else days.push({ key: k, at: e.at, items: [e] });
  }
  const agent = row ? getAgent(row.action.agentId) : undefined;

  return (
    <Drawer open={!!row} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent>
        {row && (
          <>
            <DrawerHeader
              title="Decision"
              description={row.action.summary}
              actions={
                <>
                  <Tooltip content="Previous" shortcut="K">
                    <IconButton label="Previous record" onClick={onPrev} disabled={!hasPrev}>
                      <ChevronUp />
                    </IconButton>
                  </Tooltip>
                  <Tooltip content="Next" shortcut="J">
                    <IconButton label="Next record" onClick={onNext} disabled={!hasNext}>
                      <ChevronDown />
                    </IconButton>
                  </Tooltip>
                </>
              }
            />
            <div className="min-h-0 flex-1 overflow-y-auto">
              <div className="flex items-start gap-4 px-6 pb-5 pt-6">
                <AgentAvatar id={row.action.agentId} name={agent?.name ?? "Agent"} size={40} vendor={getVendor(agent?.vendorId ?? "")?.name} />
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-title font-semibold text-ink" title={row.action.summary}>
                    {row.action.summary}
                  </h2>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-small text-ink-secondary">
                    <span className="font-mono text-label">{row.id}</span>
                    <IconButton
                      size="sm"
                      label={`Copy record ID ${row.id}`}
                      className="-ml-2 size-6"
                      onClick={() => {
                        navigator.clipboard?.writeText(row.id).catch(() => {});
                        toast("Copied.", { tone: "neutral", body: `${row.id} is on your clipboard.` });
                      }}
                    >
                      <Copy />
                    </IconButton>
                    <StatusChip status={row.status} />
                    {row.customerId && (
                      <Link
                        href={`/customers/${row.customerId}`}
                        className="focus-ring rounded-tiny text-ink underline decoration-1 underline-offset-3 hover:decoration-accent"
                      >
                        {row.action.subject.name}
                      </Link>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Menu>
                    <MenuTrigger asChild>
                      <IconButton label={`More actions for ${row.id}`} variant="outline">
                        <MoreHorizontal />
                      </IconButton>
                    </MenuTrigger>
                    <MenuContent align="end">
                      <MenuItem
                        icon={<Download />}
                        onSelect={() => {
                          downloadJson(row);
                          toast("Export ready.", { body: `${row.id} is in Downloads.` });
                        }}
                      >
                        Export record
                      </MenuItem>
                      {!liveData() && <MenuItem icon={<Flag />}>Flag for review</MenuItem>}
                      {!liveData() && (
                        <MenuItem icon={<Undo2 />} disabled>
                          Reverse
                        </MenuItem>
                      )}
                    </MenuContent>
                  </Menu>
                </div>
              </div>

              <Tabs defaultValue="overview">
                <TabsList className="px-6">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="timeline">Timeline</TabsTrigger>
                  <TabsTrigger value="evidence">Evidence</TabsTrigger>
                </TabsList>
                <TabsContent value="overview" className="px-6 py-6">
                  <FieldRows bordered>
                    <FieldRow label="Action">{getActionType(row.action.type)?.label}</FieldRow>
                    {row.action.amount != null && (
                      <FieldRow label="Amount">
                        <span className="tabular">{formatMoney(row.action.amount, row.action.currency)}</span>
                      </FieldRow>
                    )}
                    <FieldRow label={row.action.subject.kind === "customer" ? "Customer" : row.action.subject.kind === "supplier" ? "Supplier" : row.action.subject.kind === "employee" ? "Employee" : "Audience"}>
                      {row.action.subject.name}
                    </FieldRow>
                    <FieldRow label="Agent">
                      {agent?.name}, {getVendor(agent?.vendorId ?? "")?.name}
                    </FieldRow>
                    <FieldRow label="Requested">
                      {formatShortDate(row.action.requestedAt)}, {formatTime(row.action.requestedAt)}
                    </FieldRow>
                    <FieldRow label="Decided by">{decidedByText(row) || <Blank />}</FieldRow>
                    <FieldRow label="Reason">{row.reason ?? <Blank />}</FieldRow>
                    <FieldRow label="Policy version">
                      {getPolicyHeader(row.policyId) ? (
                        <Link href={`/policies/${row.policyId}`} className="focus-ring rounded-tiny underline decoration-1 underline-offset-3 hover:decoration-accent">
                          {getPolicyHeader(row.policyId)?.name}, version {row.policyVersion}
                        </Link>
                      ) : (
                        <Blank />
                      )}
                    </FieldRow>
                    <FieldRow label="Outcome">
                      <span className={row.outcome?.status === "bad" ? "text-rejected" : undefined}>{outcomeText(row) || <Blank />}</span>
                    </FieldRow>
                  </FieldRows>
                </TabsContent>
                <TabsContent value="timeline" className="px-6 py-6">
                  <div className="flex flex-col gap-5">
                    {days.map((d) => (
                      <div key={d.key} className="flex flex-col gap-5">
                        <DateSeparator>{formatLongDate(d.at)}</DateSeparator>
                        <ol className="flex flex-col gap-5">
                          {d.items.map((e) => (
                            <TimelineItem key={e.id} leading={<ActorAvatar actor={e.actor} />} time={formatTime(e.at)}>
                              {sentence(e, row)}
                            </TimelineItem>
                          ))}
                        </ol>
                      </div>
                    ))}
                  </div>
                  <p className="mt-8 break-all text-label text-ink-secondary">
                    Record hash <span className="font-mono">{row.hash || "Not decided yet"}</span>
                  </p>
                </TabsContent>
                <TabsContent value="evidence" className="px-6 py-6">
                  <p className="text-body text-ink-secondary">
                    Evidence is attached when the agent proposes an action. Records decided by policy carry the policy check only.
                  </p>
                </TabsContent>
              </Tabs>
            </div>
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
}

function downloadJson(row: DecisionRow) {
  if (inDemoWindow()) return;
  const blob = new Blob([JSON.stringify({ ...row, timeline: getDecisionTimeline(row) }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${row.id}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
