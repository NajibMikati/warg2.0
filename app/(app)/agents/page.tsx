import { AgentsView } from "@/components/tasks/agents-view";

export const metadata = { title: "Agents" };

/** Warg 3.0's agents: the AI under test, and its tasks. 2.0's list (components/agents/agents-list) is set aside. */
export default function Page() {
  return <AgentsView />;
}
