import { listVendors } from "@/lib/data";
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

export function AgentsSections() {
  return (
    <>
      <Section id="vendors" title="Works with the agents you run." sub="Any vendor, or your own.">
        <VendorWall />
      </Section>
      <Section id="watch" title="Start with Watch only." sub="Warg records what it would decide. Nothing changes yet.">
        <Shot wide src="/agents/agt_phone" tour="watchOnly" person="jonah" tone="petrol" label="The phone agent's settings in Warg: Watch only switched on and saved." />
      </Section>
    </>
  );
}
