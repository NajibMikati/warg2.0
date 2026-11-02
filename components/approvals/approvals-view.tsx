"use client";

import { ArrowUpRight, Bot, ChevronDown, ChevronLeft, ChevronUp, CircleAlert, Layers, ListFilter, RotateCcw, Users } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AgentAvatar,
  Banner,
  Button,
  ConfirmDialog,
  FilterPill,
  IconButton,
  InlineState,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuTrigger,
  SegmentedControl,
  TextButton,
  Tooltip,
  toast,
} from "@/components/ui";
import { useArmed } from "@/components/ui/dialog";
import { PageHeader, Toolbar } from "@/components/shell/page-header";
import { ActionTypeIcon } from "@/components/icons";
import { cn } from "@/lib/cn";
import { isTyping, overlayOpen } from "@/lib/keyboard";
import { NOW } from "@/lib/clock";
import {
  getActionType,
  getAgent,
  getCurrentUser,
  getUser,
  getVendor,
  isBulkApprovable,
  listActionTypes,
  listAgents,
  listWaitingActions,
  agentReply,
  getCustomer,
  similarWaiting,
  timeSavedThisWeek,
  MINUTES_PER_REVIEW,
} from "@/lib/data";
import { formatEffort, formatMoney, formatWeekday, greetingWord, plural } from "@/lib/format";
import { AGENT_REPLY_MS, useAppState, useIdentity, type LocalDecision } from "@/lib/store";
import type { Action } from "@/lib/types";
import { useLive } from "@/components/live/live-provider";
import { ChangeSheet } from "./change-sheet";
import { isHeld } from "@/components/shell/incident";
import { DecisionBar, type ReasonMode } from "./decision-bar";
import { EvidenceSheet } from "./evidence-sheet";
import { QueueColumn, isCloseToTimeout } from "./queue";
import { ReviewCard } from "./review-card";
import { SetupChecklist } from "./setup-checklist";

/** What happened, in the words of the action. Generic across action types. */
function outcomeText(a: Action, d: LocalDecision) {
  const agent = getAgent(a.agentId)?.name ?? "The agent";
  if (d.status === "rejected") return `${agent} will not go ahead and was told why.`;
  if (d.status === "approved_with_changes") return `${agent} will go ahead with: ${d.change}.`;
  const type = getActionType(a.type);
  switch (type?.domain) {
    case "money":
      return a.amount != null ? `${type.label} of ${formatMoney(a.amount, a.currency)} sent to ${a.subject.name}.` : `${type.label} sent to ${a.subject.name}.`;
    case "access":
      return `Access granted to ${a.subject.name}.`;
    case "communication":
      return `${type.label} scheduled for ${a.subject.name.toLowerCase()}.`;
    case "customer":
      return `${type.label} made to ${a.subject.name}.`;
    default:
      return `${agent} will go ahead.`;
  }
}

function Greeting() {
  const me = useIdentity();
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 text-center">
      <h2 className="text-greeting font-semibold text-ink">
        {greetingWord()}, {me.name.split(" ")[0]}.
        <br />
        Nothing is waiting for you.
      </h2>
      <p className="mt-3 text-body text-ink-secondary">Your agents are working inside their limits.</p>
      <Button asChild variant="soft" className="mt-6">
        <Link href="/decisions?view=today">View today&apos;s decisions</Link>
      </Button>
    </div>
  );
}

