import { SharedReport } from "@/components/audits/shared-report";

export const metadata = { title: "Audit report", robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <SharedReport token={token} />;
}
