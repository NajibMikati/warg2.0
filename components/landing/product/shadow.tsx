import { getAgent, shadowReport } from "@/lib/data";
import { formatCount, formatMoneyShort, formatPercent } from "@/lib/format";
import { Panel } from "../motion/panel";
import { AppWindow, Figures, Section } from "./kit";

/** The same window the app's shadow report opens on. */
const FROM = "2026-09-19";
const TO = "2026-10-18";

/** Each agent's month: what Warg would have let through, what it would have sent to a person, and the money held. */
function ByAgent() {
  const r = shadowReport(FROM, TO);
  const max = Math.max(...r.byAgent.map((a) => a.automatic + a.people + a.blocked));
  return (
    <Panel tone="petrol" className="pp-stage pp-stage--wide">
      <AppWindow title="What Warg would have done" meta="Sep 19 to Oct 18, 2026" className="pp-stage__window pp-stage__window--wide">
        <ul className="pp-bars">
          {[...r.byAgent].sort((a, b) => b.automatic + b.people - (a.automatic + a.people)).map((a) => {
            const total = a.automatic + a.people + a.blocked;
            return (
              <li key={a.agentId} className="pp-bars__row">
                <span className="pp-bars__name">{getAgent(a.agentId)?.name}</span>
                <span className="pp-bars__track" style={{ "--w": total / max } as React.CSSProperties}>
                  <span className="pp-bars__auto" style={{ flexGrow: a.automatic }} title={`${formatCount(a.automatic)} automatic`} />
                  {a.people > 0 && <span className="pp-bars__people" style={{ flexGrow: a.people }} title={`${formatCount(a.people)} to people`} />}
                </span>
                <span className="pp-bars__nums tabular">
                  {formatCount(a.automatic)} <span className="text-ink-tertiary">/ {formatCount(a.people)}</span>
                </span>
                <span className="pp-bars__held tabular">{a.held ? formatMoneyShort(a.held) : "None"}</span>
              </li>
            );
          })}
        </ul>
        <p className="pp-bars__legend">
          <span>
            <i className="pp-bars__auto" /> Would decide automatically
          </span>
          <span>
            <i className="pp-bars__people" /> Would send to a person
          </span>
          <span className="ml-auto">Money held</span>
        </p>
      </AppWindow>
    </Panel>
  );
}

const STEPS = [
  { when: "Day one", what: "Connect your agents and payment systems. Warg starts recording what it would decide, and lets everything through." },
  { when: "A month later", what: "Read the shadow report: what it would have approved, sent to a person, blocked, and the money it would have held." },
  { when: "When you are ready", what: "Turn off Watch only, for one agent or the whole workspace. Nothing about your agents changes but the rules." },
];

export function ShadowSections() {
  const r = shadowReport(FROM, TO);
  return (
    <>
      <Section id="agents" title="Your agents, against your rules." sub="Every action from the last month, run through the policies you would turn on, agent by agent.">
        <ByAgent />
        <div className="mt-14">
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
