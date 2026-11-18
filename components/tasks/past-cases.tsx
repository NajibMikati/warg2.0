"use client";

import { BookOpen, Code2, History } from "lucide-react";
import Link from "next/link";
import { InlineState } from "@/components/ui";
import { PageHeader, PageLoading } from "@/components/shell/page-header";
import { useLive } from "@/components/live/live-provider";
import { formatCount, formatShortDate } from "@/lib/format";
import { demoImports } from "@/lib/tasks";
import { docsHref } from "@/lib/seo";
import { ProvenLine, StatusGlyph } from "./bits";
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
  if (error) return <><PageHeader title="Past cases" icon={<History aria-hidden strokeWidth={1.75} />} /><InlineState className="px-4 py-12" title="Workflows did not load." description="Check your connection and reload the page." /></>;
  if (!tasks) return <PageLoading title="Past cases" />;
  const imports = live ? [] : demoImports();
  return (
    <>
      <PageHeader title="Past cases" icon={<History aria-hidden strokeWidth={1.75} />} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[1040px] px-8 pb-5 pt-8 max-md:px-4">
          <h1 className="text-[22px] font-semibold leading-8 tracking-[-0.02em] text-ink">Start with last month&apos;s closed cases</h1>
          <p className="mt-1.5 max-w-[68ch] text-body text-ink-secondary">
            Warg scores your agent&apos;s answers against what really happened and returns a first verdict. It reads closed cases only, and nothing is sent anywhere.
          </p>
        </div>
        <div className="mx-auto grid max-w-[1040px] grid-cols-2 gap-3 px-8 pb-8 max-xl:grid-cols-1 max-md:px-4">
          <ImportFlow tasks={tasks} />
          <section aria-label="Import from code" className="flex flex-col gap-3 rounded-card border border-border bg-panel p-5">
            <div className="flex items-center gap-2">
              <Code2 className="size-4 text-ink-secondary" aria-hidden />
              <h2 className="text-body font-medium text-ink">From code</h2>
            </div>
            <p className="text-body text-ink-secondary">Send the same cases with the SDK or the API. Cases already imported are skipped by their id.</p>
            <pre className="overflow-x-auto rounded-control bg-sunken p-3 font-mono text-small leading-relaxed text-ink" aria-label="Import past cases with the SDK">{SNIPPET}</pre>
            <a href={`${docsHref}/first-verdict`} className="focus-ring mt-auto inline-flex items-center gap-1.5 self-start rounded-tiny text-small text-ink hover:underline">
              <BookOpen className="size-3.5" aria-hidden /> Your first verdict, in the docs
            </a>
          </section>
        </div>
        {!live && imports.length > 0 && (
          <section aria-label="Imports" className="mx-auto max-w-[1040px] px-8 pb-12 max-md:px-4">
            <h2 className="mb-2 flex h-7 items-center gap-2 text-body font-medium text-ink">Imports <span className="tabular font-normal text-ink-tertiary">{imports.length}</span></h2>
            <ul className="overflow-hidden rounded-card border border-border">
              {imports.map((i) => (
                <li key={i.taskId} className="relative grid h-10 grid-cols-[16px_minmax(0,180px)_minmax(0,1fr)_96px_80px] items-center gap-4 border-b border-border px-4 text-body last:border-b-0 hover:bg-hover max-lg:grid-cols-[16px_minmax(0,1fr)_80px]">
                  <StatusGlyph verdict={i.verdict} />
                  <Link href={`/tasks/${i.taskId}`} className="focus-ring truncate rounded-tiny font-medium text-ink after:absolute after:inset-0">{i.task}</Link>
                  <span className="truncate text-ink-tertiary max-lg:hidden">
                    {i.from} and {i.outcomes}{i.first && i.last ? `, ${formatShortDate(i.first)} to ${formatShortDate(i.last)}` : ""}
                  </span>
                  <span className="text-right max-lg:hidden"><ProvenLine verdict={i.verdict} /></span>
                  <span className="tabular text-right text-ink-secondary">{formatCount(i.cases)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-small text-ink-tertiary">The first verdict is on past cases alone. Each workflow&apos;s page adds the live cases scored since.</p>
          </section>
        )}
      </div>
    </>
  );
}
