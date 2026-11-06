import { Section, Shot } from "./kit";
import { MiniGrid } from "./minis";

export function MoneySections() {
  return (
    <>
      <MiniGrid
        cards={[
          { id: "flow", title: "Caught the same day.", line: "What the agent asked, what Warg approved, what was paid.", doc: "money-checks" },
          { id: "providers", title: "Works with how you pay.", line: "Connect the systems money moves through.", href: "/integrations", link: "See integrations" },
          { id: "twice", title: "Paid twice, caught once.", line: "One approval, two payments: the second is flagged the same day.", doc: "money/exceptions" },
          { id: "explain", title: "Closed with a reason.", line: "Every exception is explained, by name, on the record.", doc: "money/exceptions" },
        ]}
      />
      <Section id="health" title="Know the moment a connection breaks." sub="What failed, in plain words, and how to fix it.">
        <Shot wide src="/settings/health" tour="health" person="tom" tone="petrol" label="Warg's integration health: Stripe and Shopify reporting, and NetSuite's rejected webhook explained with the way to reconnect it." />
      </Section>
    </>
  );
}
