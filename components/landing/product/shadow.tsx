import { shadowReport } from "@/lib/data";
import { formatCount, formatMoneyShort, formatPercent } from "@/lib/format";
import { Figures, Section, Shot } from "./kit";

/** The same window the app's shadow report opens on. */
const FROM = "2026-09-19";
const TO = "2026-10-18";

const STEPS = [
  { when: "Day one", what: "Connect your agents and payment systems. Warg starts recording what it would decide, and lets everything through." },
  { when: "A month later", what: "Read the shadow report: what it would have approved, sent to a person, blocked, and the money it would have held." },
  { when: "When you are ready", what: "Turn off Watch only, for one agent or the whole workspace. Nothing about your agents changes but the rules." },
];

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
        <Shot src="/agents/agt_support" tour="watchOnly" poster="approvals" tone="petrol" label="The support agent's settings in Warg: Watch only switched on and saved." />
      </Section>
      <Section id="steps" title="From watching to deciding." sub="Nothing changes until you say so.">
        <ol className="pp-story">
          {STEPS.map((s, i) => (
            <li key={s.when} className="pp-story__step">
              <span className="pp-story__n tabular">{i + 1}</span>
              <span className="block text-[14px] text-ink-tertiary">{s.when}</span>
              <span className="mt-1 block text-[17px] leading-6 text-ink">{s.what}</span>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}
