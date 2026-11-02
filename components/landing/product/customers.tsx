import { Section, Shot, Tile } from "./kit";

export function CustomersSections() {
  return (
    <>
      <Section id="history" title="The whole story, in order." sub="Every agent, system and person that touched a customer.">
        <Shot wide src="/customers/cus_7HX2Q" tour="history" person="maya" poster="p-customers-bare" tone="sage" label="Dana Whitfield's history in Warg: the agent's message with its promise, then the timeline narrowed to money and to promises." />
      </Section>
      <Section id="promises" title="Promises and personal data.">
        <div className="pp-grid-2">
          <Tile title="Promises" line="Tracked from the message they were made in. A late one is flagged before the customer has to chase it." />
          <Tile title="Personal data" line="Every read and change is recorded. A read with no action behind it is flagged for review." />
        </div>
      </Section>
    </>
  );
}
