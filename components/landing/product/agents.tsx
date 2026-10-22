import { installLine } from "@/content/landing";
import { getModelChange, listAgents, listVendors } from "@/lib/data";
import { formatLongDate, formatMoney, plural } from "@/lib/format";
import { SDK_CALL, SDK_RESULT_LINES, terminalTitle } from "@/lib/mock/landing";
import { Panel } from "../motion/panel";
import { Section, Shot, VendorMark } from "./kit";

/** Every vendor the connect wizard offers, with how many of the workspace's agents run on it today. */
function VendorWall() {
  const agents = listAgents();
  return (
    <ul className="pp-vendors">
      {listVendors().map((v) => {
        const n = agents.filter((a) => a.vendorId === v.id).length;
        return (
          <li key={v.id} className="pp-vendors__tile">
            <VendorMark id={v.id} name={v.name} />
            <span className="pp-vendors__state" data-on={n > 0 || undefined}>
              {n > 0 ? `${plural(n, "agent")} connected` : "Ready to connect"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** The support agent's model change: what moved, what Warg tightened, and when it let go again. */
function ModelChange() {
  const m = getModelChange("agt_support")!;
  const steps = [
    { when: formatLongDate(m.at), what: `Decagon moved the support agent from model ${m.from} to ${m.to}.` },
    { when: "The same minute", what: `Warg tightened its refund limit from ${formatMoney(m.normal)} to ${formatMoney(m.tightened)}, so more refunds went to a person.` },
    { when: formatLongDate(m.recoveredAt!), what: `After ${m.cleanNeeded} clean decisions on the new model, the limit went back to ${formatMoney(m.normal)}.` },
  ];
  return (
    <div className="pp-steps">
      {steps.map((s) => (
        <p key={s.what} className="pp-step">
          <b>{s.when}.</b> {s.what}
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
          <b>Warg answers with a decision:</b> go ahead, wait for a person, or stop. This discount is over the sales agent&apos;s limit, so it waits for Daniel Okafor.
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
        <Shot wide src="/agents/agt_phone" tour="watchOnly" person="jonah" poster="w-agent-phone" tone="petrol" label="The phone agent's settings in Warg: Watch only switched on and saved." />
      </Section>
    </>
  );
}
