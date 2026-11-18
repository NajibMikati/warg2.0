"use client";

import { BookOpen, Gauge } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";
import { AgentAvatar, InlineState, Kbd } from "@/components/ui";
import { PageHeader, PageLoading } from "@/components/shell/page-header";
import { useLive } from "@/components/live/live-provider";
import { cn } from "@/lib/cn";
import { getAgent, getUser, getVendor, listAgents } from "@/lib/data";
import { formatCount, formatLongDate } from "@/lib/format";
import { docsHref } from "@/lib/seo";
import type { TaskView } from "@/lib/tasks";
import type { Agent } from "@/lib/types";
import { nextStep } from "./tasks-view";
import { ColumnHeads, Crumbs, GroupHeader, PropertiesPanel, Property, PropertyGroup, ProvenLine, SectionTitle, StatusGlyph, SummaryLine } from "./bits";
import { levelWords } from "./ladder";
import { useRowKeys } from "./use-row-keys";
import { useTasks } from "./use-tasks";

/**
 * Agents, as Warg 3.0 sees them: the AI being tested, and on which tasks. Warg 2.0's agent pages (limits, autonomy,
 * approvals waiting, pause) are set aside in components/agents and come back when control does.
 */

/** The demo's tasks name the agent they test. A signed-in workspace's tasks do not yet, so its agents list none. */
const tasksOf = (tasks: TaskView[], agentId: string) => tasks.filter((t) => t.agentId === agentId);

const AGENT_COLS = "grid-cols-[20px_minmax(0,220px)_120px_140px_minmax(0,1fr)_80px] max-lg:grid-cols-[20px_minmax(0,1fr)_80px]";

function AgentRow({ agent, tasks, selected }: { agent: Agent; tasks: TaskView[]; selected?: boolean }) {
  const vendor = getVendor(agent.vendorId)?.name;
  const owner = getUser(agent.ownerId)?.name;
  const graded = tasks.reduce((n, t) => n + t.verdict.graded, 0);
  return (
    <li
      data-row={agent.id}
      className={cn("relative grid h-10 items-center gap-4 border-b border-border px-5 text-body hover:bg-hover max-md:px-4", AGENT_COLS, selected && "bg-selected hover:bg-selected")}
    >
      <AgentAvatar id={agent.id} name={agent.name} size={20} vendor={vendor} />
      <Link href={`/agents/${agent.id}`} className="focus-ring truncate rounded-tiny font-medium text-ink after:absolute after:inset-0">{agent.name}</Link>
      <span className="truncate text-ink-secondary max-lg:hidden">{vendor ?? ""}</span>
      <span className="truncate text-ink-secondary max-lg:hidden">{owner ?? ""}</span>
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 max-lg:hidden">
        {tasks.length ? (
          tasks.map((t) => (
            <span key={t.id} className="flex items-center gap-1.5 text-ink-secondary">
              <StatusGlyph verdict={t.verdict} />
              {t.name}
            </span>
          ))
        ) : (
          <span className="text-ink-tertiary">Not tested yet</span>
        )}
      </div>
      <span className="tabular text-right text-ink-secondary">{tasks.length ? formatCount(graded) : ""}</span>
    </li>
  );
}

export function AgentsView() {
  const live = useLive();
  const router = useRouter();
  const { data: tasks, error } = useTasks();
  const agents = listAgents();
  // Tested agents first, then the rest, each in the order the workspace lists them.
  const rows = useMemo(() => {
    const t = tasks ?? [];
    return [...agents].sort((a, b) => Number(tasksOf(t, b.id).length > 0) - Number(tasksOf(t, a.id).length > 0));
  }, [agents, tasks]);
  const open = useCallback((a: Agent) => router.push(`/agents/${a.id}`), [router]);
  const keys = useMemo(() => ({ rowId: (a: Agent) => a.id }), []);
  const { selected } = useRowKeys(rows, open, keys);
  if (error) return <><PageHeader title="Agents" icon={<Gauge aria-hidden strokeWidth={1.75} />} /><InlineState className="px-4 py-12" title="Agents did not load." description="Check your connection and reload the page." /></>;
  if (!tasks) return <PageLoading title="Agents" />;
  const tested = rows.filter((a) => tasksOf(tasks, a.id).length).length;
  return (
    <>
      <PageHeader title="Agents" icon={<Gauge aria-hidden strokeWidth={1.75} />} count={agents.length} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {agents.length ? (
          <>
            <SummaryLine items={[{ value: live ? agents.length : `${tested} of ${agents.length}`, label: live ? "agents connected" : "agents being tested" }, { value: formatCount(tasks.reduce((n, t) => n + t.verdict.graded, 0)), label: "cases scored" }]} />
            <ColumnHeads cols={AGENT_COLS}>
              <span />
              <span>Agent</span>
              <span className="max-lg:hidden">Vendor</span>
              <span className="max-lg:hidden">Owner</span>
              <span className="max-lg:hidden">Workflows</span>
              <span className="text-right">Cases</span>
            </ColumnHeads>
            {[{ label: "Tested", rows: rows.filter((a) => tasksOf(tasks, a.id).length) }, { label: "Not tested yet", rows: rows.filter((a) => !tasksOf(tasks, a.id).length) }]
              .filter((g) => g.rows.length)
              .map((g) => (
                <div key={g.label}>
                  <GroupHeader label={g.label} count={g.rows.length} />
                  <ul>{g.rows.map((a) => <AgentRow key={a.id} agent={a} tasks={tasksOf(tasks, a.id)} selected={selected === a.id} />)}</ul>
                </div>
              ))}
            <p className="flex items-center gap-1.5 px-5 py-3 text-small text-ink-tertiary max-md:hidden"><Kbd>J</Kbd><Kbd>K</Kbd> to move, <Kbd>Enter</Kbd> to open</p>
          </>
        ) : (
          <InlineState
            className="py-12"
            title="No agent connected yet."
            description={<>Shadow any agent from your code in a few lines. <a href={`${docsHref}/first-verdict`} className="underline">Read the quickstart</a></>}
          />
        )}
      </div>
    </>
  );
}

