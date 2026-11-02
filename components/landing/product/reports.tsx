import { Pair, Section, Shot, Tile } from "./kit";

export function ReportsSections() {
  return (
    <Section id="months" title="Closed by two people.">
      <Pair>
        <Tile title="Signed and locked" line="One person prepares, another signs. Later changes are recorded as amendments.">
          <Shot src="/audits/reports/2026-09" tour="reportSigned" person="leah" poster="report-sep" tone="sage" label="September 2026's audit report in Warg: its totals, and the sign-off that locks it." />
        </Tile>
        <Tile title="Every month on the record" line="What moved, what was checked, and who signed.">
          <Shot src="/audits" tour="reportsTab" person="jonah" poster="money" tone="stone" label="Every month's report in Warg: October still open, and September opened from the list." />
        </Tile>
      </Pair>
    </Section>
  );
}
