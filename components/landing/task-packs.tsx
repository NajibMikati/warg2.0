import Link from "next/link";
import { docsHref } from "@/lib/seo";
import { listDemoTasks, pct, type TaskView } from "@/lib/tasks";
import { Section } from "./product/kit";

/**
 * Task packs: where to start for each kind of recurring work, in place of Warg 2.0's policy templates. A pack is what a
 * task is graded on, a sensible bar, where its cases and outcomes come from, and a starter file with the columns the
 * no-code import reads. The verdict shown is the demo company's, computed by Warg's engine, and labelled as such.
 */

/** The starter file for a pack: the columns Past cases reads, for this task's fields. */
export function starterCsv(t: Pick<TaskView, "fields">) {
  const names = t.fields.map((f) => f.name);
  const cols = ["id", "opened_at", ...names.map((n) => `team_${n}`), "ai_step", ...names.map((n) => `ai_${n}`), ...names.map((n) => `outcome_${n}`), "changed"];
  return `${cols.join(",")}\n`;
}

const csvHref = (t: TaskView) => `data:text/csv;charset=utf-8,${encodeURIComponent(starterCsv(t))}`;
const fileName = (t: TaskView) => `warg-${t.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;

const WHY: Record<string, string> = {
  tsk_refunds: "High volume, a clear right answer in the payment system, and money on every mistake. The usual first task.",
  tsk_access: "No money at all, so it proves the engine is general. Outcomes come from the identity provider: what was granted, and whether it was revoked.",
  tsk_invoices: "Each invoice ends in one payment, read from the ledger, with a tolerance for rounding.",
  tsk_claims: "Several steps per case, so the step where the AI first goes wrong matters as much as the final answer.",
};

export function TaskPacksView() {
  const packs = listDemoTasks();
  return (
    <>
      <section className="landing-hero landing-container" aria-labelledby="page-title">
        <h1 id="page-title" className="journal-title">Task packs</h1>
        <p className="journal-sub">Where to start for the work AI is most often asked to take over. Each pack says what a case is graded on, a bar to begin with, and where its cases and outcomes come from.</p>
        <div className="landing-hero__ctas mt-8">
          <Link href="/past-cases" className="pill pill--filled pill--lg">Try one on your file</Link>
          <Link href={`${docsHref}/first-verdict`} className="pill pill--soft pill--lg">The quickstart →</Link>
        </div>
      </section>
      <Section id="packs" title="Four packs." sub="Start with last month's closed cases. Their outcomes are already known, so a first verdict needs no live system.">
        <ul className="tpl-grid">
          {packs.map((t) => (
            <li key={t.id}>
              <div className="tpl-card">
                <span className="tpl-card__meta">{t.reads ? `Cases from ${t.reads.cases}, outcomes from ${t.reads.outcomes}` : "Task pack"}</span>
                <span className="tpl-card__title">{t.name}</span>
                <span className="tpl-card__body">{WHY[t.id]}</span>
                <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[14px]">
                  <dt className="text-ink-secondary">Graded on</dt>
                  <dd className="text-ink">{t.fields.map((f) => (f.kind === "amount" ? `${f.name}, as an amount` : f.name)).join(", ")}</dd>
                  <dt className="text-ink-secondary">Bar to start</dt>
                  <dd className="text-ink">{pct(t.bar, 0)}</dd>
                  <dt className="text-ink-secondary">On the demo</dt>
                  <dd className="text-ink">{t.verdict.verdict === "go" ? "Go" : "Not yet"}, at least {pct(t.verdict.lower)} on the demo company&apos;s cases</dd>
                </dl>
                <span className="mt-5 flex flex-wrap gap-4 text-[14px]">
                  <Link href={`/tasks/${t.id}`} className="text-accent hover:underline">See it in Warg</Link>
                  <a href={csvHref(t)} download={fileName(t)} className="text-accent hover:underline">Starter file</a>
                </span>
              </div>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
