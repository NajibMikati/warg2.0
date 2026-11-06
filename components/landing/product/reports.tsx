import { Section, Shot } from "./kit";
import { MiniGrid } from "./minis";

export function ReportsSections() {
  return (
    <>
      <MiniGrid
        cards={[
          { id: "evidence", title: "Every line has its evidence.", line: "What was asked, approved, paid, and who explained it.", doc: "money/evidence-packs" },
          { id: "months", title: "Every month, on the record.", line: "Share any month with an auditor as a read-only link.", doc: "audits/auditor-links" },
          { id: "controls", title: "Mapped to your controls.", line: "Each check counts toward the control it satisfies.", doc: "audits/controls" },
          { id: "amend", title: "Signed means signed.", line: "A change after sign-off is an amendment, never an edit.", doc: "reports" },
        ]}
      />
      <Section id="signed" title="Signed and locked." sub="One person prepares, another signs.">
        <Shot wide src="/audits/reports/2026-09" tour="reportSigned" person="leah" tone="sage" label="September 2026's audit report in Warg: its totals, and the sign-off that locks it." />
      </Section>
    </>
  );
}
