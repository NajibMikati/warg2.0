import { Section, Shot } from "./kit";

export function ReportsSections() {
  return (
    <>
      <Section id="signed" title="Signed and locked." sub="One person prepares, another signs. Later changes are amendments.">
        <Shot wide src="/audits/reports/2026-09" tour="reportSigned" person="leah" tone="sage" label="September 2026's audit report in Warg: its totals, and the sign-off that locks it." />
      </Section>
      <Section id="months" title="Every month on the record." sub="What moved, what was checked, and who signed.">
        <Shot wide src="/audits" tour="reportsTab" person="jonah" tone="stone" label="Every month's report in Warg: October still open, and September opened from the list." />
      </Section>
    </>
  );
}
