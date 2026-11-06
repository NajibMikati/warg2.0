import { Section, Shot } from "./kit";
import { MiniGrid } from "./minis";

export function CustomersSections() {
  return (
    <>
      <MiniGrid
        cards={[
          { id: "promises", title: "Every promise, tracked.", line: "From the message it was made in, until it is kept.", doc: "customers/promises" },
          { id: "export", title: "A privacy request in one export.", line: "Everything Warg recorded about a customer, in one file.", doc: "customers/privacy" },
          { id: "reads", title: "Every read of their data.", line: "Which agent read what, and why. A read with no reason is flagged.", doc: "customers/privacy" },
          { id: "money", title: "What each customer got.", line: "Refunds, credits and goodwill, across every agent.", doc: "customers" },
        ]}
      />
      <Section id="find" title="Find any customer in a moment." sub="With what agents last did for them, and the money they got.">
        <Shot wide src="/customers" tour="customersList" person="maya" tone="stone" label="Warg's customers list: a search for Whitfield narrows thousands of customers to Dana, with the agents involved and the money to her." />
      </Section>
    </>
  );
}
