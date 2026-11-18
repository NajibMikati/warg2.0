import { Suspense } from "react";
import { PageLoading } from "@/components/shell/page-header";
import { CasesView } from "@/components/tasks/cases-view";

export const metadata = { title: "Cases" };

export default function Page() {
  return (
    <Suspense fallback={<PageLoading title="Cases" />}>
      <CasesView />
    </Suspense>
  );
}
