import { getModelChange, listAgents, listVendors } from "@/lib/data";
import { formatLongDate, formatMoney, plural } from "@/lib/format";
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
    <ol className="pp-story">
      {steps.map((s, i) => (
        <li key={s.what} className="pp-story__step">
          <span className="pp-story__n tabular">{i + 1}</span>
          <span className="block text-[14px] text-ink-tertiary">{s.when}</span>
          <span className="mt-1 block text-[17px] leading-6 text-ink">{s.what}</span>
        </li>
      ))}
    </ol>
  );
}

export function AgentsSections() {
  return (
    <>
      <Section id="vendors" title="Every vendor, one record." sub="Warg sits between your agents and the systems they act on, whoever built them.">
        <VendorWall />
      </Section>
      <Section id="roster" title="Side by side." sub="Each agent with its vendor, owner and model, and how much of its work runs without a person.">
        <Shot src="/agents" tour="agentsList" poster="agents" tone="mist" label="Warg's agents list: each agent's vendor, owner, model and autonomy, with a limit suggestion, narrowed to the agents being watched." />
      </Section>
      <Section id="model" title="A new model starts on a short leash." sub="When a vendor changes an agent's model, Warg treats it as new until the record says otherwise.">
        <Shot src="/agents/agt_support" tour="model" poster="approvals" tone="clay" label="The support agent in Warg after its model changed: the banner, and the refund limit tightening and coming back on its autonomy chart." />
        <div className="mt-10">
          <ModelChange />
        </div>
      </Section>
    </>
  );
}
