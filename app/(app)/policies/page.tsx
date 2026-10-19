import { Suspense } from "react";
import { PoliciesList } from "@/components/policies/policies-list";

export const metadata = { title: "Policies" };

export default function Page() {
  return (
    <Suspense>
      <PoliciesList />
    </Suspense>
  );
}
