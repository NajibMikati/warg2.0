import { toast } from "@/components/ui";
import { formatCount } from "@/lib/format";
import { savePdf, type PdfSection } from "@/lib/pdf";
import { CONFIDENCE } from "@/server/core/grade";
import { pct, stepLabel, verdictSentence, type TaskView } from "@/lib/tasks";

/** How the figures were reached, in words a model risk committee reads. Printed on every verdict. */
export const METHOD = [
  "Each case was handled by the team as usual and by the agent in shadow mode. The agent's actions were captured and simulated, and never reached a customer or a live system.",
  "Team and agent decisions are both scored against the final outcome in the system of record. A refund later reversed, or a claim reopened, counts against whichever side made the error.",
  `Proven accuracy is the lower bound of a ${Math.round(CONFIDENCE * 100)}% confidence sequence, which stays valid as results are reviewed continuously. A workflow is ready when proven accuracy meets the target the company set.`,
  "Reports describe cases and teams, never individual people.",
];

/** The verdict a risk team signs, for one task or several. */
export async function exportVerdictPdf(tasks: TaskView[], workspace: string, file: string) {
  const go = tasks.filter((t) => t.verdict.verdict === "go").length;
  const graded = tasks.reduce((n, t) => n + t.verdict.graded, 0);
  const sections: PdfSection[] = tasks.map((t) => {
    const v = t.verdict;
    return {
      heading: `${t.name}: ${v.verdict === "go" ? "Ready" : "Not ready"}`,
      paragraphs: [verdictSentence(t)],
      rows: [
        { label: "Cases scored", value: `${formatCount(v.graded)}${v.open ? `, and ${formatCount(v.open)} open` : ""}` },
        { label: "Agent accuracy", value: `${formatCount(v.aiRight)} (${pct(v.rate)})`, tone: v.verdict === "go" ? "done" : "ink" },
        { label: "Proven accuracy", value: pct(v.lower), tone: v.lower >= v.bar ? "done" : "open" },
        { label: "Target", value: pct(v.bar, 0) },
        { label: "Team accuracy", value: pct(v.teamRate) },
        { label: "Team errors found", value: formatCount(v.aiCaughtTeam) },
        ...(v.verdict === "go" ? [] : [{ label: "To reach target", value: v.needed === null ? "Fix the failing steps; more cases alone will not reach the target" : `About ${formatCount(v.needed)} more cases at this rate`, tone: "open" as const }]),
        ...v.failures.slice(0, 5).map((f) => ({ label: `Failure: ${stepLabel(f.where)}`, value: `${formatCount(f.cases)} ${f.cases === 1 ? "case" : "cases"}`, tone: "muted" as const })),
      ],
    };
  });
  const saved = await savePdf(
    {
      kind: "Readiness report",
      title: tasks.length === 1 ? `${tasks[0]!.name}: readiness` : "Workflow readiness",
      meta: [workspace, `Generated ${new Date().toLocaleDateString("en-US", { dateStyle: "long" })}`],
      figures: [
        { value: `${go} of ${tasks.length}`, label: "workflows ready" },
        { value: formatCount(graded), label: "cases scored" },
      ],
      sections: [...sections, { heading: "How this was measured", paragraphs: METHOD }, { heading: "Sign-off", rows: [{ label: "Prepared by", value: "" }, { label: "Signed by (risk)", value: "" }, { label: "Date", value: "" }] }],
    },
    file,
  );
  if (saved) toast("Export ready.", { body: `${file} is in Downloads.` });
}
