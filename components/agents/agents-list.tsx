"use client";

import { Eye, MoreHorizontal, Pause, Pencil, Play, Plus, Search, Star, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  AgentAvatar,
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  FilterPill,
  IconButton,
  Sparkline,
  InlineMetric,
  InlineState,
  Input,
  Menu,
  MenuContent,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
  PreviewRows,
  Tooltip,
  VDivider,
  toast,
} from "@/components/ui";
import { PageHeader, Toolbar } from "@/components/shell/page-header";
import { cn } from "@/lib/cn";
import { getAgentStats, getLimitSuggestion, getUser, getVendor, getWeeklyAutonomy, listAgents, listUsers, listWaitingActions } from "@/lib/data";
import { formatCount, formatPercent } from "@/lib/format";
import { useAgents, useAppState } from "@/lib/store";
import type { Agent } from "@/lib/types";
import { useLive } from "@/components/live/live-provider";
import { ConnectWizard } from "./connect-wizard";
import { useAgentControls } from "./use-agent-controls";


function AgentRow({ agent, onPause, fresh }: { agent: Agent; onPause: (a: Agent) => void; fresh?: boolean }) {
  const { watching, toggleWatching, dismissedSuggestions, shadow } = useAppState();
  const { setStatus } = useAgentControls();
  const { agentOverrides } = useAppState();
  const status = agentOverrides[agent.id]?.status ?? agent.status;
  const s = getAgentStats(agent.id);
  const owner = getUser(agent.ownerId);
  const suggestion = getLimitSuggestion(agent.id);
  const starred = watching.has(agent.id);
  const router = useRouter();
  const weekly = getWeeklyAutonomy(agent.id);
  const waiting = listWaitingActions().filter((a) => a.agentId === agent.id).length;

  return (
    <li className="group/card relative flex min-h-19 items-center gap-6 rounded-card border border-border bg-panel px-4 py-3 hover:border-border-strong">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <AgentAvatar id={agent.id} name={agent.name} size={32} vendor={getVendor(agent.vendorId)?.name} />
        <div className="min-w-0">
          {/* On a phone the badges wrap under the name instead of squeezing it out. */}
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <Link href={`/agents/${agent.id}`} className="focus-ring max-w-full truncate rounded-tiny text-body font-medium text-ink after:absolute after:inset-0">
              {agent.name}
            </Link>
            <Badge>{getVendor(agent.vendorId)?.name}</Badge>
            {suggestion && !fresh && !dismissedSuggestions.has(suggestion.id) && <Badge>Limit suggestion</Badge>}
            {(shadow.workspace || shadow.agents.includes(agent.id)) && <Badge tone="accent">Watching only</Badge>}
            <span
              role="img"
              aria-label={status === "active" ? "Active" : "Paused"}
              className={cn("size-1.5 shrink-0 rounded-full", status === "active" ? "bg-approved-solid" : "bg-border-control")}
            />
          </div>
          <div className="mt-0.5 flex items-center gap-2.5 text-small text-ink-secondary">
            <span className="truncate">Owner {owner?.name}</span>
            <VDivider className="max-sm:hidden" />
            <span className="whitespace-nowrap max-sm:hidden">Model {agent.modelVersion}</span>
          </div>
        </div>
      </div>
      {fresh ? (
        <p className="shrink-0 text-small text-ink-secondary max-lg:hidden">Connected just now. No actions yet; the first one shows up in Decisions.</p>
      ) : (
      <div className="flex shrink-0 items-center gap-5 max-lg:hidden">
        <InlineMetric value={formatCount(s.actions)} label="Actions (30 days)" />
        <VDivider className="h-10" />
        <InlineMetric value={formatPercent(s.actions ? s.byPolicy / s.actions : 0)} label="Autonomy" />
        {weekly.some((w) => w.decided > 0) && (
          <div className="flex flex-col">
            <Sparkline values={weekly.map((w) => w.value)} label={`Weekly autonomy, ${formatPercent(weekly[0]!.value)} 12 weeks ago, ${formatPercent(weekly[weekly.length - 1]!.value)} this week`} className="h-5" />
            <span className="text-small text-ink-secondary">12 weeks</span>
          </div>
        )}
        <InlineMetric className="max-2xl:hidden" value={s.decided ? formatPercent(s.approvedUnchanged / s.decided) : "None"} label="Approved unchanged" />
        <VDivider className="h-10" />
        <InlineMetric value={<span className={cn(s.bad > 0 && "text-rejected")}>{s.bad}</span>} label="Bad outcomes" />
        <VDivider className="h-10" />
        {waiting > 0 ? (
          <Link href={`/approvals?agent=${agent.id}`} className="focus-ring relative z-1 flex flex-col rounded-tiny hover:[&>span:first-child]:underline">
            <span className="tabular text-body text-waiting">{waiting}</span>
            <span className="text-small text-ink-secondary">Waiting</span>
          </Link>
        ) : (
          <InlineMetric value="0" label="Waiting" />
        )}
      </div>
      )}
      <div className="relative z-1 flex shrink-0 items-center gap-1">
        <Tooltip content={starred ? "Remove from Watching" : "Add to Watching"}>
          <IconButton label={starred ? `Remove ${agent.name} from Watching` : `Add ${agent.name} to Watching`} aria-pressed={starred} onClick={() => toggleWatching(agent.id)}>
            <Star fill={starred ? "currentColor" : "none"} className={starred ? "text-ink" : undefined} />
          </IconButton>
        </Tooltip>
        <Menu>
          <MenuTrigger asChild>
            <IconButton label={`More actions for ${agent.name}`} variant="outline">
              <MoreHorizontal />
            </IconButton>
          </MenuTrigger>
          <MenuContent align="end">
            <MenuItem icon={<Pencil />} onSelect={() => router.push(`/agents/${agent.id}?tab=settings`)}>
              Edit
            </MenuItem>
            {status === "active" ? (
              <MenuItem icon={<Pause />} onSelect={() => onPause(agent)}>
                Pause
              </MenuItem>
            ) : (
              <MenuItem
                icon={<Play />}
                onSelect={() => {
                  setStatus(agent.id, "active");
                  toast(`${agent.name} resumed.`, { body: "New actions route through Warg again." });
                }}
              >
                Resume
              </MenuItem>
            )}
            <MenuSeparator />
            <MenuItem icon={<Trash2 />} tone="danger" disabled>
              Remove
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
    </li>
  );
}

