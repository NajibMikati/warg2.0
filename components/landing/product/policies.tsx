import { getPolicy, getUser, listPolicies } from "@/lib/data";
import { formatCount, formatLongDate, formatMoney, formatPercent } from "@/lib/format";
import { Panel } from "../motion/panel";
import { AppWindow, Section } from "./kit";

type Node = { id: string; kind: string; text?: string; field?: string; operator?: string; value?: string; outcome?: string; target?: string };

/** A step as the policy editor writes it. */
function stepText(n: Node) {
  if (n.kind === "trigger") return { label: "When", text: n.text ?? "" };
  if (n.kind === "condition") {
    if (n.field === "amount") return { label: "If", text: `Amount is ${n.operator === "gt" ? "over" : "under"} ${formatMoney(Number(n.value))}` };
    if (n.field === "customer_tenure_years") return { label: "If", text: `Customer tenure is ${n.operator === "lt" ? "under" : "over"} ${n.value} year` };
    return { label: "If", text: `${n.field} ${n.operator} ${n.value}` };
  }
  if (n.outcome === "route") return { label: "Then", text: `Send to ${n.target}` };
  if (n.outcome === "block") return { label: "Then", text: "Block" };
  if (n.outcome === "safer") return { label: "Then", text: `Approve a safer version: ${n.target}` };
  return { label: "Then", text: "Approve" };
}

/** The published sentence of Refunds over limit, and the steps it is, side by side. */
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
      <Panel tone="clay" className="pp-stage">
        <AppWindow title="Steps" meta={`Version ${v.version}`} className="pp-stage__window">
          <ol className="pp-flow">
            {(p.nodes as Node[]).map((n) => {
              const s = stepText(n);
              return (
                <li key={n.id} className="pp-flow__step" data-kind={n.kind} data-outcome={n.outcome}>
                  <span className="pp-flow__label">{s.label}</span>
                  <span className="text-[14px] text-ink">{s.text}</span>
                </li>
              );
            })}
          </ol>
        </AppWindow>
      </Panel>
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

/** Every policy in the workspace with what it decided alone, sent to people and blocked. */
function Impact() {
  return (
    <Panel tone="stone" className="pp-stage pp-stage--wide">
      <AppWindow title="Policies" meta="Over the record" className="pp-stage__window pp-stage__window--wide">
        <table className="pp-table">
          <thead>
            <tr>
              <th>Policy</th>
              <th className="text-right">Version</th>
              <th className="text-right">Decided automatically</th>
              <th className="text-right">Sent to people</th>
              <th className="text-right">Blocked</th>
            </tr>
          </thead>
          <tbody>
            {listPolicies().map((p) => (
              <tr key={p.id}>
                <td className="font-medium text-ink">{p.name}</td>
                <td className="text-right tabular">{p.publishedVersion}</td>
                <td className="text-right">
                  <span className="pp-bar" style={{ "--v": p.stats.decidedAutomatically } as React.CSSProperties} />
                  <span className="tabular">{formatPercent(p.stats.decidedAutomatically)}</span>
                </td>
                <td className="text-right tabular">{formatCount(p.stats.sentToPeople)}</td>
                <td className="text-right tabular">{formatCount(p.stats.blocked)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </AppWindow>
    </Panel>
  );
}

/** Every version of the refund policy, newest first: what changed, who published it, when, and its sentence. */
function Versions() {
  const p = getPolicy("pol_refunds")!;
  return (
    <ol className="pp-versions">
      {p.versions.map((v) => (
        <li key={v.version} className="pp-versions__row">
          <span className="pp-versions__v tabular">v{v.version}</span>
          <span className="min-w-0">
            <span className="block text-[17px] text-ink">{v.summary}</span>
            <span className="mt-1 block text-[15px] leading-6 text-ink-secondary">{v.sentence}</span>
          </span>
          <span className="pp-versions__who">
            {getUser(v.publishedBy)?.name}
            <br />
            {formatLongDate(v.publishedAt)}
          </span>
        </li>
      ))}
    </ol>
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
        <Impact />
      </Section>
      <Section id="versions" title="Every version, kept." sub="Who changed a policy, when, and what it said before.">
        <Versions />
      </Section>
    </>
  );
}
