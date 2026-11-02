import { getLimit, getPolicy, getUser } from "@/lib/data";
import { formatMoney, formatShortDate } from "@/lib/format";
import { Panel } from "../motion/panel";
import { Pair, Section, Shot, Tile } from "./kit";

type Node = { id: string; kind: string; text?: string; field?: string; operator?: string; value?: string; outcome?: string; target?: string };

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
    { name: "Approve", tone: "approved", line: "Inside every limit, it runs.", when: `Amount is ${formatMoney(limit.value)} or less`, then: "Approve" },
    { name: "Send to a person", tone: "waiting", line: "Someone allowed to decide it does.", when: route.when, then: `Send to ${route.then.target}` },
    { name: "Approve a safer version", tone: "accent", line: "It runs in a form you accept.", when: safer.when, then: safer.then.target },
    { name: "Block", tone: "rejected", line: "It never runs, and the agent is told why.", when: block.when, then: "Block" },
  ];
  return (
    <ul className="pp-grid-4 pp-outcomes">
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

/** The real versions of Refunds over limit, as a card sized to what it holds, on a panel the size of the window beside it. */
function Versions() {
  const p = getPolicy("pol_refunds")!;
  return (
    <Panel tone="sage" className="pp-call pp-versions">
      <div className="pp-versions__card">
        <p className="pp-versions__title">{p.name}</p>
        <ol>
          {p.versions.map((v) => (
            <li key={v.version}>
              <span className="pp-versions__n">Version {v.version}</span>
              <span className="pp-versions__what">{v.summary}</span>
              <span className="pp-versions__who">
                {getUser(v.publishedBy)?.name}, {formatShortDate(v.publishedAt)}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </Panel>
  );
}

export function PoliciesSections() {
  return (
    <>
      <Section id="outcomes" title="Four ways to decide." sub="Not only yes or no.">
        <Outcomes />
      </Section>
      <Section id="sentence" title="Policies anyone can read.">
        <Pair>
          <Tile title="Readable by anyone" line="The sentence and its steps, side by side.">
            <Shot src="/policies/pol_refunds" tour="policySteps" person="leah" poster="policies" tone="clay" label="Warg's policy editor for Refunds over limit: the policy in one sentence, and the steps Warg read from it." />
          </Tile>
          <Tile title="Every version kept" line="Who changed a policy, when, and what it said before.">
            <Versions />
          </Tile>
        </Pair>
      </Section>
      <Section id="impact" title="See what each policy does." sub="What it decided alone, sent to people, and stopped.">
        <Shot wide src="/policies" tour="policiesList" person="jonah" poster="w-policies" tone="stone" label="Warg's policies list: each policy's version, share decided automatically, sent to people and blocked, filtered by kind." />
      </Section>
    </>
  );
}
