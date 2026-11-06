import { Section, Shot } from "./kit";

/** The opening window plays one exception to its evidence; this one shows what every check rests on. */
export function MoneySections() {
  return (
    <Section id="health" title="Know the moment a connection breaks." sub="What failed, in plain words, and how to fix it.">
      <Shot wide src="/settings/health" tour="health" person="tom" tone="petrol" label="Warg's integration health: Stripe and Shopify reporting, and NetSuite's rejected webhook explained with the way to reconnect it." />
    </Section>
  );
}
