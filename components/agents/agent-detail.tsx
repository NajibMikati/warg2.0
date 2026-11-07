"use client";

import { Check, CheckCircle2, Cpu, FlaskConical, Gauge, Layers, MoreHorizontal, Pencil, ShieldAlert, Star, TrendingUp, Undo2, X } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  Badge,
  Banner,
  LineChart,
  Button,
  ConfirmDialog,
  Field,
  FieldRow,
  FieldRows,
  IconButton,
  InlineState,
  Input,
  Menu,
  MenuContent,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
  MetricCard,
  Select,
  StatusChip,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TextButton,
  Toggle,
  Tooltip,
  VDivider,
  toast,
  AgentAvatar,
  FilterPill,
} from "@/components/ui";
import { DetailHeader, Toolbar } from "@/components/shell/page-header";
import { ActionTypeIcon } from "@/components/icons";
import { cn } from "@/lib/cn";
import { useLive } from "@/components/live/live-provider";
import { TestActionSheet } from "./test-action-sheet";
import { useAgentControls } from "./use-agent-controls";
import { useMounted } from "@/lib/use-mounted";
import {
  formatLimit,
  getActionType,
  getAgent,
  getAgentStats,
  getLimitRows,
  getLimitSuggestion,
  getPolicyHeader,
  getUser,
  getVendor,
  listDecisions,
  listPolicies,
  listUsers,
  getLimitChanges,
  getModelChange,
  getWeeklyAutonomy,
  MINUTES_PER_REVIEW,
  timeSavedThisWeek,
} from "@/lib/data";
import { formatCount, formatEffort, formatLongDate, formatMoney, formatPercent, formatShortDate, formatWeekday, formatWhen } from "@/lib/format";
import { useAgents, useAppState } from "@/lib/store";
import { PauseDialog } from "./agents-list";

const periods = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
];

