import { Suspense } from "react";
import { PageLoading } from "@/components/shell/page-header";
import { ApprovalsView } from "@/components/approvals/approvals-view";

export const metadata = { title: "Approvals" };

export default function Page() {
  return (
    <Suspense fallback={<PageLoading title="Approvals" />}>
      <ApprovalsView />
    </Suspense>
  );
}
