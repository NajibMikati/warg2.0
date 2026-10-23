import { listVendors } from "@/lib/data";
import { Section, Shot, VendorMark } from "./kit";
import { Call } from "./sdk-call";

/** Every vendor the connect wizard offers. */
function VendorWall() {
  return (
    <ul className="pp-vendors">
      {listVendors().map((v) => (
        <li key={v.id} className="pp-vendors__tile">
          <VendorMark id={v.id} name={v.name} />
        </li>
      ))}
    </ul>
  );
}

/** What happens when a vendor changes the model behind an agent. */
function ModelChange() {
  const steps = [
    { when: "The vendor changes the model", what: "behind one of your agents. Warg sees the new model on its next action." },
    { when: "Warg tightens its limits", what: "the same minute, so more of that agent's actions go to a person." },
    { when: "After enough clean decisions", what: "on the new model, its limits return to where they were." },
  ];
  return (
    <div className="pp-steps">
      {steps.map((s) => (
        <p key={s.when} className="pp-step">
          <b>{s.when}</b> {s.what}
        </p>
      ))}
    </div>
  );
}

export function AgentsSections() {
  return (
    <>
      <Section id="vendors" title="Every vendor, one record." sub="Warg sits between your agents and the systems they act on, whoever built them.">
        <VendorWall />
      </Section>
      <Section id="model" title="A new model starts on a short leash." sub="When a vendor changes an agent's model, Warg treats it as new until the record says otherwise.">
        <div className="pp-split">
          <Shot src="/agents/agt_support" tour="model" person="maya" poster="approvals" tone="clay" label="The support agent in Warg after its model changed: the banner, and the refund limit tightening and coming back on its autonomy chart." />
          <ModelChange />
        </div>
      </Section>
      <Section id="call" title="Your own agents, one call before the action." sub="For the agents you build: ask Warg first, and act on its answer.">
        <Call />
      </Section>
      <Section id="watch" title="Turn it on one agent at a time." sub="Watch only is a switch on each agent: Warg records what it would have decided while the agent works as it does today.">
        <Shot wide src="/agents/agt_phone?tab=settings" tour="watchOnly" person="jonah" poster="w-agent-phone" tone="petrol" label="The phone agent's settings in Warg: Watch only switched on and saved." />
      </Section>
    </>
  );
}