const SNIPPET = `const tools = warg.shadow(caseId, { lookupOrder, issueRefund }, {
  writes: ["issueRefund"], // captured, never sent
});`;

export function AgentView({ id }: { id: string }) {
  const { data: tasks, error } = useTasks();
  const agent = getAgent(id);
  if (!agent) return <><PageHeader title="Agent" /><InlineState className="px-4 py-12" title="No such agent." description={<Link href="/agents" className="underline">Every agent</Link>} /></>;
  if (error) return <><PageHeader title={agent.name} /><InlineState className="px-4 py-12" title="Workflows did not load." description="Check your connection and reload the page." /></>;
  if (!tasks) return <PageLoading title={agent.name} />;
  const mine = tasksOf(tasks, agent.id);
  const vendor = getVendor(agent.vendorId)?.name;
  const owner = getUser(agent.ownerId)?.name;
  return (
    <>
      <Crumbs trail={[{ label: "Agents", href: "/agents" }, { label: agent.name, icon: <AgentAvatar id={agent.id} name={agent.name} size={16} vendor={vendor} /> }]} />
      <div className="flex min-h-0 flex-1 max-xl:flex-col max-xl:overflow-y-auto">
        <div className="min-w-0 flex-1 overflow-y-auto max-xl:overflow-visible">
          <div className="mx-auto flex max-w-[880px] flex-col gap-8 px-8 pb-12 pt-8 max-md:px-4">
            <header>
              <h1 className="text-[22px] font-semibold leading-8 tracking-[-0.02em] text-ink">{agent.name}</h1>
              <p className="mt-1.5 text-body text-ink-secondary">{mine.length ? `Tested on ${mine.length} ${mine.length === 1 ? "workflow" : "workflows"}, scored against real outcomes.` : "Not tested on a workflow yet."}</p>
            </header>
            <section>
              <SectionTitle>Workflows</SectionTitle>
              {mine.length ? (
                <ul className="overflow-hidden rounded-card border border-border">
                  {mine.map((t) => (
                    <li key={t.id} className="relative grid h-10 grid-cols-[16px_minmax(0,1fr)_120px_96px_120px] items-center gap-4 border-b border-border px-4 text-body last:border-b-0 hover:bg-hover max-md:grid-cols-[16px_minmax(0,1fr)_96px]">
                      <StatusGlyph verdict={t.verdict} />
                      <Link href={`/tasks/${t.id}`} className="focus-ring truncate rounded-tiny font-medium text-ink after:absolute after:inset-0">{t.name}</Link>
                      <span className="truncate text-ink-secondary max-md:hidden">{levelWords(t.autonomy, t.fields)}</span>
                      <span className="text-right"><ProvenLine verdict={t.verdict} /></span>
                      <span className="truncate text-right text-ink-tertiary max-md:hidden">{nextStep(t)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-body text-ink-tertiary">Import last month&apos;s cases with its answers, or shadow it on live cases.</p>
              )}
            </section>
            <section>
              <SectionTitle aside={<a href={`${docsHref}/mcp-proxy`} className="hover:text-ink hover:underline">Shadow with no code, over MCP</a>}>Shadow it from your code</SectionTitle>
              <p className="mb-3 max-w-[68ch] text-body text-ink-secondary">Wrap the tools {agent.name} already uses. Writes follow the workflow&apos;s autonomy level; reads run as they do today.</p>
              <pre className="overflow-x-auto rounded-card border border-border bg-section p-4 font-mono text-small leading-relaxed text-ink" aria-label="Code to shadow this agent">{SNIPPET}</pre>
            </section>
          </div>
        </div>
        <PropertiesPanel>
          <PropertyGroup title="Properties">
            {vendor && <Property label="Vendor"><span>{vendor}</span></Property>}
            {owner && <Property label="Owner"><span>{owner}</span></Property>}
            {agent.modelVersion && <Property label="Model"><span className="tabular">{agent.modelVersion}</span></Property>}
            {agent.connectedAt && <Property label="Connected"><span>{formatLongDate(agent.connectedAt)}</span></Property>}
          </PropertyGroup>
          {mine.length > 0 && (
            <PropertyGroup title="Evidence">
              <Property label="Cases scored"><span className="tabular">{formatCount(mine.reduce((n, t) => n + t.verdict.graded, 0))}</span></Property>
              <Property label="Ready"><span className="tabular">{mine.filter((t) => t.verdict.verdict === "go").length} of {mine.length}</span></Property>
            </PropertyGroup>
          )}
          <a href={`${docsHref}/first-verdict`} className="focus-ring inline-flex items-center gap-1.5 self-start rounded-tiny px-1 text-small text-ink-secondary hover:text-ink">
            <BookOpen className="size-3.5" aria-hidden /> The quickstart
          </a>
        </PropertiesPanel>
      </div>
    </>
  );
}

