import { getPolicy } from "@/lib/data";
import { Section, Shot } from "./kit";

type Node = { id: string; kind: string; text?: string; field?: string; operator?: string; value?: string; outcome?: string; target?: string };

/** The published sentence of Refunds over limit beside the real editor reading it as steps. */
function SentenceToSteps() {
  const p = getPolicy("pol_refunds")!;
  const v = p.versions[0]!;
  return (
    <div className="pp-split pp-split--even">
      <div className="pp-sentence">
        <p className="text-[13px] text-ink-tertiary">
          {p.name}, version {v.version}
        </p>
        <p className="pp-sentence__text">{v.sentence}</p>
      </div>
      <Shot src="/policies/pol_refunds" tour="policySteps" poster="policies" tone="clay" label="Warg's policy editor for Refunds over limit: the policy in one sentence, and the steps Warg read from it." />
    </div>
  );
}

/** The four things a step can do, each with the example the refund policy uses. */
function Outcomes() {
  const draft = getPolicy("pol_refunds")!.draftNodes as Node[];
  const safer = draft.find((n) => n.outcome === "safer");
  const items = [
    { name: "Approve", tone: "approved", line: "Inside every limit, the action runs and is recorded.", example: "A support agent refund under $500.00" },
    { name: "Send to a person", tone: "waiting", line: "Someone with the authority decides, with the case in front of them.", example: "Refunds over $500.00 go to Support leads" },
    { name: "Approve a safer version", tone: "accent", line: "The action runs in a form you are comfortable with.", example: safer ? `${safer.target}, for customers under a year` : "" },
    { name: "Block", tone: "rejected", line: "The action never runs, and the agent is told why.", example: "Refunds over $5,000.00" },
  ];
  return (
    <ul className="pp-grid-4">
      {items.map((o) => (
        <li key={o.name} className="pp-outcome" data-tone={o.tone}>
          <span className="pp-outcome__dot" />
          <span className="mt-4 block text-[17px] text-ink">{o.name}</span>
          <span className="mt-1 block text-[15px] leading-6 text-ink-secondary">{o.line}</span>
          <span className="pp-outcome__eg">{o.example}</span>
        </li>
      ))}
    </ul>
  );
}

export function PoliciesSections() {
  return (
    <>
      <Section id="sentence" title="The sentence is the policy." sub="What you write is what runs. Warg shows the steps it read, so nothing is lost between the two.">
        <SentenceToSteps />
      </Section>
      <Section id="outcomes" title="Four ways a step can decide." sub="Not only yes or no. A step can send the action to a person, or let a safer version through.">
        <Outcomes />
      </Section>
      <Section id="impact" title="Every policy, measured." sub="What each one decided on its own, what it sent to people, and what it stopped.">
        <Shot src="/policies" tour="policiesList" poster="policies-list" tone="stone" label="Warg's policies list: each policy's version, share decided automatically, sent to people and blocked, filtered by kind." />
      </Section>
      <Section id="versions" title="Every version, kept." sub="Who changed a policy, when, and what it said before.">
        <Shot src="/policies/pol_refunds" tour="versions" poster="policies" tone="sage" label="The versions of Refunds over limit in Warg: who published each one, when, and what changed." />
      </Section>
    </>
  );
}
