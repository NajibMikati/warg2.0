"use client";

import { History } from "lucide-react";
import Link from "next/link";
import { Badge, Banner, InlineState } from "@/components/ui";
import { PageHeader, PageLoading } from "@/components/shell/page-header";
import { useLive } from "@/components/live/live-provider";
import { formatCount, formatShortDate } from "@/lib/format";
import { demoImports, pct } from "@/lib/tasks";
import { VerdictBadge } from "./verdict-bits";
import { useTasks } from "./use-tasks";
import { ImportFlow } from "./import-flow";

/**
 * Past cases: the first step for every new customer, and 2.0's Replays page running the AI instead of rules. Warg runs
 * the AI on last month's closed cases, grades each against what really happened, and returns a first verdict.
 */
export function PastCases() {
  const live = useLive();
  const { data: tasks, error } = useTasks();
  if (error) return <><PageHeader title="Past cases" /><InlineState className="px-4 py-12" title="Workflows did not load." description="Check your connection and reload the page." /></>;
  if (!tasks) return <PageLoading title="Past cases" />;
  const imports = live ? [] : demoImports();
  return (
    <>
      <PageHeader title="Past cases" count="Last month first" />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Banner tone="info" bleed icon={<History aria-hidden />}>
          Past cases touch no live system. Warg reads closed cases and their outcomes, and the AI&apos;s answers are graded against them. Nothing is sent anywhere.
        </Banner>
        <div className="flex flex-col gap-6 px-8 py-6 max-md:px-4">
          <ImportFlow tasks={tasks} />
          {!live && (
            <section>
              <h2 className="mb-3 text-heading font-semibold text-ink">Imports</h2>
              <ul className="flex flex-col gap-2">
                {imports.map((i) => (
                  <li key={i.taskId} className="relative grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] items-center gap-6 rounded-card border border-border bg-panel px-5 py-4 hover:border-border-strong max-lg:grid-cols-1 max-lg:gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Link href={`/tasks/${i.taskId}`} className="focus-ring rounded-tiny text-body font-medium text-ink after:absolute after:inset-0">{i.task}</Link>
                        <Badge>{formatCount(i.cases)} cases</Badge>
                      </div>
                      <div className="mt-1 text-small text-ink-secondary">
                        From {i.from}, outcomes from {i.outcomes}, {i.first && i.last ? `${formatShortDate(i.first)} to ${formatShortDate(i.last)}` : ""}, imported {formatShortDate(i.importedAt)}
                      </div>
                    </div>
                    <div className="text-small text-ink-secondary">
                      First report: <b className="tabular font-medium text-ink">{pct(i.verdict.rate)}</b> accuracy, {pct(i.verdict.lower)} proven
                    </div>
                    <VerdictBadge verdict={i.verdict} />
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-small text-ink-secondary">
                The first verdict is on past cases alone. Each task&apos;s page adds the live cases graded since, beside the team.
              </p>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
