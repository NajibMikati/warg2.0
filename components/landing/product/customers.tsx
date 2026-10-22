import { Section, Shot, Tile } from "./kit";

/** Dana Whitfield's history, live in the app: the store, the agents, the policy, the people and Warg, in one list. */
function History() {
  return (
    <div className="pp-split">
      <Shot src="/customers/cus_7HX2Q" tour="history" person="maya" poster="customers" tone="sage" label="Dana Whitfield's history in Warg: the agent's message with its promise, then the timeline narrowed to money and to promises." />
      <div className="pp-steps">
        <p className="pp-step">
          <b>Every event, from every source,</b> in the order it happened: the store, each agent, the policy and the people.
        </p>
        <p className="pp-step">
          <b>A promise an agent makes,</b> like a replacement by a date, is tracked from the message it was made in until it is kept.
        </p>
        <p className="pp-step">
          <b>Nothing to stitch together.</b> The store, the agents and the people who decided are already in one place.
        </p>
      </div>
    </div>
  );
}

export function CustomersSections() {
  return (
    <>
      <Section id="history" title="One history, whoever acted." sub="Every agent, system and person that touched a customer, in the order it happened.">
        <History />
      </Section>
      <Section id="promises" title="Promises are tracked until they are kept." sub="And everyone who reads a customer's personal data is on the record too.">
        <div className="pp-grid-2">
          <Tile title="Promises" line="Every commitment an agent makes to a customer is tracked from the message it was made in. A late one is flagged before the customer has to chase it." />
          <Tile title="Personal data" line="Every read and change of a customer's personal data is recorded with who made it. A read with no action behind it is flagged for review." />
        </div>
      </Section>
    </>
  );
}
