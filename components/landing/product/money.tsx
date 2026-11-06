import { Section, Shot } from "./kit";

export function MoneySections() {
  return (
    <Section id="catch" title="See exactly what went wrong." sub="What was approved, what Stripe paid, and who is fixing it.">
      <Shot wide src="/audits" tour="assign" person="jonah" tone="ink" label="A refund the payment system paid at a different amount than Warg approved, opened in Warg's money checks and assigned to a person." />
    </Section>
  );
}
