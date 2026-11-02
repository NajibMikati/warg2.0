import { Suspense } from "react";
import { PageLoading } from "@/components/shell/page-header";
import { PoliciesList } from "@/components/policies/policies-list";

export const metadata = { title: "Policies" };

export default function Page() {
  return (
    <Suspense fallback={<PageLoading title="Policies" />}>
      <PoliciesList />
    </Suspense>
  );
}