export function AgentDetail({ id }: { id: string }) {
  const agents = useAgents();
  const mounted = useMounted();
  const agent = getAgent(id) ?? agents.find((a) => a.id === id);
  const params = useSearchParams();
  const router = useRouter();
  const { watching, toggleWatching, dismissedSuggestions, setSuggestionDismissed, agentOverrides, bumpPolicyVersion, policyVersions, shadow, setShadow, testActions } = useAppState();
  const { setStatus, setLimit } = useAgentControls();
  const live = useLive();
  const [testing, setTesting] = useState(false);
  const [tab, setTab] = useState(params.get("tab") ?? "limits");
  const [period, setPeriod] = useState("30");
  const [typeFilter, setTypeFilter] = useState("all");
  const [pausing, setPausing] = useState(false);
  const [raising, setRaising] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [confirmLimit, setConfirmLimit] = useState<{ type: string; value: number } | null>(null);

  // Agents connected in this demo exist only in the browser, so wait for it before saying "not found".
  if (!agent) return !mounted ? null : <InlineState title="This agent does not exist." description="It may have been removed." action={<Button onClick={() => router.push("/agents")}>Back to agents</Button>} className="h-full" />;

  const status = agentOverrides[agent.id]?.status ?? agent.status;
  const vendor = getVendor(agent.vendorId);
  const owner = getUser(agent.ownerId);
  // Counted for the chosen period, never scaled from another one.
  const s = getAgentStats(agent.id, Number(period));
  const suggestion = getLimitSuggestion(agent.id);
  const showSuggestion = suggestion && !dismissedSuggestions.has(suggestion.id);
  const starred = watching.has(agent.id);
  const rows = getLimitRows(agent.id, Number(period));
  const limitValue = (t: string) => agentOverrides[agent.id]?.limits?.[t] ?? agent.limits.find((l) => l.actionTypeId === t)?.value ?? 0;
  const decisions = listDecisions().filter((d) => d.action.agentId === agent.id && (typeFilter === "all" || d.action.type === typeFilter));
  const policies = listPolicies().filter((p) => p.actionTypeIds.some((t) => agent.limits.some((l) => l.actionTypeId === t)));
  const autonomy = s.actions ? s.byPolicy / s.actions : 0;
  // Nothing has come through yet: the page waits for the first action rather than show a page of zeros.
  const waiting = getAgentStats(agent.id, 3650).actions === 0 && !testActions.some((t) => t.agentId === agent.id);
  const model = getModelChange(agent.id);
  const shadowed = live ? !!agent.watchOnly : shadow.workspace || shadow.agents.includes(agent.id);
  const weekly = getWeeklyAutonomy(agent.id);
  const changes = getLimitChanges(agent.id);
  const saved = timeSavedThisWeek(agent.id);
  const weekIndex = (iso: string) => Math.max(0, weekly.findLastIndex((w) => w.start <= new Date(iso).toISOString()));
  const suggestionPolicy = suggestion ? getPolicyHeader(suggestion.policyId) : undefined;
  const nextVersion = suggestion ? (policyVersions[suggestion.policyId] ?? suggestionPolicy?.publishedVersion ?? 1) + 1 : 1;

  const saveLimit = (type: string, value: number) => {
    const current = limitValue(type);
    if (value > current) setConfirmLimit({ type, value });
    else {
      setLimit(agent.id, type, value);
      toast("Limit lowered.", { body: `${agent.name} now sends more ${getActionType(type)?.noun}s to people.` });
    }
    setEditing(null);
  };

  return (
    <>
      <DetailHeader
        backHref="/agents"
        backLabel="Back to agents"
        leading={<AgentAvatar id={agent.id} name={agent.name} size={40} vendor={vendor?.name} />}
        title={agent.name}
        chips={
          <>
            <Badge>{vendor?.name}</Badge>
            {shadowed && <Badge tone="accent">Watching only</Badge>}
            <Tooltip content={starred ? "Remove from Watching" : "Add to Watching"}>
              <IconButton size="sm" label={starred ? `Remove ${agent.name} from Watching` : `Add ${agent.name} to Watching`} aria-pressed={starred} onClick={() => toggleWatching(agent.id)}>
                <Star fill={starred ? "currentColor" : "none"} className={starred ? "text-ink" : undefined} />
              </IconButton>
            </Tooltip>
          </>
        }
        meta={
          <>
            <span>Model {agent.modelVersion}</span>
            <VDivider />
            <span>Owner {owner?.name}</span>
            <VDivider />
            <span>Connected {formatLongDate(agent.connectedAt)}</span>
          </>
        }
        actions={
          <>
            <label className="mr-2 flex items-center gap-2.5">
              <Badge tone={status === "active" ? "approved" : "neutral"} dot={status === "active"}>
                {status === "active" ? "Active" : "Paused"}
              </Badge>
              <Toggle
                checked={status === "active"}
                aria-label={status === "active" ? `Pause ${agent.name}` : `Resume ${agent.name}`}
                onCheckedChange={(v) => {
                  if (!v) setPausing(true);
                  else {
                    setStatus(agent.id, "active");
                    toast(`${agent.name} resumed.`, { body: "New actions route through Warg again." });
                  }
                }}
              />
            </label>
            {!live && (
              <Button icon={<FlaskConical />} onClick={() => setTesting(true)}>
                Send a test action
              </Button>
            )}
            <Button icon={<Pencil />} onClick={() => setTab("settings")}>
              Edit
            </Button>
            <Menu>
              <MenuTrigger asChild>
                <IconButton label={`More actions for ${agent.name}`} variant="outline">
                  <MoreHorizontal />
                </IconButton>
              </MenuTrigger>
              <MenuContent align="end">
                <MenuItem icon={<Layers />} onSelect={() => router.push(`/decisions?agent=${agent.id}`)}>
                  Open in Decisions
                </MenuItem>
                <MenuItem icon={<X />} tone="danger" disabled>
                  Remove agent
                </MenuItem>
              </MenuContent>
            </Menu>
          </>
        }
      />
      <Toolbar>
        <Menu>
          <MenuTrigger asChild>
            <FilterPill dropdown icon={<Layers />} pressed={typeFilter !== "all"}>
              {typeFilter === "all" ? "Action type" : getActionType(typeFilter)?.label}
            </FilterPill>
          </MenuTrigger>
          <MenuContent align="start" width={220}>
            <MenuRadioGroup value={typeFilter} onValueChange={setTypeFilter}>
              <MenuRadioItem value="all">All action types</MenuRadioItem>
              {agent.limits.map((l) => (
                <MenuRadioItem key={l.actionTypeId} value={l.actionTypeId} icon={<ActionTypeIcon type={l.actionTypeId} />}>
                  {getActionType(l.actionTypeId)?.label}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
        <Select aria-label="Period" size="sm" shape="pill" className="w-40" value={period} onValueChange={setPeriod} options={periods} />
      </Toolbar>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {status === "paused" && (
          <Banner tone="neutral" bleed actions={<TextButton onClick={() => setStatus(agent.id, "active")}>Resume</TextButton>}>
            {agent.name} is paused. New actions it proposes wait in Approvals.
          </Banner>
        )}
        <div className="flex flex-col gap-4 bg-sunken px-8 py-6 max-md:px-4">
          {model && (
            <Banner tone={model.recoveredAt ? "info" : "waiting"} icon={<Cpu aria-hidden />}>
              Model changed {formatShortDate(model.at)}. {getActionType(model.actionTypeId)?.label} amounts {model.amountChange >= 0 ? "up" : "down"} {formatPercent(Math.abs(model.amountChange))} since. Limits tightened until {model.cleanNeeded} clean decisions.{" "}
              {model.recoveredAt ? (
                <b className="font-medium">Restored {formatWeekday(model.recoveredAt)} after {model.cleanNeeded} clean decisions.</b>
              ) : (
                <b className="font-medium">{model.clean} of {model.cleanNeeded} so far.</b>
              )}
            </Banner>
          )}
          {showSuggestion && suggestion && (
            <Banner
              tone="info"
              icon={<TrendingUp aria-hidden />}
              actions={
                <>
                  <TextButton onClick={() => router.push(`/decisions?agent=${agent.id}&type=${suggestion.actionTypeId}&amount=500`)}>Review evidence</TextButton>
                  <Button
                    onClick={() => {
                      setSuggestionDismissed(suggestion.id, true);
                      toast("Suggestion dismissed.", { tone: "neutral", action: { label: "Undo", onClick: () => setSuggestionDismissed(suggestion.id, false) } });
                    }}
                  >
                    Dismiss
                  </Button>
                  <Button variant="primary" onClick={() => setRaising(true)}>
                    Raise limit
                  </Button>
                </>
              }
            >
              Raise the {getActionType(suggestion.actionTypeId)?.noun} limit from {formatMoney(suggestion.from.value)} to {formatMoney(suggestion.to.value)}? You approved {suggestion.evidence.approved} of{" "}
              {suggestion.evidence.total} {getActionType(suggestion.actionTypeId)?.noun}s in that range in the last {suggestion.evidence.days} days without changes, and{" "}
              {suggestion.evidence.badOutcomes === 0 ? "none had a bad outcome." : `${suggestion.evidence.badOutcomes} had a bad outcome.`}
            </Banner>
          )}
          {waiting ? (
            <section aria-label="Waiting for the first action" className="flex items-center gap-4 rounded-card border border-border bg-panel p-6 max-md:flex-col max-md:items-start">
              {agent.firstAction ? <Check className="size-4 shrink-0 text-approved" aria-hidden /> : <span className="listen-dot shrink-0" aria-hidden />}
              {agent.firstAction ? (
                <div className="min-w-0 flex-1">
                  <p className="text-body font-medium text-ink">First action: {agent.firstAction.summary}</p>
                  <p className="mt-0.5 text-small text-ink-secondary">
                    {agent.firstAction.reason} Its numbers fill in here as it keeps acting.
                  </p>
                </div>
              ) : (
                <div className="min-w-0 flex-1">
                  <p className="text-body font-medium text-ink">Waiting for {agent.name}&apos;s first action</p>
                  <p className="mt-0.5 text-small text-ink-secondary">
                    {shadowed ? "It is in Watch only: Warg decides and records each action, and holds nothing. " : "Actions over its limits will wait in Approvals. "}
                    Its first action shows up here, and in Decisions, the moment it arrives.
                  </p>
                </div>
              )}
              <Button icon={<FlaskConical />} onClick={() => setTesting(true)}>
                Send a test action
              </Button>
            </section>
          ) : (
          <>
          <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 max-xl:grid-cols-2 max-md:grid-cols-1">
            <MetricCard label="Autonomy" icon={<Gauge />} help="Share of actions decided by policy, without a person." value={autonomy} format={{ style: "percent", maximumFractionDigits: 0 }} detail={`of ${formatCount(s.actions)} actions in the period`}>
              <MetricCard nested dotClassName="bg-approved-solid" label="By policy" value={s.byPolicy} detail="automatic" />
              <MetricCard nested dotClassName="bg-changed-solid" label="By people" value={s.byPeople} detail="in Approvals" />
            </MetricCard>
            <MetricCard label="Approved unchanged" icon={<CheckCircle2 />} help="Actions people approved exactly as proposed." value={s.approvedUnchanged} detail={`of ${formatCount(s.decided)} approved by people`} />
            <MetricCard label="Bad outcomes" icon={<ShieldAlert />} help="Approved actions later found wrong: disputes, repeat contacts, reversals." value={s.bad} detail={s.bad ? "need a look" : "Nothing to report"} />
            <MetricCard label="Reversed" icon={<Undo2 />} value={s.reversed} detail="in the period" />
          </div>
          <section aria-label="Weekly autonomy" className="flex gap-8 rounded-card border border-border bg-panel p-5 max-lg:flex-col">
            <div className="min-w-0 max-w-170 flex-1">
            <div className="mb-3">
              <h2 className="text-body font-medium text-ink">Autonomy, weekly</h2>
              <span className="text-small text-ink-secondary">Share of {agent.name.toLowerCase()} actions decided by policy, last 12 weeks</span>
            </div>
            <LineChart
              label={`${agent.name} weekly autonomy`}
              values={weekly.map((w) => w.value)}
              labels={weekly.map((w) => w.label)}
              min={0}
              max={1}
              height={190}
              markers={changes.map((c) => ({ index: weekIndex(c.at), label: c.label, tone: c.tone, when: formatShortDate(c.at) }))}
            />
            </div>
            <div className="flex w-64 shrink-0 flex-col gap-1 border-l border-border pl-8 max-lg:w-auto max-lg:border-l-0 max-lg:border-t max-lg:pl-0 max-lg:pt-4">
              <span className="text-small text-ink-secondary">Time saved this week</span>
              <span className="text-metric text-ink">{formatEffort(saved.minutes)}</span>
              <span className="text-small text-ink-secondary">
                {formatCount(saved.actions)} actions decided by policy, at about {MINUTES_PER_REVIEW} minutes of review each.
              </span>
            </div>
          </section>
          </>
          )}
        </div>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="px-8 max-md:px-4">
            <TabsTrigger value="limits">Limits</TabsTrigger>
            <TabsTrigger value="decisions">Decisions</TabsTrigger>
            <TabsTrigger value="policies">Policies</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="limits" className="flex flex-col gap-3 px-8 py-6 max-md:px-4">
            {agent.limits
              .filter((l) => typeFilter === "all" || l.actionTypeId === typeFilter)
              .map((l) => {
                const def = getActionType(l.actionTypeId);
                const r = rows[l.actionTypeId] ?? { decided: 0, approved: 0, changed: 0, rejected: 0, bad: 0 };
                const value = limitValue(l.actionTypeId);
                const isEditing = editing === l.actionTypeId;
                return (
                  <div key={l.actionTypeId} className="flex min-h-18 items-center gap-6 rounded-card border border-border px-4 py-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border text-ink-secondary [&_svg]:size-4">
                      <ActionTypeIcon type={l.actionTypeId} />
                    </span>
                    {/* Room for a two-word kind, so a long limit beside it never runs over it. */}
                    <div className="min-w-32 flex-1">
                      <p className="text-body font-medium text-ink">{def?.label}</p>
                      <p className="text-small text-ink-secondary">{def?.domain === "money" ? "Money" : def?.domain === "customer" ? "Customers" : def?.domain === "access" ? "Access" : "Communication"}</p>
                    </div>
                    {/* One width on every row, so the counts beside it line up down the list. */}
                    <div className="flex w-60 shrink-0 items-center justify-end gap-2">
                      {isEditing ? (
                        <form
                          className="flex items-center gap-1"
                          onSubmit={(e) => {
                            e.preventDefault();
                            const v = Number(draft);
                            if (!Number.isNaN(v) && v >= 0) saveLimit(l.actionTypeId, v);
                          }}
                        >
                          <Input
                            size="sm"
                            autoFocus
                            aria-label={`Automatic limit for ${def?.label}`}
                            className="w-28"
                            inputMode="decimal"
                            value={draft}
                            onChange={(e) => setDraft(e.target.value.replace(/[^\d.]/g, ""))}
                            onKeyDown={(e) => e.key === "Escape" && setEditing(null)}
                          />
                          <IconButton type="submit" label="Save limit" size="sm">
                            <Check />
                          </IconButton>
                          <IconButton label="Cancel" size="sm" onClick={() => setEditing(null)}>
                            <X />
                          </IconButton>
                        </form>
                      ) : (
                        <>
                          <div className="flex flex-col whitespace-nowrap text-right">
                            <span className="tabular text-body text-ink">{formatLimit({ ...l, value }, def?.noun)}</span>
                            <span className="text-small text-ink-secondary">Automatic limit</span>
                          </div>
                          <IconButton
                            size="sm"
                            label={`Edit the ${def?.label} limit`}
                            onClick={() => {
                              setDraft(String(value));
                              setEditing(l.actionTypeId);
                            }}
                          >
                            <Pencil />
                          </IconButton>
                        </>
                      )}
                    </div>
                    <VDivider className="h-10 max-lg:hidden" />
                    {/* The counts give way first: each keeps its column, and they share whatever the limit leaves. */}
                    <div className="flex min-w-0 gap-4 max-lg:hidden">
                      {(
                        [
                          ["Decided", r.decided],
                          ["Approved", r.approved],
                          ["Changed", r.changed],
                          ["Rejected", r.rejected],
                          ["Bad outcomes", r.bad],
                        ] as const
                      ).map(([k, v]) => (
                        <div key={k} className="flex w-22 min-w-0 shrink flex-col whitespace-nowrap">
                          <span className={cn("tabular text-body", k === "Bad outcomes" && v > 0 ? "text-rejected" : "text-ink")}>{formatCount(v)}</span>
                          <span className="text-small text-ink-secondary">{k}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
          </TabsContent>

          <TabsContent value="decisions" className="pb-6">
            <table className="w-full border-separate border-spacing-0 text-body">
              <thead>
                <tr className="h-8 text-label text-ink-secondary">
                  <th className="border-b border-border pl-8 text-left font-normal">Action</th>
                  <th className="border-b border-border px-4 text-left font-normal">Status</th>
                  <th className="border-b border-border px-4 text-left font-normal">Reason</th>
                  <th className="border-b border-border pr-8 text-right font-normal">Time</th>
                </tr>
              </thead>
              <tbody>
                {testActions
                  .filter((t) => t.agentId === agent.id)
                  .reverse()
                  .map((t) => (
                    <tr key={t.id} className="h-11">
                      <td className="max-w-0 truncate border-b border-border pl-8 text-ink">
                        <span className="mr-2">
                          <Badge tone="accent">Test</Badge>
                        </span>
                        {getActionType(t.type)?.label}
                        {t.amount != null ? ` of ${formatMoney(t.amount)}` : ""} for {t.customer}
                      </td>
                      <td className="w-52 border-b border-border px-4 text-small text-ink-secondary">Not sent</td>
                      <td className="max-w-0 truncate border-b border-border px-4 text-ink-secondary" title={t.why.join(". ")}>
                        Warg would: {t.verdict}
                      </td>
                      <td className="tabular w-28 border-b border-border pr-8 text-right text-ink-secondary">{formatWhen(t.at)}</td>
                    </tr>
                  ))}
                {decisions.slice(0, 25).map((d) => (
                  <tr key={d.id} className="h-11 hover:bg-hover">
                    <td className="max-w-0 truncate border-b border-border pl-8">
                      <Link href={`/decisions?record=${d.id}&agent=${agent.id}`} className="focus-ring rounded-tiny text-ink hover:underline">
                        {d.action.summary}
                      </Link>
                    </td>
                    <td className="w-52 border-b border-border px-4">
                      <StatusChip status={d.status} />
                    </td>
                    <td className="max-w-0 truncate border-b border-border px-4 text-ink-secondary">{d.reason ?? <span className="text-ink-tertiary">-</span>}</td>
                    <td className="tabular w-28 border-b border-border pr-8 text-right text-ink-secondary">{formatWhen(d.decidedAt ?? d.action.requestedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-8 pt-4">
              <Button onClick={() => router.push(`/decisions?agent=${agent.id}`)}>See all {formatCount(decisions.length)} decisions</Button>
            </div>
          </TabsContent>

          <TabsContent value="policies" className="flex flex-col gap-3 px-8 py-6">
            {policies.map((p) => (
              <Link key={p.id} href={`/policies/${p.id}`} className="focus-ring flex min-h-15 items-center gap-4 rounded-card border border-border px-4 hover:border-border-strong">
                <span className="flex-1">
                  <span className="block text-body font-medium text-ink">{p.name}</span>
                  <span className="block text-small text-ink-secondary">{p.type === "customer_check" ? "Customer check" : "Action policy"}</span>
                </span>
                {p.hasDraft && <Badge>Draft changes</Badge>}
                <span className="text-small text-ink-secondary">Version {policyVersions[p.id] ?? p.publishedVersion}</span>
              </Link>
            ))}
          </TabsContent>

          <TabsContent value="settings" className="max-w-160 px-8 py-6">
            <form
              className="flex flex-col gap-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (!live) toast("Saved.", { body: `${agent.name} settings are updated.` });
              }}
            >
              <Field label="Name">{(f) => <Input id={f.id} defaultValue={agent.name} disabled={!!live} />}</Field>
              <Field label="Owner" help="Gets limit suggestions and bad outcome alerts.">
                {(f) => <Select id={f.id} aria-describedby={f.describedBy} defaultValue={agent.ownerId} disabled={!!live} options={listUsers().map((u) => ({ value: u.id, label: u.name }))} />}
              </Field>
              <Field label="Description">{(f) => <Input id={f.id} defaultValue={agent.description} disabled={!!live} />}</Field>
              <div className="flex items-start gap-4 rounded-card border border-border p-4">
                <div className="flex-1">
                  <p className="text-body font-medium text-ink">Watch only</p>
                  <p className="text-small text-ink-secondary">Record what Warg would decide for this agent, and let every action through.</p>
                </div>
                <Toggle
                  aria-label={`Watch only for ${agent.name}`}
                  checked={shadowed}
                  disabled={!live && shadow.workspace}
                  onCheckedChange={(v) => live ? live.updateAgent(agent.id, { watch_only: v }) : setShadow({ ...shadow, agents: v ? [...shadow.agents, agent.id] : shadow.agents.filter((x) => x !== agent.id) })}
                />
              </div>
              <FieldRows bordered>
                <FieldRow label="Vendor">{vendor?.name}</FieldRow>
                <FieldRow label="Model version">{agent.modelVersion}</FieldRow>
                <FieldRow label="Agent ID">
                  <span className="font-mono text-label">{agent.id}</span>
                </FieldRow>
              </FieldRows>
              {!live && (
                <div>
                  <Button type="submit" variant="primary">
                    Save
                  </Button>
                </div>
              )}
            </form>
          </TabsContent>
        </Tabs>
      </div>

      <PauseDialog agent={pausing ? agent : null} onOpenChange={(o) => !o && setPausing(false)} />
      <TestActionSheet agent={agent} open={testing} onOpenChange={setTesting} />
      {suggestion && (
        <ConfirmDialog
          open={raising}
          onOpenChange={setRaising}
          title="Raise limit"
          question={`Raise the ${getActionType(suggestion.actionTypeId)?.noun} limit to ${formatMoney(suggestion.to.value)}?`}
          body={`${agent.name} will approve ${getActionType(suggestion.actionTypeId)?.noun}s up to ${formatMoney(suggestion.to.value)} without asking. ${suggestionPolicy?.name} becomes version ${nextVersion}.`}
          confirmLabel="Raise limit"
          onConfirm={() => {
            setLimit(agent.id, suggestion.actionTypeId, suggestion.to.value);
            setSuggestionDismissed(suggestion.id, true);
            bumpPolicyVersion(suggestion.policyId, nextVersion, suggestionPolicy?.name);
            toast("Limit raised.", { body: `${suggestionPolicy?.name} is now version ${nextVersion}.` });
          }}
        />
      )}
      <ConfirmDialog
        open={!!confirmLimit}
        onOpenChange={(o) => !o && setConfirmLimit(null)}
        title="Raise limit"
        question={confirmLimit ? `Raise the ${getActionType(confirmLimit.type)?.noun} limit to ${formatLimit({ kind: getActionType(confirmLimit.type)?.limitKind === "count" ? "count" : "amount", value: confirmLimit.value, period: agent.limits.find((l) => l.actionTypeId === confirmLimit.type)?.period }, getActionType(confirmLimit.type)?.noun)}?` : ""}
        body={`${agent.name} will decide more on its own. People see fewer of these in Approvals.`}
        confirmLabel="Raise limit"
        onConfirm={() => {
          if (!confirmLimit) return;
          setLimit(agent.id, confirmLimit.type, confirmLimit.value);
          toast("Limit raised.", { body: `${agent.name} limit for ${getActionType(confirmLimit.type)?.label} is updated.` });
        }}
      />
    </>
  );
}
