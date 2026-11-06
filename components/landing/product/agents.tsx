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
        <Shot wide src="/agents/agt_phone?tab=settings" tour="watchOnly" person="jonah" tone="petrol" label="The phone agent's settings in Warg: Watch only switched on and saved." />
      </Section>
      <Section id="model" title="New model, tighter limits." sub="Limits tighten until the new model earns them back.">
        <Shot wide src="/agents/agt_support" tour="model" person="maya" tone="clay" label="The support agent in Warg after its model changed: the banner, and the refund limit tightening and coming back on its autonomy chart." />
      </Section>
    </>
  );
}
