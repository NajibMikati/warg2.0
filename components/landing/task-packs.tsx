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
  tsk_refunds: "High volume with a clear outcome in your payment system. The most common first workflow.",
  tsk_access: "Access requests scored against what your identity provider granted and whether it was later revoked.",
  tsk_invoices: "Invoices matched to purchase orders and scored against what was actually paid, with a rounding tolerance.",
  tsk_claims: "Multi-step claims, scored step by step so you can see exactly where an agent goes wrong.",
};

export function TaskPacksView() {
  const packs = listDemoTasks();
  return (
    <>
      <section className="landing-hero landing-container" aria-labelledby="page-title">
        <h1 id="page-title" className="journal-title">Templates</h1>
        <p className="journal-sub">Starting points for the workflows teams most often automate, with the fields to score, a recommended accuracy target, and where the data comes from.</p>
        <div className="landing-hero__ctas mt-8">
          <Link href="/past-cases" className="pill pill--filled pill--lg">Try with your data</Link>
          <Link href={`${docsHref}/first-verdict`} className="pill pill--soft pill--lg">The quickstart →</Link>
        </div>
      </section>
      <Section id="packs" title="Workflow templates" sub="Each one starts from last month's closed cases, so the first report needs no access to production systems.">
        <ul className="tpl-grid">
          {packs.map((t) => (
            <li key={t.id}>
              <div className="tpl-card">
                <span className="tpl-card__meta">{t.reads ? `${t.reads.cases} and ${t.reads.outcomes}` : "Template"}</span>
                <span className="tpl-card__title">{t.name}</span>
                <span className="tpl-card__body">{WHY[t.id]}</span>
                <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[14px]">
                  <dt className="text-ink-secondary">Scored on</dt>
                  <dd className="text-ink">{t.fields.map((f) => (f.kind === "amount" ? `${f.name}, as an amount` : f.name)).join(", ")}</dd>
                  <dt className="text-ink-secondary">Accuracy target</dt>
                  <dd className="text-ink">{pct(t.bar, 0)}</dd>
                  <dt className="text-ink-secondary">Demo result</dt>
                  <dd className="text-ink">{t.verdict.verdict === "go" ? "Ready" : "Not ready yet"}, {pct(t.verdict.lower)} proven accuracy on sample data</dd>
                </dl>
                <span className="mt-5 flex flex-wrap gap-4 text-[14px]">
                  <Link href={`/tasks/${t.id}`} className="text-accent hover:underline">View in demo</Link>
                  <a href={csvHref(t)} download={fileName(t)} className="text-accent hover:underline">Download template</a>
                </span>
              </div>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
