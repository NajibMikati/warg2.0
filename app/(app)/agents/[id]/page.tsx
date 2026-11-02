import { Suspense } from "react";
import { PageLoading } from "@/components/shell/page-header";
import { AgentDetail } from "@/components/agents/agent-detail";
import { getAgent, listAgents } from "@/lib/data";

export function generateStaticParams() {
  return listAgents().map((a) => ({ id: a.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: getAgent(id)?.name ?? "Agent" };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<PageLoading title="Agents" />}>
      <AgentDetail id={id} />
    </Suspense>
  );
}
