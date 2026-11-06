import { Section, Shot } from "./kit";

/** The opening window plays one customer's history; this one finds any customer among thousands. */
export function CustomersSections() {
  return (
    <Section id="find" title="Find any customer in a moment." sub="With what agents last did for them, and the money they got.">
      <Shot wide src="/customers" tour="customersList" person="maya" tone="stone" label="Warg's customers list: a search for Whitfield narrows thousands of customers to Dana, with the agents involved and the money to her." />
    </Section>
  );
}
