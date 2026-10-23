"use client";

import { Download } from "lucide-react";
import { Button, toast } from "@/components/ui";
import { MINUTES_PER_REVIEW, valueReport } from "@/lib/data";
import { NOW } from "@/lib/clock";
import { formatCount, formatLongDate, formatMoneyShort, formatPercent, formatPeriod } from "@/lib/format";
import { buildPdf, downloadBlob } from "@/lib/pdf";
import { useIdentity } from "@/lib/store";

/** Settings, General: the one-page value report a buyer forwards to their CFO (ADDENDUM-02 C6). */
export function ValueReport() {
  const ident = useIdentity();
  const v = valueReport();
  const lines = (s: typeof v.last) => [
    ["Actions handled", formatCount(s.actions)],
    ["Decided automatically", formatPercent(s.automaticShare)],
    ["Approver hours saved", formatCount(s.hoursSaved)],
    ["Money matched to systems of record", formatMoneyShort(s.moneyMatched)],
    ["Exceptions caught", formatCount(s.exceptionsCaught)],
    ["Promises kept", formatPercent(s.promisesKept)],
  ];
  const since = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(v.joined));
  return (
    <section aria-label="Value report" className="mt-12 border-t border-border pt-8">
      <div className="mb-4 flex items-start gap-4">
        <div className="flex-1">
          <h2 className="text-heading font-semibold text-ink">Value report</h2>
          <p className="mt-1 text-small text-ink-secondary">One page to forward to your CFO. Counted from the record; time saved assumes about {MINUTES_PER_REVIEW} minutes per review.</p>
        </div>
        <Button
          icon={<Download />}
          onClick={async () => {
            const rows = (x: typeof v.last) => lines(x).map(([label, value]) => ({ label: label ?? "", value: value ?? "" }));
            downloadBlob(
              await buildPdf({
                kind: "Value report",
                title: `Value report, ${ident.company}`,
                meta: [ident.company, `Generated ${formatLongDate(NOW.toISOString())}. Counted from the record; time saved assumes about ${MINUTES_PER_REVIEW} minutes per review.`],
                figures: [
                  { value: formatCount(v.last.actions), label: `actions in ${formatPeriod(v.lastPeriod)}` },
                  { value: formatPercent(v.last.automaticShare), label: "decided automatically" },
                  { value: formatCount(v.last.hoursSaved), label: "approver hours saved" },
                  { value: formatMoneyShort(v.last.moneyMatched), label: "money matched" },
                ],
                sections: [
                  { heading: formatPeriod(v.lastPeriod), rows: rows(v.last) },
                  { heading: `Since joining, ${since}`, rows: rows(v.since) },
                ],
              }),
              "warg-value-report.pdf",
            );
            toast("Export ready.", { body: "warg-value-report.pdf is in Downloads." });
          }}
        >
          Download PDF
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
        {[
          [formatPeriod(v.lastPeriod), v.last],
          [`Since joining, ${since}`, v.since],
        ].map(([title, s]) => (
          <div key={title as string} className="rounded-card border border-border">
            <p className="border-b border-border px-4 py-2.5 text-small font-medium text-ink">{title as string}</p>
            <dl className="divide-y divide-border">
              {lines(s as typeof v.last).map(([k, x]) => (
                <div key={k} className="flex items-center justify-between px-4 py-2.5 text-small">
                  <dt className="text-ink-secondary">{k}</dt>
                  <dd className="tabular text-ink">{x}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </section>
  );
}
