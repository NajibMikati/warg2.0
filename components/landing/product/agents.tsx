import { listVendors } from "@/lib/data";
import { Pair, Section, Shot, Tile, VendorMark } from "./kit";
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

export function AgentsSections() {
  return (
    <>
      <Section id="vendors" title="Works with the agents you run." sub="From any vendor, or built by you.">
        <VendorWall />
      </Section>
      <Section id="watch" title="Turn it on one agent at a time." sub="Warg records what it would have decided, and the agent works as it does today.">
        <Shot wide src="/agents/agt_phone?tab=settings" tour="watchOnly" person="jonah" poster="w-agent-phone" tone="petrol" label="The phone agent's settings in Warg: Watch only switched on and saved." />
      </Section>
      <Section id="control" title="Stays in your control.">
        <Pair>
          <Tile title="New model, tighter limits" line="When a vendor changes an agent's model, its limits tighten until the record says otherwise.">
            <Shot src="/agents/agt_support" tour="model" person="maya" poster="approvals" tone="clay" label="The support agent in Warg after its model changed: the banner, and the refund limit tightening and coming back on its autonomy chart." />
          </Tile>
          <Tile title="Your own agents" line="One call before the action. The same policies and the same record.">
            <Call />
          </Tile>
        </Pair>
      </Section>
    </>
  );
}
