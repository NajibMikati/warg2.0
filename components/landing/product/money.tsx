import { Section, Shot } from "./kit";
import { MiniGrid } from "./minis";

export function MoneySections() {
  return (
    <>
      <MiniGrid
        cards={[
          { id: "flow", title: "Caught the same day.", line: "What the agent asked, what Warg approved, what was paid.", doc: "money-checks" },
          { id: "providers", title: "Works with how you pay.", line: "Connect the systems money moves through.", doc: "money/systems" },
        ]}
      />
      <Section id="health" title="Know the moment a connection breaks." sub="What failed, in plain words, and how to fix it.">
        <Shot wide src="/settings/health" tour="health" person="tom" tone="petrol" label="Warg's integration health: Stripe and Shopify reporting, and NetSuite's rejected webhook explained with the way to reconnect it." />
      </Section>
    </>
  );
}
