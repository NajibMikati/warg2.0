"use client";

import { BookOpen, Code2 } from "lucide-react";
import Link from "next/link";
import { InlineState } from "@/components/ui";
import { PageHeader, PageLoading } from "@/components/shell/page-header";
import { useLive } from "@/components/live/live-provider";
import { formatCount, formatShortDate } from "@/lib/format";
import { demoImports } from "@/lib/tasks";
import { docsHref } from "@/lib/seo";
import { GroupHeader, ProvenLine, StatusGlyph } from "./bits";
import { useTasks } from "./use-tasks";
import { ImportFlow } from "./import-flow";

const SNIPPET = `const task = await warg.tasks.create({
  name: "Refund requests",
  bar: 0.98,
});

const { verdict } =
  await warg.tasks.importCases(task.id, cases);`;

/**
 * Past cases: the first step for every new customer. Two ways in, side by side, as Stack AI offers them: a file for
 * people who do not write code, and three lines for people who do. Either way nothing reaches a live system.
 */
export function PastCases() {
  const live = useLive();
  const { data: tasks, error } = useTasks();
  if (error) return <><PageHeader title="Past cases" /><InlineState className="px-4 py-12" title="Workflows did not load." description="Check your connection and reload the page." /></>;
  if (!tasks) return <PageLoading title="Past cases" />;
  const imports = live ? [] : demoImports();
  return (
    <>
      <PageHeader title="Past cases" />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="px-8 pb-6 pt-8 max-md:px-4">
          <h1 className="text-greeting text-ink">Start with last month&apos;s closed cases</h1>
          <p className="mt-2 max-w-2xl text-body text-ink-secondary">
            Warg scores your agent&apos;s answers against what really happened and returns a first verdict. It reads closed cases only, and nothing is sent anywhere.
          </p>
        </div>
        <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-4 px-8 pb-8 max-xl:grid-cols-1 max-md:px-4">
          <ImportFlow tasks={tasks} />
          <section aria-label="Import from code" className="flex flex-col gap-3 rounded-card border border-border bg-panel p-6">
            <div className="flex items-center gap-2">
              <Code2 className="size-4 text-ink-secondary" aria-hidden />
              <h2 className="text-heading font-semibold text-ink">From code</h2>
            </div>
            <p className="text-body text-ink-secondary">Send the same cases with the SDK or the API. Cases already imported are skipped by their id.</p>
            <pre className="overflow-x-auto rounded-control bg-sunken p-3 font-mono text-small leading-relaxed text-ink" aria-label="Import past cases with the SDK">{SNIPPET}</pre>
            <a href={`${docsHref}/first-verdict`} className="focus-ring mt-auto inline-flex items-center gap-1.5 self-start rounded-tiny text-small text-ink hover:underline">
              <BookOpen className="size-3.5" aria-hidden /> Your first verdict, in the docs
            </a>
          </section>
        </div>
        {!live && imports.length > 0 && (
          <section aria-label="Imports">
            <GroupHeader label="Imports" count={imports.length} />
            <ul>
              {imports.map((i) => (
                <li key={i.taskId} className="relative grid h-12 grid-cols-[14px_minmax(0,1fr)_minmax(0,1.2fr)_8rem_6rem] items-center gap-4 border-b border-border px-8 hover:bg-hover max-lg:grid-cols-[14px_minmax(0,1fr)_6rem] max-md:px-4">
                  <StatusGlyph verdict={i.verdict} />
                  <Link href={`/tasks/${i.taskId}`} className="focus-ring truncate rounded-tiny text-body font-medium text-ink after:absolute after:inset-0">{i.task}</Link>
                  <span className="truncate text-small text-ink-tertiary max-lg:hidden">
                    From {i.from}, outcomes from {i.outcomes}{i.first && i.last ? `, ${formatShortDate(i.first)} to ${formatShortDate(i.last)}` : ""}
                  </span>
                  <span className="text-right text-small max-lg:hidden"><ProvenLine verdict={i.verdict} /></span>
                  <span className="tabular text-right text-small text-ink-secondary">{formatCount(i.cases)} cases</span>
                </li>
              ))}
            </ul>
            <p className="px-8 py-4 text-small text-ink-tertiary max-md:px-4">The first verdict is on past cases alone. Each workflow&apos;s page adds the live cases scored since.</p>
          </section>
        )}
      </div>
    </>
  );
}