export function ApprovalsView() {
  const params = useSearchParams();
  const router = useRouter();
  const demoState = params.get("state"); // loading | error | empty, for reviewing every state
  const demo = useAppState();
  // A signed-in person's decisions go to the server. Everything else about this screen is the same.
  const liveSrc = useLive();
  const live = !!liveSrc;
  const { decisions, decide, undoDecision, delegation, setDelegation, asks, askAgent } = liveSrc ?? demo;
  const incident = live ? null : demo.incident;
  const me = getCurrentUser();

  const [segment, setSegment] = useState<"mine" | "everyone">("everyone");
  const [agentFilter, setAgentFilter] = useState<Set<string>>(() => new Set(params.get("agent") ? [params.get("agent")!] : []));
  const [typeFilter, setTypeFilter] = useState<Set<string>>(new Set());
  const [teamFilter, setTeamFilter] = useState<Set<string>>(new Set());
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string | undefined>(params.get("item") ?? undefined);
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [justDecided, setJustDecided] = useState<string | null>(null);
  const [mode, setMode] = useState<ReasonMode>(null);
  const [changeOpen, setChangeOpen] = useState(false);
  const [evidence, setEvidence] = useState<number | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [similarOpen, setSimilarOpen] = useState(false);
  // Re-render when a pending question's reply is due, so "Waiting for agent" turns into the answer.
  const [, setTick] = useState(0);
  useEffect(() => {
    const due = Object.values(asks)
      .map((a) => a.askedMs + AGENT_REPLY_MS - Date.now())
      .filter((ms) => ms > 0);
    if (!due.length) return;
    const t = window.setTimeout(() => setTick((n) => n + 1), Math.min(...due) + 50);
    return () => window.clearTimeout(t);
  });
  const askState = (id: string) => {
    const a = asks[id];
    if (!a) return undefined;
    if (liveSrc) return liveSrc.answered(id) ? ("replied" as const) : ("waiting" as const);
    return Date.now() - a.askedMs >= AGENT_REPLY_MS ? ("replied" as const) : ("waiting" as const);
  };
  // A link to one item opens it, on a phone too.
  const [mobileDetail, setMobileDetail] = useState(() => !!params.get("item"));
  const { setupOpen: setupStored, setSetupOpen, setTourOpen, tourSeen, tourOpen } = useAppState();
  // Never both at once: guided setup waits while the tour is open.
  const setupOpen = !live && (setupStored || params.get("setup") === "1") && !tourOpen && !(params.get("tour") === "1" && !tourSeen);
  const wantsTour = params.get("tour") === "1";
  useEffect(() => {
    if (wantsTour && !tourSeen) {
      setSetupOpen(false);
      setTourOpen(true);
    }
  }, [wantsTour, tourSeen, setSetupOpen, setTourOpen]);
  const rows = useRef(new Map<string, HTMLLIElement>());
  const armed = useArmed(mode != null);

  const { workspaceMode } = useAppState();
  const fresh = !live && workspaceMode === "new";
  const liveActions = liveSrc?.actions;
  const all = useMemo(() => liveActions ?? (demoState === "empty" || fresh ? [] : listWaitingActions()), [liveActions, demoState, fresh]);
  const teams = useMemo(() => [...new Set(all.map((a) => a.team))].sort(), [all]);

  const filtered = all.filter(
    (a) =>
      (segment === "everyone" || a.assignedTo === me.id) &&
      (agentFilter.size === 0 || agentFilter.has(a.agentId)) &&
      (typeFilter.size === 0 || typeFilter.has(a.type)) &&
      (teamFilter.size === 0 || teamFilter.has(a.team)) &&
      (!urgentOnly || isCloseToTimeout(a)),
  );
  // Decided items leave the queue when the person moves on. The one just decided stays, ticked, until then.
  const visible = filtered.filter((a) => !decisions[a.id] || a.id === justDecided);
  const waiting = visible.filter((a) => !decisions[a.id]);
  const selected = visible.find((a) => a.id === selectedId) ?? waiting[0];
  const filtersActive = agentFilter.size + typeFilter.size + teamFilter.size > 0 || urgentOnly;
  const withinPolicy = waiting.filter(isBulkApprovable);

  const scrollTo = (id: string) => rows.current.get(id)?.scrollIntoView({ block: "nearest" });

  const select = useCallback(
    (id: string | undefined, opts: { moveOn?: boolean } = { moveOn: true }) => {
      if (opts.moveOn) setJustDecided(null);
      setMode(null);
      setSelectedId(id);
      if (id) requestAnimationFrame(() => scrollTo(id));
    },
    [],
  );

  const move = useCallback(
    (dir: 1 | -1) => {
      if (!visible.length) return;
      const i = Math.max(0, visible.findIndex((a) => a.id === selected?.id));
      const next = visible[Math.min(visible.length - 1, Math.max(0, i + dir))];
      select(next?.id);
      setMobileDetail(true);
    },
    [visible, selected, select],
  );

  const startReason = useCallback(
    (kind: "approve" | "reject" | "ask") => {
      if (!selected || decisions[selected.id]) return;
      if (kind === "approve" && isHeld(incident, selected.type)) {
        toast("Held while agents are paused.", { tone: "neutral", body: "Nothing runs until someone resumes. You can still reject or ask the agent." });
        return;
      }
      const t = getActionType(selected.type);
      setMode({ kind, text: kind === "ask" ? "" : kind === "approve" ? t?.defaultReasons.approve ?? "" : t?.defaultReasons.reject ?? "" });
    },
    [selected, decisions, incident],
  );

  const commit = useCallback(
    (a: Action, d: Omit<LocalDecision, "actionId" | "at" | "userId">) => {
      const decision: LocalDecision = { ...d, actionId: a.id, at: NOW.toISOString(), userId: me.id };
      decide(decision);
      setMode(null);
      setTicked((t) => {
        const n = new Set(t);
        n.delete(a.id);
        return n;
      });
      setJustDecided(a.id);
      const rest = visible.filter((x) => !decisions[x.id] && x.id !== a.id);
      const i = visible.findIndex((x) => x.id === a.id);
      const next = rest.find((x) => visible.indexOf(x) > i) ?? rest[0];
      setSelectedId(next?.id ?? a.id);
      if (next) requestAnimationFrame(() => scrollTo(next.id));
      const title = d.status === "rejected" ? "Rejected." : d.status === "approved" ? "Approved." : "Approved with changes.";
      toast(title, {
        tone: d.status === "rejected" ? "neutral" : "approved",
        body: outcomeText(a, decision),
        action: {
          label: "Undo",
          onClick: () => {
            undoDecision(a.id);
            setJustDecided(null);
            setSelectedId(a.id);
            requestAnimationFrame(() => scrollTo(a.id));
          },
        },
      });
    },
    [decide, undoDecision, visible, decisions, me.id],
  );

  const confirmReason = useCallback(() => {
    if (!selected || !mode) return;
    if (mode.kind === "ask") {
      askAgent(selected.id, { question: mode.text.trim(), by: me.id, at: NOW.toISOString() });
      setMode(null);
      toast("Question sent.", { tone: "info", body: `${getAgent(selected.agentId)?.name} will answer here. The item waits for its reply.` });
      return;
    }
    commit(selected, { status: mode.kind === "approve" ? "approved" : "rejected", reason: mode.text.trim() });
  }, [selected, mode, commit, askAgent, me.id]);

  const toggleTick = useCallback((id: string) => {
    setTicked((t) => {
      const n = new Set(t);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }, []);

  // Keyboard: J and K or arrows move, A approves, R rejects, E changes, X ticks, S skips, Esc cancels.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e) || overlayOpen()) return;
      const k = e.key.toLowerCase();
      if (k === "j" || e.key === "ArrowDown") {
        e.preventDefault();
        move(1);
      } else if (k === "k" || e.key === "ArrowUp") {
        e.preventDefault();
        move(-1);
      } else if (k === "a") {
        e.preventDefault();
        startReason("approve");
      } else if (k === "r") {
        e.preventDefault();
        startReason("reject");
      } else if (k === "q") {
        e.preventDefault();
        startReason("ask");
      } else if (k === "e" && selected && !decisions[selected.id]) {
        e.preventDefault();
        if (isHeld(incident, selected.type)) toast("Held while agents are paused.", { tone: "neutral", body: "Nothing runs until someone resumes." });
        else setChangeOpen(true);
      } else if (k === "x" && selected && !decisions[selected.id]) {
        e.preventDefault();
        toggleTick(selected.id);
      } else if (k === "s") {
        e.preventDefault();
        move(1);
      } else if (e.key === "Escape" && mode) {
        setMode(null);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [move, startReason, toggleTick, selected, decisions, mode, incident]);

  const saved = timeSavedThisWeek();
  const similar = selected ? similarWaiting(selected, all.filter((a) => !decisions[a.id])) : { items: [], under: 0 };
  const similarItems = similar.items as Action[];
  const formatYear = (iso?: string) => (iso ? new Date(iso).getUTCFullYear() : "");

  const showSaved = !fresh && !live;
  const agentOptions = listAgents().filter((a) => all.some((x) => x.agentId === a.id));
  const typeOptions = listActionTypes().filter((t) => all.some((x) => x.type === t.id));
  const delegate = delegation ? getUser(delegation.userId) : undefined;
  const bulkTotal = [...ticked].reduce((s, id) => s + (all.find((a) => a.id === id)?.amount ?? 0), 0);

  const clearFilters = () => {
    setAgentFilter(new Set());
    setTypeFilter(new Set());
    setTeamFilter(new Set());
    setUrgentOnly(false);
  };

  const toggleIn = (set: Set<string>, setter: (s: Set<string>) => void, v: string) => {
    const n = new Set(set);
    if (n.has(v)) n.delete(v);
    else n.add(v);
    setter(n);
    setJustDecided(null);
  };

  const agent = selected ? getAgent(selected.agentId) : undefined;
  const loading = demoState === "loading";

  return (
    <>
      <PageHeader
        title="Approvals"
        count={
          loading ? (
            "Loading"
          ) : (
            <span className="flex items-center gap-3">
              {waiting.length} waiting
              {showSaved && <span aria-hidden className="h-4.5 w-px bg-border max-md:hidden" />}
              {showSaved && <Tooltip content={`${saved.actions.toLocaleString("en-US")} actions decided by policy in 7 days, at about ${MINUTES_PER_REVIEW} minutes of review each.`}>
                <button type="button" className="focus-ring rounded-tiny max-md:hidden">
                  {formatEffort(saved.minutes)} saved this week
                </button>
              </Tooltip>}
            </span>
          )
        }
        actions={
          <SegmentedControl
            className="max-md:hidden"
            label="Whose approvals"
            value={segment}
            onValueChange={(v) => {
              setSegment(v);
              setJustDecided(null);
            }}
            options={[
              { value: "mine", label: "Assigned to me" },
              { value: "everyone", label: "Everyone" },
            ]}
          />
        }
      />

      {liveSrc?.offline && (
        <Banner tone="rejected" bleed role="alert">
          Warg cannot be reached. This queue may be out of date, and decisions will not go through until it is back.
        </Banner>
      )}

      {delegation && delegate && (
        <Banner tone="neutral" bleed actions={<TextButton onClick={() => setDelegation(null)}>End now</TextButton>}>
          Your approvals go to {delegate.name} until {formatWeekday(delegation.until)}.
        </Banner>
      )}

      <Toolbar>
        <Menu>
          <MenuTrigger asChild>
            <FilterPill dropdown icon={<Bot />} pressed={agentFilter.size > 0} count={agentFilter.size}>
              Agent
            </FilterPill>
          </MenuTrigger>
          <MenuContent align="start" width={260}>
            {agentOptions.map((a) => (
              <MenuCheckboxItem
                key={a.id}
                checked={agentFilter.has(a.id)}
                onCheckedChange={() => toggleIn(agentFilter, setAgentFilter, a.id)}
                icon={<AgentAvatar id={a.id} name={a.name} size={20} />}
              >
                {a.name} <span className="text-ink-secondary">{getVendor(a.vendorId)?.name}</span>
              </MenuCheckboxItem>
            ))}
          </MenuContent>
        </Menu>
        <Menu>
          <MenuTrigger asChild>
            <FilterPill dropdown icon={<Layers />} pressed={typeFilter.size > 0} count={typeFilter.size}>
              Action type
            </FilterPill>
          </MenuTrigger>
          <MenuContent align="start" width={240}>
            {typeOptions.map((t) => (
              <MenuCheckboxItem key={t.id} checked={typeFilter.has(t.id)} onCheckedChange={() => toggleIn(typeFilter, setTypeFilter, t.id)} icon={<ActionTypeIcon type={t.id} />}>
                {t.label}
              </MenuCheckboxItem>
            ))}
          </MenuContent>
        </Menu>
        <Menu>
          <MenuTrigger asChild>
            <FilterPill dropdown icon={<Users />} pressed={teamFilter.size > 0} count={teamFilter.size}>
              Team
            </FilterPill>
          </MenuTrigger>
          <MenuContent align="start" width={200}>
            {teams.map((t) => (
              <MenuCheckboxItem key={t} checked={teamFilter.has(t)} onCheckedChange={() => toggleIn(teamFilter, setTeamFilter, t)}>
                {t}
              </MenuCheckboxItem>
            ))}
          </MenuContent>
        </Menu>
        <FilterPill
          pressed={urgentOnly}
          onClick={() => {
            setUrgentOnly(!urgentOnly);
            setJustDecided(null);
          }}
          icon={<span className="size-1.5 rounded-full bg-waiting-solid" />}
        >
          Close to timing out
        </FilterPill>
        {filtersActive && (
          <TextButton tone="secondary" className="ml-2 text-small" onClick={clearFilters}>
            Clear filters
          </TextButton>
        )}
      </Toolbar>

      <div className="flex min-h-0 flex-1">
        {/* Queue */}
        <div className={cn("flex min-h-0 max-md:w-full", mobileDetail && "max-md:hidden")}>
          {loading ? (
            <section aria-label="Queue" aria-busy className="flex w-80 shrink-0 flex-col gap-2 border-r border-border bg-panel p-4 max-md:w-full">
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="flex h-14 items-center gap-3 px-1">
                  <span className="size-8 rounded-control bg-sunken" />
                  <span className="flex flex-1 flex-col gap-2">
                    <span className="h-3 w-4/5 rounded-tiny bg-sunken" />
                    <span className="h-3 w-2/5 rounded-tiny bg-sunken" />
                  </span>
                </div>
              ))}
            </section>
          ) : (
            <QueueColumn
              asked={askState}
              actions={visible}
              selectedId={selected?.id}
              ticked={ticked}
              decisions={decisions}
              onSelect={(id) => {
                select(id);
                setMobileDetail(true);
              }}
              onToggle={toggleTick}
              withinPolicyCount={withinPolicy.length}
              onSelectWithinPolicy={() => setTicked(new Set(withinPolicy.map((a) => a.id)))}
              onApproveSelected={() => setBulkOpen(true)}
              rowRef={(id, el) => {
                if (el) rows.current.set(id, el);
                else rows.current.delete(id);
              }}
            />
          )}
        </div>

        {/* Review canvas */}
        <section data-tour="review" aria-label="Review" className={cn("dot-grid relative flex min-w-0 flex-1 flex-col bg-section", !mobileDetail && "max-md:hidden")}>
          {selected && !loading && demoState !== "error" && (
            <div className="flex h-11 shrink-0 items-center gap-2.5 border-b border-border bg-panel pl-3 pr-3 md:pl-5">
              <IconButton label="Back to queue" className="md:hidden" onClick={() => setMobileDetail(false)}>
                <ChevronLeft />
              </IconButton>
              <AgentAvatar id={selected.agentId} name={agent?.name ?? "Agent"} size={20} />
              <Link href={`/agents/${selected.agentId}`} className="focus-ring rounded-tiny text-body font-medium text-ink underline decoration-1 underline-offset-3 hover:decoration-accent">
                {agent?.name}
              </Link>
              <span className="truncate text-body text-ink-secondary">
                {[selected.team, getVendor(agent?.vendorId ?? "")?.name].filter(Boolean).join(", ")}
              </span>
              <div className="ml-auto flex items-center gap-1">
                <Tooltip content="Open agent">
                  <IconButton label={`Open ${agent?.name}`} onClick={() => router.push(`/agents/${selected.agentId}`)}>
                    <ArrowUpRight />
                  </IconButton>
                </Tooltip>
                <Tooltip content="Previous" shortcut="K">
                  <IconButton label="Previous action" onClick={() => move(-1)} disabled={visible[0]?.id === selected.id}>
                    <ChevronUp />
                  </IconButton>
                </Tooltip>
                <Tooltip content="Next" shortcut="J">
                  <IconButton label="Next action" onClick={() => move(1)} disabled={visible[visible.length - 1]?.id === selected.id}>
                    <ChevronDown />
                  </IconButton>
                </Tooltip>
              </div>
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto">
            {demoState === "error" ? (
              <div className="mx-auto max-w-160 px-6 pt-6">
                <Banner tone="rejected" role="alert" icon={<CircleAlert aria-hidden />} actions={<Button size="sm" icon={<RotateCcw />} onClick={() => router.replace("/approvals")}>Try again</Button>}>
                  Could not load this action. Check your connection and try again.
                </Banner>
              </div>
            ) : loading ? (
              <div className="mx-auto flex max-w-160 flex-col gap-4 px-6 pt-6" aria-busy aria-label="Loading action">
                <div className="h-12 rounded-card border border-border bg-panel" />
                <div className="h-72 rounded-card border border-border bg-panel" />
              </div>
            ) : waiting.length === 0 && !justDecided ? (
              filtersActive ? (
                <InlineState icon={<ListFilter />} title="No actions match these filters." action={<Button onClick={clearFilters}>Clear filters</Button>} className="h-full" />
              ) : (
                fresh ? (
                  <InlineState
                    title="Nothing waits for a person yet."
                    description="When your support agent proposes something a policy sends to a person, it waits here with the agent's case. Write a policy to decide what needs you."
                    action={
                      <Button asChild variant="primary">
                        <Link href="/policies/pol_new_action">Write your first policy</Link>
                      </Button>
                    }
                    className="h-full"
                  />
                ) : (
                  <Greeting />
                )
              )
            ) : selected ? (
              <div className="flex justify-center px-6 pb-32 pt-6">
                <div className="flex w-full max-w-160 flex-col gap-4">
                  {similarItems.length > 0 && !decisions[selected.id] && (
                    <Banner tone="info" icon={<Layers aria-hidden />} actions={<Button size="sm" onClick={() => setSimilarOpen(true)}>Review {similarItems.length}</Button>}>
                      {plural(similarItems.length, `more ${getActionType(selected.type)?.noun ?? "action"}`, `more ${getActionType(selected.type)?.noun ?? "action"}s`)} under {formatMoney(similar.under)} from long-term customers. Approve all {similarItems.length}?
                    </Banner>
                  )}
                  <ReviewCard
                    key={selected.id}
                    action={selected}
                    onOpenEvidence={setEvidence}
                    ask={asks[selected.id] ? { question: asks[selected.id]!.question, by: asks[selected.id]!.by, reply: askState(selected.id) === "replied" ? agentReply(selected.id) : undefined } : undefined}
                  />
                </div>
              </div>
            ) : null}
          </div>

          {selected && !loading && demoState !== "error" && !decisions[selected.id] && (
            <DecisionBar
              label={selected.summary}
              mode={mode}
              armed={armed}
              onModeChange={setMode}
              onStart={startReason}
              onSkip={() => move(1)}
              onChange={() => (isHeld(incident, selected.type) ? toast("Held while agents are paused.", { tone: "neutral", body: "Nothing runs until someone resumes." }) : setChangeOpen(true))}
              held={isHeld(incident, selected.type)}
              onConfirm={confirmReason}
            />
          )}
          {selected && decisions[selected.id] && (
            <DecidedBar decision={decisions[selected.id]!} onUndo={() => undoDecision(selected.id)} />
          )}
        </section>
        {setupOpen && (
          <SetupChecklist
            onClose={() => {
              setSetupOpen(false);
              if (params.get("setup") || params.get("tour")) router.replace("/approvals");
            }}
          />
        )}
      </div>

      {selected && (
        <>
          <ChangeSheet
            action={selected}
            open={changeOpen}
            onOpenChange={setChangeOpen}
            onConfirm={(change, reason) => {
              setChangeOpen(false);
              commit(selected, { status: "approved_with_changes", reason, change });
            }}
          />
          <EvidenceSheet action={selected} index={evidence} onOpenChange={(o) => !o && setEvidence(null)} />
        </>
      )}

      <ConfirmDialog
        open={similarOpen}
        onOpenChange={setSimilarOpen}
        title="Approve similar"
        question={`Approve ${plural(similarItems.length, getActionType(selected?.type ?? "")?.noun ?? "action", `${getActionType(selected?.type ?? "")?.noun ?? "action"}s`)}?`}
        body={
          <ul className="mt-1 flex flex-col divide-y divide-border rounded-card border border-border">
            {similarItems.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-3 py-2 text-small">
                <span className="min-w-0 flex-1 truncate text-ink">{a.summary}</span>
                <span className="tabular text-ink-secondary">customer since {formatYear(getCustomer(a.customerId ?? "")?.since)}</span>
              </li>
            ))}
          </ul>
        }
        confirmLabel={`Approve ${similarItems.length}`}
        onConfirm={() => {
          const items = similarItems;
          items.forEach((a) => decide({ actionId: a.id, status: "approved", reason: "Like other refunds from long-term customers, approved together", at: NOW.toISOString(), userId: me.id }));
          toast(`Approved ${plural(items.length, "action")}.`, {
            body: `${formatMoney(items.reduce((s, a) => s + (a.amount ?? 0), 0))} in total.`,
            action: { label: "Undo", onClick: () => items.forEach((a) => undoDecision(a.id)) },
          });
        }}
      />

      <ConfirmDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        title="Approve selected"
        question={`Approve ${plural(ticked.size, "action")}?`}
        body={`${bulkTotal ? `${formatMoney(bulkTotal)} in total. ` : ""}Each is recorded with the reason "Within policy, approved in bulk".`}
        confirmLabel={`Approve ${ticked.size}`}
        onConfirm={() => {
          const items = all.filter((a) => ticked.has(a.id));
          items.forEach((a) => decide({ actionId: a.id, status: "approved", reason: "Within policy, approved in bulk", at: NOW.toISOString(), userId: me.id }));
          setTicked(new Set());
          setJustDecided(null);
          toast(`Approved ${plural(items.length, "action")}.`, {
            body: `${formatMoney(bulkTotal)} sent.`,
            action: { label: "Undo", onClick: () => items.forEach((a) => undoDecision(a.id)) },
          });
        }}
      />
    </>
  );
}

/** After a decision the bar states the outcome in place, with Undo (Unify 60). */
function DecidedBar({ decision, onUndo }: { decision: LocalDecision; onUndo: () => void }) {
  const rejected = decision.status === "rejected";
  return (
    <div data-decision-bar className="pointer-events-none absolute inset-x-0 bottom-6 z-10 flex justify-center px-6">
      <div role="status" className="pointer-events-auto flex h-11 items-center gap-3 rounded-full border border-border bg-panel pl-4 pr-2 shadow-bar">
        <span className={cn("size-2 rounded-full", rejected ? "bg-rejected-solid" : decision.status === "approved" ? "bg-approved-solid" : "bg-changed-solid")} />
        <span className="text-body text-ink">
          {rejected ? "Rejected" : decision.status === "approved" ? "Approved" : "Approved with changes"}
          <span className="text-ink-secondary">: {decision.reason}</span>
        </span>
        <Button size="sm" shape="pill" variant="ghost" onClick={onUndo}>
          Undo
        </Button>
      </div>
    </div>
  );
}
