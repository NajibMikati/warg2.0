import { getUser, listAuditPeriods } from "@/lib/data";
import { formatPeriod } from "@/lib/format";
import { Section, Shot } from "./kit";

/** September's signed report, live in the app, beside how a month is closed. */
function Document() {
  const p = listAuditPeriods().find((x) => x.signedOff)!;
  const s = p.signedOff!;
  return (
    <div className="pp-split">
      <Shot src="/audits/reports/2026-09" tour="reportSigned" poster="report-sep" tone="sage" label="September 2026's audit report in Warg: its totals, and the sign-off that locks it." />
      <div className="pp-steps">
        <p className="pp-step">
          <b>Written as the month happens.</b> Every money check, customer check and decision lands in the report the day it is made.
        </p>
        <p className="pp-step">
          <b>Two people close it.</b> {getUser(s.preparedBy!)?.name} prepared {formatPeriod(p.period)}; {getUser(s.by)?.name} signed it. The person who prepares cannot sign.
        </p>
        <p className="pp-step">
          <b>Signing locks it.</b> The hash changes if anything in it does, and later changes are recorded as amendments.
        </p>
      </div>
    </div>
  );
}

const AUDITOR = [
  { when: "Share", what: "Send one month to an auditor as a read-only link. Nothing else in Warg is visible to them." },
  { when: "Expire", what: "The link stops working on the date you choose." },
  { when: "Log", what: "Every time the auditor opens it is recorded on the report." },
];

export function ReportsSections() {
  return (
    <>
      <Section id="document" title="The report writes itself." sub="Open it on the first of the month and it is already done, waiting for two signatures.">
        <Document />
      </Section>
      <Section id="months" title="Every month, on the record." sub="What your agents moved and what Warg checked, month by month, and who signed each one.">
        <Shot src="/audits" tour="reportsTab" poster="audits-reports" tone="stone" label="Every month's report in Warg: October still open, and September opened from the list." />
      </Section>
      <Section id="auditor" title="Hand it to your auditor." sub="A link, not a folder of exports.">
        <ol className="pp-story">
          {AUDITOR.map((s, i) => (
            <li key={s.when} className="pp-story__step">
              <span className="pp-story__n tabular">{i + 1}</span>
              <span className="block text-[14px] text-ink-tertiary">{s.when}</span>
              <span className="mt-1 block text-[17px] leading-6 text-ink">{s.what}</span>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}
