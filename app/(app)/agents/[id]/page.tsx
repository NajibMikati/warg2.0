import { AgentView } from "@/components/tasks/agents-view";
import { getAgent, listAgents } from "@/lib/workspace";

export function generateStaticParams() {
  return listAgents().map((a) => ({ id: a.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: getAgent(id)?.name ?? "Agent" };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Warg 2.0's agent page (components/agents/agent-detail: limits, autonomy, pause) is set aside until control returns.
  return <AgentView id={id} />;
}
