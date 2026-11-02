import { Suspense } from "react";
import { PageLoading } from "@/components/shell/page-header";
import { AuditsView } from "@/components/audits/audits-view";

export const metadata = { title: "Audits" };

export default function Page() {
  return (
    <Suspense fallback={<PageLoading title="Audits" />}>
      <AuditsView />
    </Suspense>
  );
}
