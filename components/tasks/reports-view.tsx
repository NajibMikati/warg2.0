"use client";

import { Download } from "lucide-react";
import Link from "next/link";
import { Button, InlineState } from "@/components/ui";
import { PageHeader, PageLoading } from "@/components/shell/page-header";
import { getWorkspace } from "@/lib/data";
import { formatCount } from "@/lib/format";
import { pct, stepLabel, verdictSentence } from "@/lib/tasks";
import { RateMeter, VerdictBadge } from "./verdict-bits";
import { METHOD, exportVerdictPdf } from "./verdict-pdf";
import { useTasks } from "./use-tasks";

/**
 * The verdict a risk team signs: every task, go or not yet, with the evidence and how it was measured. Built from 2.0's
 * month-end report. The PDF carries the same words and a place to sign.
 */
export function ReportsView() {
  const { data: tasks, error } = useTasks();
  if (error) return <><PageHeader title="Report" /><InlineState className="px-4 py-12" title="The report did not load." description="Check your connection and reload the page." /></>;
  if (!tasks) return <PageLoading title="Report" />;
  const go = tasks.filter((t) => t.verdict.verdict === "go");
  return (
    <>
      <PageHeader
        title="Report"
        count={`${go.length} of ${tasks.length} at go`}
        actions={<Button variant="primary" icon={<Download />} disabled={!tasks.length} onClick={() => void exportVerdictPdf(tasks, getWorkspace().name, "warg-verdicts.pdf")}>Export to sign</Button>}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {!tasks.length ? (
          <InlineState className="px-4 py-12" title="Nothing to report yet." description={<Link href="/past-cases" className="underline">Import past cases to get a first verdict</Link>} />
        ) : (
          <article className="mx-auto flex max-w-3xl flex-col gap-8 px-8 py-8 max-md:px-4">
            <header>
              <p className="text-small text-ink-secondary">{getWorkspace().name}</p>
              <h2 className="mt-1 text-greeting font-semibold text-ink text-balance">Which work AI can take over</h2>
              <p className="mt-3 text-body text-ink-secondary">
                {go.length ? `${go.map((t) => t.name).join(" and ")} ${go.length === 1 ? "is" : "are"} ready to hand over.` : "No task is ready to hand over yet."}{" "}
                {tasks.length - go.length ? `${tasks.length - go.length} ${tasks.length - go.length === 1 ? "is" : "are"} not yet, and below is what each would take.` : ""}
              </p>
            </header>
            {tasks.map((t) => (
              <section key={t.id} className="flex flex-col gap-3 border-t border-border pt-6">
                <div className="flex items-center gap-2">
                  <Link href={`/tasks/${t.id}`} className="focus-ring rounded-tiny text-heading font-semibold text-ink hover:underline">{t.name}</Link>
                  <VerdictBadge verdict={t.verdict} />
                </div>
                <p className="text-body text-ink">{verdictSentence(t)}</p>
                <RateMeter verdict={t.verdict} className="mt-1" />
                <dl className="mt-6 grid grid-cols-3 gap-x-6 gap-y-2 text-small max-md:grid-cols-1">
                  <div><dt className="text-ink-secondary">Cases graded</dt><dd className="tabular text-ink">{formatCount(t.verdict.graded)}</dd></div>
                  <div><dt className="text-ink-secondary">Team right, same outcomes</dt><dd className="tabular text-ink">{pct(t.verdict.teamRate)}</dd></div>
                  <div><dt className="text-ink-secondary">Where the AI fails most</dt><dd className="text-ink">{t.verdict.failures[0] ? `${stepLabel(t.verdict.failures[0].where)}, ${formatCount(t.verdict.failures[0].cases)} cases` : "Nowhere yet"}</dd></div>
                </dl>
              </section>
            ))}
            <section className="flex flex-col gap-2 border-t border-border pt-6">
              <h3 className="text-heading font-semibold text-ink">How this was measured</h3>
              {METHOD.map((p) => (
                <p key={p} className="text-body text-ink-secondary">{p}</p>
              ))}
            </section>
          </article>
        )}
      </div>
    </>
  );
}
