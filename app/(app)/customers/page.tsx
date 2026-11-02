import { Suspense } from "react";
import { PageLoading } from "@/components/shell/page-header";
import { CustomersList } from "@/components/customers/customers-list";

export const metadata = { title: "Customers" };

export default function Page() {
  return (
    <Suspense fallback={<PageLoading title="Customers" />}>
      <CustomersList />
    </Suspense>
  );
}
