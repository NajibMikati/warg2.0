import { Section, Shot } from "./kit";
import { MiniGrid } from "./minis";

export function AgentsSections() {
  return (
    <>
      <MiniGrid
        cards={[
          { id: "vendors", title: "Every vendor, one set of limits.", line: "Decagon, Sierra, Intercom and your own agents, in one place.", doc: "agents/connect" },
          { id: "limit", title: "Limits that follow the model.", line: "A new model starts tighter, and earns its limit back.", doc: "agents/model-changes" },
        ]}
      />
      <Section id="watch" title="Start with Watch only." sub="Warg records what it would decide. Nothing changes yet.">
        <Shot wide src="/agents/agt_phone" tour="watchOnly" person="jonah" tone="petrol" label="The phone agent's settings in Warg: Watch only switched on and saved." />
      </Section>
    </>
  );
}
