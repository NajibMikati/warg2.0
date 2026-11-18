import { Suspense } from "react";
import { PageLoading } from "@/components/shell/page-header";
import { CaseDetail } from "@/components/tasks/case-detail";

export const metadata = { title: "Case" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // The case reads its view from the address, so it renders inside a boundary.
  return (
    <Suspense fallback={<PageLoading title="Case" />}>
      <CaseDetail id={id} />
    </Suspense>
  );
}
