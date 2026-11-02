import { Suspense } from "react";
import { PageLoading } from "@/components/shell/page-header";
import { AgentsList } from "@/components/agents/agents-list";

export const metadata = { title: "Agents" };

export default function Page() {
  return (
    <Suspense fallback={<PageLoading title="Agents" />}>
      <AgentsList />
    </Suspense>
  );
}