export function PauseDialog({ agent, onOpenChange }: { agent: Agent | null; onOpenChange: (o: boolean) => void }) {
  const { setStatus } = useAgentControls();
  return (
    <ConfirmDialog
      open={!!agent}
      onOpenChange={onOpenChange}
      title="Pause agent"
      question={`Pause ${agent?.name}?`}
      body="It will stop taking actions. New actions it proposes will wait in Approvals until you resume it."
      confirmLabel="Pause agent"
      onConfirm={() => {
        if (!agent) return;
        setStatus(agent.id, "paused");
        toast(`${agent.name} paused.`, {
          tone: "neutral",
          action: { label: "Resume", onClick: () => setStatus(agent.id, "active") },
        });
      }}
    />
  );
}

export function AgentsList() {
  const params = useSearchParams();
  const router = useRouter();
  const { watching, agentOverrides } = useAppState();
  const [watchOnly, setWatchOnly] = useState(false);
  const [activeOnly, setActiveOnly] = useState(false);
  const [owner, setOwner] = useState("all");
  const [q, setQ] = useState("");
  const [pausing, setPausing] = useState<Agent | null>(null);
  const [connectOpen, setConnectOpen] = useState(params.get("connect") === "1");

  const agents = useAgents();
  const live = useLive();
  const { workspaceMode } = useAppState();
  const fresh = workspaceMode === "new";
  // A brand new workspace has one connected agent and no history (ADDENDUM-02 C4).
  const all = params.get("state") === "empty" ? [] : fresh ? agents.filter((a) => a.id === "agt_support") : agents;
  const rows = all.filter(
    (a) =>
      (!watchOnly || watching.has(a.id)) &&
      (!activeOnly || (agentOverrides[a.id]?.status ?? a.status) === "active") &&
      (owner === "all" || a.ownerId === owner) &&
      (!q || `${a.name} ${getVendor(a.vendorId)?.name}`.toLowerCase().includes(q.toLowerCase())),
  );
  const owners = listUsers().filter((u) => all.some((a) => a.ownerId === u.id));

  return (
    <>
      <PageHeader
        title="Agents"
        count={`${all.length} ${all.length === 1 ? "agent" : "agents"}`}
        actions={
          <>
            <Button icon={<Eye />} onClick={() => router.push("/shadow")}>
              Shadow report
            </Button>
            {!live && (
              <Button variant="primary" icon={<Plus />} onClick={() => setConnectOpen(true)}>
                Connect agent
              </Button>
            )}
          </>
        }
      />
      {all.length === 0 ? (
        <EmptyState
          headline={live ? "No agents yet." : "Connect your first agent."}
          description={live ? "Connecting agents from here is on its way. Until then, the Warg team adds them with you." : "Bring in support, sales, finance, or IT agents from any vendor. Every action they take will route through Warg."}
          action={
            live ? undefined : (
              <Button variant="primary" icon={<Plus />} onClick={() => setConnectOpen(true)}>
                Connect agent
              </Button>
            )
          }
          preview={
            <PreviewRows>
              {listAgents().map((a) => (
                <div key={a.id} className="flex h-16 items-center gap-3 px-4">
                  <AgentAvatar id={a.id} name={a.name} />
                  <span className="text-body text-ink">{a.name}</span>
                  <Badge>{getVendor(a.vendorId)?.name}</Badge>
                </div>
              ))}
            </PreviewRows>
          }
        />
      ) : (
        <>
          <Toolbar>
            <FilterPill icon={<Star />} pressed={watchOnly} onClick={() => setWatchOnly(!watchOnly)}>
              Watching
            </FilterPill>
            <FilterPill icon={<span className="size-1.5 rounded-full bg-approved-solid" />} pressed={activeOnly} onClick={() => setActiveOnly(!activeOnly)}>
              Active
            </FilterPill>
            <Menu>
              <MenuTrigger asChild>
                <FilterPill dropdown icon={<Users />} pressed={owner !== "all"}>
                  {owner === "all" ? "Owner" : getUser(owner)?.name}
                </FilterPill>
              </MenuTrigger>
              <MenuContent align="start" width={220}>
                <MenuRadioGroup value={owner} onValueChange={setOwner}>
                  <MenuRadioItem value="all">Any owner</MenuRadioItem>
                  {owners.map((u) => (
                    <MenuRadioItem key={u.id} value={u.id}>
                      {u.name}
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </MenuContent>
            </Menu>
            <div className="flex-1" />
            <Input size="sm" icon={<Search />} aria-label="Search agents" placeholder="Search agents" className="w-60" value={q} onChange={(e) => setQ(e.target.value)} />
          </Toolbar>
          <div className="min-h-0 flex-1 overflow-y-auto bg-section px-8 py-6 max-md:px-4">
            <h2 className="mb-4 text-heading font-semibold text-ink">Agents</h2>
            {rows.length === 0 ? (
              <InlineState
                icon={<Search />}
                title="No agents match these filters."
                action={
                  <Button
                    onClick={() => {
                      setWatchOnly(false);
                      setActiveOnly(false);
                      setOwner("all");
                      setQ("");
                    }}
                  >
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <ul className="flex flex-col gap-3">
                {rows.map((a) => (
                  <AgentRow key={a.id} agent={a} onPause={setPausing} fresh={fresh} />
                ))}
              </ul>
            )}
          </div>
        </>
      )}
      <PauseDialog agent={pausing} onOpenChange={(o) => !o && setPausing(null)} />
      <ConnectWizard open={connectOpen} onOpenChange={setConnectOpen} initialSource={params.get("source")} />
    </>
  );
}
