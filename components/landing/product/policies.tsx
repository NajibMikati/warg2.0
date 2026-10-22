import { getLimit, getPolicy } from "@/lib/data";
import { formatMoney } from "@/lib/format";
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
      <Shot src="/policies/pol_refunds" tour="policySteps" person="leah" poster="policies" tone="clay" label="Warg's policy editor for Refunds over limit: the policy in one sentence, and the steps Warg read from it." />
    </div>
  );
}

/** The four things a step can do, each with the example the refund policy uses. */
/** A condition as the policy editor writes it. */
function conditionText(n: Node) {
  if (n.field === "amount") return `Amount is ${n.operator === "gt" ? "over" : "under"} ${formatMoney(Number(n.value))}`;
  if (n.field === "customer_tenure_years") return `Customer tenure is ${n.operator === "lt" ? "under" : "over"} ${n.value} year`;
  return `${n.field} ${n.operator} ${n.value}`;
}

/**
 * The four things a step can do, each shown as the If and Then the policy editor draws, taken from Refunds over
 * limit. Approve is what happens when no step stops an action inside the agent's limit.
 */
function Outcomes() {
  const nodes = getPolicy("pol_refunds")!.draftNodes as Node[];
  const after = (i: number) => nodes[i - 1];
  const pick = (outcome: string) => {
    const i = nodes.findIndex((n) => n.outcome === outcome);
    return { when: conditionText(after(i)!), then: nodes[i]! };
  };
  const route = pick("route");
  const safer = pick("safer");
  const block = pick("block");
  const limit = getLimit("agt_support", "refund")!;
  const items = [
    { name: "Approve", tone: "approved", line: "Inside every limit, the action runs and is recorded.", when: `Amount is ${formatMoney(limit.value)} or less`, then: "Approve" },
    { name: "Send to a person", tone: "waiting", line: "Someone with the authority decides, with the case in front of them.", when: route.when, then: `Send to ${route.then.target}` },
    { name: "Approve a safer version", tone: "accent", line: "The action runs in a form you are comfortable with.", when: safer.when, then: `Approve a safer version: ${safer.then.target}` },
    { name: "Block", tone: "rejected", line: "The action never runs, and the agent is told why.", when: block.when, then: "Block" },
  ];
  return (
    <ul className="pp-grid-4">
      {items.map((o) => (
        <li key={o.name} className="pp-outcome">
          <span className="block text-[17px] text-ink">{o.name}</span>
          <span className="mt-1 block text-[15px] leading-6 text-ink-secondary">{o.line}</span>
          <span className="pp-rule" aria-label={`If ${o.when}, then ${o.then}`}>
            <span className="pp-rule__row">
              <span className="pp-rule__label">If</span>
              {o.when}
            </span>
            <span className="pp-rule__row" data-tone={o.tone}>
              <span className="pp-rule__label">Then</span>
              {o.then}
            </span>
          </span>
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
        <Shot wide src="/policies" tour="policiesList" person="jonah" poster="w-policies" tone="stone" label="Warg's policies list: each policy's version, share decided automatically, sent to people and blocked, filtered by kind." />
      </Section>
      <Section id="versions" title="Every version, kept." sub="Who changed a policy, when, and what it said before.">
        <Shot wide src="/policies/pol_refunds" tour="versions" person="priya" poster="w-policy" tone="sage" label="The versions of Refunds over limit in Warg: who published each one, when, and what changed." />
      </Section>
    </>
  );
}
