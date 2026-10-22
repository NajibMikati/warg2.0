import { getUser, listAuditPeriods } from "@/lib/data";
import { formatPeriod } from "@/lib/format";
import { Section, Shot } from "./kit";

/** September's signed report, live in the app, beside how a month is closed. */
function Document() {
  const p = listAuditPeriods().find((x) => x.signedOff)!;
  const s = p.signedOff!;
  return (
    <div className="pp-split">
      <Shot src="/audits/reports/2026-09" tour="reportSigned" person="leah" poster="report-sep" tone="sage" label="September 2026's audit report in Warg: its totals, and the sign-off that locks it." />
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


export function ReportsSections() {
  return (
    <>
      <Section id="document" title="The report writes itself." sub="It fills in as the month happens. At month end, what is left is the open items and two signatures.">
        <Document />
      </Section>
      <Section id="months" title="Every month, on the record." sub="What your agents moved and what Warg checked, month by month, and who signed each one.">
        <Shot wide src="/audits" tour="reportsTab" person="jonah" poster="w-audits" tone="stone" label="Every month's report in Warg: October still open, and September opened from the list." />
      </Section>
    </>
  );
}
