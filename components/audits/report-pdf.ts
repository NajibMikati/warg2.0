import { NOW } from "@/lib/clock";
import { getDecision, getUser, getWorkspace, listDecisions, listPolicies, listUsers } from "@/lib/data";
import { periodRecords } from "@/lib/audit-status";
import { formatCount, formatLongDate, formatMoney, formatMoneyShort, formatPeriod, formatTime } from "@/lib/format";
import { periodOf } from "@/lib/metrics";
import type { PdfDoc } from "@/lib/pdf";
import { checkLabels, ruleLabels } from "./tables";

type Resolutions = Parameters<typeof periodRecords>[1];
type SignOff = { by: string; at: string; hash: string; preparedBy?: string; preparedAt?: string };

/** A month's audit report as a PDF: the same sections, in the same order, as the report page. */
export function auditReportDoc(period: string, resolutions: Resolutions, signed?: SignOff | null, workspace = getWorkspace().name): PdfDoc {
  const { recs, checks, sum } = periodRecords(period, resolutions);
  const label = formatPeriod(period);
  const decisions = listDecisions().filter((d) => d.decidedAt && periodOf(d.decidedAt) === period && d.decidedBy?.kind === "user");
  const byPerson = listUsers()
    .map((u) => {
      const mine = decisions.filter((d) => d.decidedBy?.kind === "user" && d.decidedBy.userId === u.id);
      return { u, money: mine.reduce((s, d) => s + (d.status !== "rejected" ? d.action.amount ?? 0 : 0), 0), customer: mine.filter((d) => d.customerId).length, count: mine.length };
    })
    .filter((x) => x.count > 0);
  const explained = (id: string, note?: string) => resolutions[id]?.note ?? note;

  return {
    kind: "Audit report",
    title: `Audit report, ${label}`,
    meta: [workspace, `Generated ${formatLongDate(NOW.toISOString())} at ${formatTime(NOW.toISOString())}. Every check ran automatically; people reviewed only the exceptions.`],
    figures: [
      { value: formatMoneyShort(sum.money.moved), label: "moved by agents" },
      { value: formatCount(sum.money.actions), label: "money actions" },
      { value: formatCount(sum.customers.checked), label: "customer actions checked" },
      { value: formatCount(sum.openItems), label: sum.openItems === 1 ? "item open" : "items open" },
    ],
    sections: [
      {
        heading: "Money exceptions and resolutions",
        empty: "No money exceptions this month.",
        rows: recs
          .filter((r) => r.status === "exception" || r.status === "explained")
          .map((r) => {
            const note = explained(r.id, r.explanation?.note);
            return { label: checkLabels[r.check], value: note ? `Explained: ${note}` : `Open. ${getDecision(r.decisionId)?.action.summary ?? ""}`, tone: note ? "muted" : "open" };
          }),
      },
      {
        heading: "Customer flags and resolutions",
        empty: "No customer flags this month.",
        rows: checks
          .filter((c) => c.result === "flagged" || c.result === "explained")
          .map((c) => {
            const note = explained(c.id, c.explanation?.note);
            return { label: ruleLabels[c.rule], value: note ? `Explained: ${note}` : `Open. ${c.summary}`, tone: note ? "muted" : "open" };
          }),
      },
      {
        heading: "Commitments kept and broken",
        rows: [
          { label: "Kept on time", value: formatCount(sum.commitments.kept), tone: "done" },
          { label: "Open", value: formatCount(sum.commitments.open - sum.commitments.overdue) },
          { label: "Overdue", value: formatCount(sum.commitments.overdue), tone: sum.commitments.overdue ? "open" : "ink" },
          { label: "Broken", value: formatCount(sum.commitments.broken), tone: sum.commitments.broken ? "open" : "ink" },
        ],
      },
      {
        heading: "Approvals by person",
        empty: "No decisions by people in this period.",
        rows: byPerson.map((x) => ({ label: x.u.name, value: `${formatMoney(x.money)} approved, ${formatCount(x.customer)} customer actions, ${formatCount(x.count)} decisions` })),
      },
      { heading: "Policy versions in force", rows: listPolicies().map((pp) => ({ label: pp.name, value: `Version ${pp.publishedVersion}` })) },
      {
        heading: "Data access",
        rows: [
          { label: "Reads", value: formatCount(sum.data.reads) },
          { label: "Changes", value: formatCount(sum.data.changes) },
          { label: "Without a linked action", value: formatCount(sum.data.unlinked), tone: sum.data.unlinked ? "open" : "ink" },
        ],
      },
      {
        heading: "Sign-off",
        rows: signed
          ? [
              ...(signed.preparedBy ? [{ label: "Prepared by", value: `${getUser(signed.preparedBy)?.name ?? ""}${signed.preparedAt ? `, ${formatLongDate(signed.preparedAt)} at ${formatTime(signed.preparedAt)}` : ""}` }] : []),
              { label: "Signed off by", value: `${getUser(signed.by)?.name ?? ""}, ${formatLongDate(signed.at)} at ${formatTime(signed.at)}`, tone: "done" as const },
              { label: "Report hash", value: signed.hash, tone: "muted" as const },
            ]
          : [{ label: "Status", value: "Not signed off yet. Two people close a month: one prepares it, another signs it.", tone: "muted" as const }],
      },
    ],
  };
}
