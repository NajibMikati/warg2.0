import { Suspense } from "react";
import { AuditsView } from "@/components/audits/audits-view";

export const metadata = { title: "Audits" };

export default function Page() {
  return (
    <Suspense>
      <AuditsView />
    </Suspense>
  );
}
