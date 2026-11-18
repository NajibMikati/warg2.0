"use client";

import { BookOpen } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";
import { AgentAvatar, Badge, InlineMetric, InlineState, Kbd, VDivider } from "@/components/ui";
import { DetailHeader, PageHeader, PageLoading } from "@/components/shell/page-header";
import { useLive } from "@/components/live/live-provider";
import { cn } from "@/lib/cn";
import { getAgent, getUser, getVendor, listAgents } from "@/lib/data";
import { formatCount, formatLongDate } from "@/lib/format";
import { docsHref } from "@/lib/seo";
import { pct, verdictSentence, type TaskView } from "@/lib/tasks";
import type { Agent } from "@/lib/types";
import { nextStep } from "./tasks-view";
import { RateMeter, VerdictBadge } from "./verdict-bits";
import { useRowKeys } from "./use-row-keys";
import { useTasks } from "./use-tasks";

/**
 * Agents, as Warg 3.0 sees them: the AI being tested, and on which tasks. Warg 2.0's agent pages (limits, autonomy,
 * approvals waiting, pause) are set aside in components/agents and come back when control does.
 */

/** The demo's tasks name the agent they test. A signed-in workspace's tasks do not yet, so its agents list none. */
const tasksOf = (tasks: TaskView[], agentId: string) => tasks.filter((t) => t.agentId === agentId);

