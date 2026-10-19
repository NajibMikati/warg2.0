import { Suspense } from "react";
import { CustomersList } from "@/components/customers/customers-list";

export const metadata = { title: "Customers" };

export default function Page() {
  return (
    <Suspense>
      <CustomersList />
    </Suspense>
  );
}
