import { Section, Shot } from "./kit";
import { MiniGrid } from "./minis";

export function AgentsSections() {
  return (
    <>
      <MiniGrid
        cards={[
          { id: "vendors", title: "Every vendor, one set of limits.", line: "Decagon, Sierra, Intercom and your own agents, in one place.", href: "/integrations", link: "See integrations" },
          { id: "limit", title: "Limits that follow the model.", line: "A new model starts tighter, and earns its limit back.", doc: "agents/model-changes" },
          { id: "limits", title: "A limit for each kind of action.", line: "Refunds, credits and goodwill, each with its own.", doc: "agents-and-limits" },
          { id: "test", title: "Test before it acts.", line: "Send a test action. It is answered like a real one, and nothing moves.", doc: "agents/connect" },
        ]}
      />
      <Section id="watch" title="Start with Watch only." sub="Warg records what it would decide. Nothing changes yet.">
        <Shot wide src="/agents/agt_phone" tour="watchOnly" person="jonah" tone="petrol" label="The phone agent's settings in Warg: Watch only switched on and saved." />
      </Section>
    </>
  );
}
