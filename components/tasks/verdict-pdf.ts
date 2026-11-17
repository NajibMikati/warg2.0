import { toast } from "@/components/ui";
import { formatCount } from "@/lib/format";
import { savePdf, type PdfSection } from "@/lib/pdf";
import { CONFIDENCE } from "@/server/core/grade";
import { pct, stepLabel, verdictSentence, type TaskView } from "@/lib/tasks";

/** How the figures were reached, in words a model risk committee reads. Printed on every verdict. */
export const METHOD = [
  "Each case was handled twice: by the team as usual, and by the AI in the background. The AI's actions were captured and answered, and never sent to a customer or a live system.",
  "Both sides are graded against what actually happened once the case closed, not against each other. A refund later reversed, or a claim reopened, counts against whichever side got it wrong.",
  `The lowest supported rate comes from a ${Math.round(CONFIDENCE * 100)}% confidence sequence, which stays valid however often the verdict is read as cases arrive. Go means that rate is at or above the bar the company set, not just the average.`,
  "Reports describe cases and teams, never individual people.",
];

/** The verdict a risk team signs, for one task or several. */
export async function exportVerdictPdf(tasks: TaskView[], workspace: string, file: string) {
  const go = tasks.filter((t) => t.verdict.verdict === "go").length;
  const graded = tasks.reduce((n, t) => n + t.verdict.graded, 0);
  const sections: PdfSection[] = tasks.map((t) => {
    const v = t.verdict;
    return {
      heading: `${t.name}: ${v.verdict === "go" ? "Go" : "Not yet"}`,
      paragraphs: [verdictSentence(t)],
      rows: [
        { label: "Cases graded", value: `${formatCount(v.graded)}${v.open ? `, and ${formatCount(v.open)} open` : ""}` },
        { label: "AI right", value: `${formatCount(v.aiRight)} (${pct(v.rate)})`, tone: v.verdict === "go" ? "done" : "ink" },
        { label: "Lowest supported rate", value: pct(v.lower), tone: v.lower >= v.bar ? "done" : "open" },
        { label: "Bar", value: pct(v.bar, 0) },
        { label: "Team right, by the same outcomes", value: pct(v.teamRate) },
        { label: "Team mistakes the AI got right", value: formatCount(v.aiCaughtTeam) },
        ...(v.verdict === "go" ? [] : [{ label: "To clear the bar", value: v.needed === null ? "Improve the AI where it fails; more cases alone will not do it" : `About ${formatCount(v.needed)} more cases at this rate`, tone: "open" as const }]),
        ...v.failures.slice(0, 5).map((f) => ({ label: `Fails at: ${stepLabel(f.where)}`, value: `${formatCount(f.cases)} ${f.cases === 1 ? "case" : "cases"}`, tone: "muted" as const })),
      ],
    };
  });
  const saved = await savePdf(
    {
      kind: "Verdict",
      title: tasks.length === 1 ? `${tasks[0]!.name}: can AI take it over?` : "Which work AI can take over",
      meta: [workspace, `Generated ${new Date().toLocaleDateString("en-US", { dateStyle: "long" })}`],
      figures: [
        { value: `${go} of ${tasks.length}`, label: "tasks at go" },
        { value: formatCount(graded), label: "cases graded" },
      ],
      sections: [...sections, { heading: "How this was measured", paragraphs: METHOD }, { heading: "Sign-off", rows: [{ label: "Prepared by", value: "" }, { label: "Signed by (risk)", value: "" }, { label: "Date", value: "" }] }],
    },
    file,
  );
  if (saved) toast("Export ready.", { body: `${file} is in Downloads.` });
}