function AgentRow({ agent, tasks, selected }: { agent: Agent; tasks: TaskView[]; selected?: boolean }) {
  const vendor = getVendor(agent.vendorId)?.name;
  const owner = getUser(agent.ownerId)?.name;
  const go = tasks.filter((t) => t.verdict.verdict === "go").length;
  const graded = tasks.reduce((n, t) => n + t.verdict.graded, 0);
  return (
    <li data-row={agent.id} className={cn("relative flex min-h-19 items-center gap-6 rounded-card border bg-panel px-4 py-3 hover:border-border-strong max-md:flex-wrap", selected ? "border-accent" : "border-border")}>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <AgentAvatar id={agent.id} name={agent.name} size={32} vendor={vendor} />
        <div className="min-w-0">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <Link href={`/agents/${agent.id}`} className="focus-ring truncate rounded-tiny text-body font-medium text-ink after:absolute after:inset-0">{agent.name}</Link>
            {vendor && <Badge>{vendor}</Badge>}
          </div>
          <div className="mt-0.5 flex items-center gap-2.5 text-small text-ink-secondary">
            {owner && <span className="truncate">Owner {owner}</span>}
            {owner && agent.modelVersion && <VDivider className="max-sm:hidden" />}
            {agent.modelVersion && <span className="whitespace-nowrap max-sm:hidden">Model {agent.modelVersion}</span>}
          </div>
        </div>
      </div>
      {tasks.length ? (
        <div className="flex shrink-0 items-center gap-5">
          <div className="flex flex-wrap justify-end gap-1.5">
            {tasks.map((t) => (
              <span key={t.id} className="flex items-center gap-1.5 text-small text-ink-secondary">
                {t.name} <VerdictBadge verdict={t.verdict} />
              </span>
            ))}
          </div>
          <VDivider className="h-10 max-lg:hidden" />
          <InlineMetric className="max-lg:hidden" value={`${go} of ${tasks.length}`} label="Tasks at go" />
          <VDivider className="h-10 max-lg:hidden" />
          <InlineMetric className="max-lg:hidden" value={formatCount(graded)} label="Cases graded" />
        </div>
      ) : (
        <span className="shrink-0 text-small text-ink-secondary">Not tested on a task yet</span>
      )}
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
  if (error) return <><PageHeader title="Agents" /><InlineState className="px-4 py-12" title="Agents did not load." description="Check your connection and reload the page." /></>;
  if (!tasks) return <PageLoading title="Agents" />;
  const tested = rows.filter((a) => tasksOf(tasks, a.id).length).length;
  return (
    <>
      <PageHeader title="Agents" count={agents.length} />
      <div className="min-h-0 flex-1 overflow-y-auto px-8 py-6 max-md:px-4">
        {agents.length ? (
          <>
            <p className="mb-4 text-body text-ink-secondary">
              {live ? "The AI your workspace has connected." : `${tested} of ${agents.length} agents are being tested on a task.`} Each one works real cases in shadow, beside the team, and is graded by what really happened.
            </p>
            <ul className="flex flex-col gap-2">{rows.map((a) => <AgentRow key={a.id} agent={a} tasks={tasksOf(tasks, a.id)} selected={selected === a.id} />)}</ul>
            <p className="mt-4 flex items-center gap-1.5 text-small text-ink-secondary max-md:hidden"><Kbd>J</Kbd><Kbd>K</Kbd> to move, <Kbd>Enter</Kbd> to open</p>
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
  if (error) return <><PageHeader title={agent.name} /><InlineState className="px-4 py-12" title="Tasks did not load." description="Check your connection and reload the page." /></>;
  if (!tasks) return <PageLoading title={agent.name} />;
  const mine = tasksOf(tasks, agent.id);
  const vendor = getVendor(agent.vendorId)?.name;
  const owner = getUser(agent.ownerId)?.name;
  return (
    <>
      <DetailHeader
        backHref="/agents"
        backLabel="Every agent"
        leading={<AgentAvatar id={agent.id} name={agent.name} size={40} vendor={vendor} />}
        title={agent.name}
        chips={vendor ? <Badge>{vendor}</Badge> : undefined}
        meta={
          <>
            {agent.modelVersion && <span>Model {agent.modelVersion}</span>}
            {owner && <><VDivider /><span>Owner {owner}</span></>}
            {agent.connectedAt && <><VDivider /><span>Connected {formatLongDate(agent.connectedAt)}</span></>}
          </>
        }
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <section className="px-8 py-6 max-md:px-4">
          <h2 className="mb-3 text-heading font-semibold text-ink">Tasks it is tested on</h2>
          {mine.length ? (
            <ul className="flex flex-col gap-3">
              {mine.map((t) => (
                <li key={t.id} className="relative rounded-card border border-border bg-panel px-5 py-4 hover:border-border-strong">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/tasks/${t.id}`} className="focus-ring rounded-tiny text-body font-medium text-ink after:absolute after:inset-0">{t.name}</Link>
                    <VerdictBadge verdict={t.verdict} />
                    <span className="flex-1" />
                    <span className="text-small text-ink-secondary">{nextStep(t)}</span>
                  </div>
                  <p className="mt-2 text-body text-ink-secondary">{verdictSentence(t)}</p>
                  <RateMeter verdict={t.verdict} className="mt-2" />
                  <p className="mt-6 text-small text-ink-secondary">
                    Team right {pct(t.verdict.teamRate)} by the same outcomes, {formatCount(t.verdict.open)} cases still open.
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <InlineState className="rounded-card border border-border py-10" title={`${agent.name} is not tested on a task yet.`} description="Import last month's cases with its answers, or shadow it on live cases from your code." />
          )}
        </section>
        <section className="px-8 pb-8 max-md:px-4">
          <h2 className="mb-2 text-heading font-semibold text-ink">Shadow it from your code</h2>
          <p className="mb-3 max-w-2xl text-body text-ink-secondary">Wrap the tools {agent.name} already uses. Its writes are captured and answered as the real system would, and never sent. Its reads run as they do today.</p>
          <pre className="overflow-x-auto rounded-control bg-sunken p-4 font-mono text-small text-ink" aria-label="Code to shadow this agent">{SNIPPET}</pre>
          <a href={`${docsHref}/first-verdict`} className="focus-ring mt-3 inline-flex items-center gap-1.5 rounded-tiny text-small text-accent hover:underline">
            <BookOpen className="size-3.5" aria-hidden /> The quickstart
          </a>
        </section>
      </div>
    </>
  );
}

