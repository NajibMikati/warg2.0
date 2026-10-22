import { installLine } from "@/content/landing";
import { listVendors } from "@/lib/data";
import { SDK_CALL, SDK_RESULT_LINES, terminalTitle } from "@/lib/mock/landing";
import { Panel } from "../motion/panel";
import { Section, Shot, VendorMark } from "./kit";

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

/** The in-house sales agent asking before it gives a discount, and Warg's answer: the app's real waiting item. */
function Call() {
  return (
    <div className="pp-split">
      <Panel tone="ink" className="pp-stage pp-stage--wide">
        <div className="pp-term pp-term--fill">
          <div className="pp-term__bar">
            <span className="flex gap-1.5" aria-hidden>
              <i className="browser__light" />
              <i className="browser__light" />
              <i className="browser__light" />
            </span>
            <span className="ml-2 font-mono text-[11px] text-ink-tertiary">{terminalTitle}</span>
          </div>
          <pre className="pp-term__body">
            <span className="text-ink-tertiary">$ {installLine}</span>
            {"\n\n"}
            <span className="text-ink">{SDK_CALL}</span>
            {"\n\n"}
            <span className="text-ink-secondary">{SDK_RESULT_LINES.join("\n")}</span>
          </pre>
        </div>
      </Panel>
      <div className="pp-steps">
        <p className="pp-step">
          <b>Before it acts,</b> the agent says what it wants to do: who it is, the action, the amount.
        </p>
        <p className="pp-step">
          <b>Warg answers with a decision:</b> go ahead, wait for a person, or stop. Over the agent&apos;s limit, it waits for the person who can approve it.
        </p>
        <p className="pp-step">
          <b>The same policies and the same record</b> as every vendor&apos;s agent. Your own agents are not a special case.
        </p>
      </div>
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
