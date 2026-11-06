import { MiniGrid } from "./minis";

export function AgentsSections() {
  return (
    <MiniGrid
      cards={[
        { id: "vendors", title: "Every vendor, one set of limits.", line: "Decagon, Sierra, Intercom and the agents you build report to one place.", doc: "agents/connect" },
        { id: "limit", title: "Limits that follow the model.", line: "A new model starts tighter, and earns its limit back.", doc: "agents/model-changes" },
      ]}
    />
  );
}
