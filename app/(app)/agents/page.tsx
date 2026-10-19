import { Suspense } from "react";
import { AgentsList } from "@/components/agents/agents-list";

export const metadata = { title: "Agents" };

export default function Page() {
  return (
    <Suspense>
      <AgentsList />
    </Suspense>
  );
}
