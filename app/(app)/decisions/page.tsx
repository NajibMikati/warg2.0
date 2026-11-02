import { Suspense } from "react";
import { PageLoading } from "@/components/shell/page-header";
import { DecisionsView } from "@/components/decisions/decisions-view";

export const metadata = { title: "Decisions" };

export default function Page() {
  return (
    <Suspense fallback={<PageLoading title="Decisions" />}>
      <DecisionsView />
    </Suspense>
  );
}
