import { ReportPage } from "@/components/audits/report-page";
import { listAuditPeriods } from "@/lib/data";

export function generateStaticParams() {
  return listAuditPeriods().map((p) => ({ period: p.period }));
}

export const metadata = { title: "Audit report" };

export default async function Page({ params }: { params: Promise<{ period: string }> }) {
  const { period } = await params;
  return <ReportPage period={period} />;
}
