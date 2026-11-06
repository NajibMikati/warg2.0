import { MiniGrid } from "./minis";

export function ReportsSections() {
  return (
    <MiniGrid
      cards={[
        { id: "close", title: "Closes when it is explained.", line: "Every exception explained, then two people sign the month.", doc: "reports" },
        { id: "months", title: "Every month, on the record.", line: "Share any month with an auditor as a read-only link.", doc: "audits/auditor-links" },
      ]}
    />
  );
}
