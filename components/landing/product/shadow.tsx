import { shadowReport } from "@/lib/data";
import { formatCount, formatMoneyShort, formatPercent } from "@/lib/format";
import { Figures, Section, Shot } from "./kit";

/** The same window the app's shadow report opens on. */
const FROM = "2026-09-19";
const TO = "2026-10-18";


export function ShadowSections() {
  const r = shadowReport(FROM, TO);
  return (
    <>
      <Section id="agents" title="Your agents, against your rules." sub="Every action from the last month, run through the policies you would turn on.">
        <div>
          <Figures
            items={[
              { value: formatCount(r.actions), label: "actions watched" },
              { value: formatPercent(r.automatic / r.actions), label: "would decide automatically" },
              { value: formatCount(r.people), label: "would go to a person" },
              { value: formatMoneyShort(r.held), label: "would have been held for review" },
            ]}
          />
        </div>
      </Section>
      <Section id="one" title="One agent at a time." sub="Watch only is a switch on each agent, so you can turn Warg on where you trust it first.">
        <Shot wide src="/agents/agt_support" tour="watchOnly" poster="w-agent" tone="petrol" label="The support agent's settings in Warg: Watch only switched on and saved." />
      </Section>
    </>
  );
}
