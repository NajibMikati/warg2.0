import { Suspense } from "react";
import { DecisionsView } from "@/components/decisions/decisions-view";

export const metadata = { title: "Decisions" };

export default function Page() {
  return (
    <Suspense>
      <DecisionsView />
    </Suspense>
  );
}
