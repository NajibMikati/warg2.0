"use client";

import { Download, FileText } from "lucide-react";
import Link from "next/link";
import { Button, InlineState } from "@/components/ui";
import { PageHeader, PageLoading } from "@/components/shell/page-header";
import { getWorkspace } from "@/lib/workspace";
import { formatCount } from "@/lib/format";
import { pct, stepLabel, verdictSentence } from "@/lib/tasks";
import { METHOD, exportVerdictPdf } from "./verdict-pdf";
import { levelWords } from "./ladder";
import { StatusGlyph, statusWord } from "./bits";
import { useTasks } from "./use-tasks";

/**
 * The verdict a risk team signs, read as a document: a summary table of every workflow, then each one's finding in a
 * sentence and its evidence, then how it was measured. The PDF carries the same words and a place to sign.
 */
export function ReportsView() {
  const { data: tasks, error } = useTasks();
  const icon = <FileText aria-hidden strokeWidth={1.75} />;
  if (error) return <><PageHeader title="Report" icon={icon} /><InlineState className="px-4 py-12" title="The report did not load." description="Check your connection and reload the page." /></>;
  if (!tasks) return <PageLoading title="Report" />;
  const go = tasks.filter((t) => t.verdict.verdict === "go");
  return (
    <>
      <PageHeader
        title="Report"
        icon={icon}
        actions={<Button variant="primary" icon={<Download />} disabled={!tasks.length} onClick={() => void exportVerdictPdf(tasks, getWorkspace().name, "warg-readiness-report.pdf")}>Export PDF</Button>}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {!tasks.length ? (
          <InlineState className="px-4 py-12" title="Nothing to report yet." description={<Link href="/past-cases" className="underline">Import past cases to get a first verdict</Link>} />
        ) : (
          <article className="mx-auto flex max-w-[880px] flex-col gap-10 px-8 pb-16 pt-8 max-md:px-4">
            <header>
              <p className="text-small text-ink-tertiary">{getWorkspace().name}</p>
              <h1 className="mt-0.5 text-[22px] font-semibold leading-8 tracking-[-0.02em] text-ink">Workflow readiness</h1>
              <p className="mt-1.5 max-w-[68ch] text-body text-ink-secondary">
                {go.length ? `${go.map((t) => t.name).join(" and ")} ${go.length === 1 ? "is" : "are"} ready to automate.` : "No workflow is ready to automate yet."}{" "}
                {tasks.length - go.length ? `${tasks.length - go.length} ${tasks.length - go.length === 1 ? "is" : "are"} not ready yet.` : ""}
              </p>
            </header>
            <table className="w-full border-separate border-spacing-0 overflow-hidden rounded-card border border-border text-body">
              <thead>
                <tr className="text-left text-small text-ink-tertiary">
                  <th className="h-8 border-b border-border px-4 font-normal">Workflow</th>
                  <th className="h-8 border-b border-border px-4 font-normal">Status</th>
                  <th className="h-8 border-b border-border px-4 text-right font-normal">Proven / target</th>
                  <th className="h-8 border-b border-border px-4 text-right font-normal max-md:hidden">Cases</th>
                  <th className="h-8 border-b border-border px-4 font-normal max-md:hidden">Autonomy</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((t, i) => (
                  <tr key={t.id} className="hover:bg-hover">
                    <td className={`h-10 px-4 ${i < tasks.length - 1 ? "border-b border-border" : ""}`}><a href={`#${t.id}`} className="focus-ring rounded-tiny font-medium text-ink">{t.name}</a></td>
                    <td className={`h-10 px-4 ${i < tasks.length - 1 ? "border-b border-border" : ""}`}><span className="flex items-center gap-2 text-ink-secondary"><StatusGlyph verdict={t.verdict} />{statusWord(t.verdict)}</span></td>
                    <td className={`tabular h-10 px-4 text-right ${i < tasks.length - 1 ? "border-b border-border" : ""}`}>{pct(t.verdict.lower)}<span className="text-ink-tertiary"> / {pct(t.verdict.bar, 0)}</span></td>
                    <td className={`tabular h-10 px-4 text-right text-ink-secondary max-md:hidden ${i < tasks.length - 1 ? "border-b border-border" : ""}`}>{formatCount(t.verdict.graded)}</td>
                    <td className={`h-10 px-4 text-ink-secondary max-md:hidden ${i < tasks.length - 1 ? "border-b border-border" : ""}`}>{levelWords(t.autonomy, t.fields)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {tasks.map((t) => (
              <section key={t.id} id={t.id} className="scroll-mt-4">
                <h2 className="flex h-7 items-center gap-2 text-body font-medium text-ink">
                  <StatusGlyph verdict={t.verdict} />
                  <Link href={`/tasks/${t.id}`} className="focus-ring rounded-tiny hover:underline">{t.name}</Link>
                </h2>
                <p className="mt-1 max-w-[68ch] text-body text-ink-secondary">{verdictSentence(t)}</p>
                <dl className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-card border border-border bg-border max-md:grid-cols-1">
                  <div className="bg-panel px-4 py-2.5"><dt className="text-small text-ink-tertiary">Team accuracy</dt><dd className="tabular text-body text-ink">{pct(t.verdict.teamRate)}</dd></div>
                  <div className="bg-panel px-4 py-2.5"><dt className="text-small text-ink-tertiary">Team errors found</dt><dd className="tabular text-body text-ink">{formatCount(t.verdict.aiCaughtTeam)}</dd></div>
                  <div className="bg-panel px-4 py-2.5"><dt className="text-small text-ink-tertiary">Most common failure</dt><dd className="text-body text-ink">{t.verdict.failures[0] ? `${stepLabel(t.verdict.failures[0].where)}, ${formatCount(t.verdict.failures[0].cases)} cases` : "None yet"}</dd></div>
                </dl>
              </section>
            ))}
            <section className="border-t border-border pt-6">
              <h2 className="flex h-7 items-center text-body font-medium text-ink">How this was measured</h2>
              <div className="mt-1 flex max-w-[68ch] flex-col gap-2">
                {METHOD.map((p) => <p key={p} className="text-body text-ink-secondary">{p}</p>)}
              </div>
            </section>
          </article>
        )}
      </div>
    </>
  );
}
