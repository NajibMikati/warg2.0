import { auditSummary, currentPeriod, getCustomer, getCustomerTimeline, valueReport } from "@/lib/data";
import { formatCount, formatPercent, formatPeriod } from "@/lib/format";
import { Figures, Section, Shot, Tile } from "./kit";

/** Dana Whitfield's history, live in the app: the store, the agents, the policy, the people and Warg, in one list. */
function History() {
  const c = getCustomer("cus_7HX2Q")!;
  const events = getCustomerTimeline(c.id);
  const sources = new Set(events.map((e) => JSON.stringify(e.actor)));
  return (
    <div className="pp-split">
      <Shot src="/customers/cus_7HX2Q" tour="history" person="maya" poster="customers" tone="sage" label="Dana Whitfield's history in Warg: the agent's message with its promise, then the timeline narrowed to money and to promises." />
      <div className="pp-steps">
        <p className="pp-step">
          <b>{events.length} events</b> from {sources.size} sources, in the order they happened.
        </p>
        <p className="pp-step">
          <b>One promise</b> the support agent made, a replacement by a date, is tracked from the message it was made in until it is kept.
        </p>
        <p className="pp-step">
          <b>Nothing to stitch together.</b> The store, the agents and the people who decided are already in one place.
        </p>
      </div>
    </div>
  );
}

export function CustomersSections() {
  const period = currentPeriod();
  const s = auditSummary(period);
  const v = valueReport();
  return (
    <>
      <Section id="history" title="One history, whoever acted." sub="Every agent, system and person that touched a customer, in the order it happened.">
        <History />
      </Section>
      <Section id="promises" title="Promises are tracked until they are kept." sub="And everyone who read a customer's personal data is on the record too.">
        <div className="pp-grid-2">
          <Tile title={`Promises, ${formatPeriod(period)}`}>
            <div className="pp-tile__figures">
              <Figures
                items={[
                  { value: formatCount(s.commitments.kept), label: "kept" },
                  { value: formatCount(s.commitments.open), label: "still open" },
                  { value: formatCount(s.commitments.overdue), label: "overdue" },
                ]}
                note={`${formatPercent(v.since.promisesKept)} of promises kept since joining.`}
              />
            </div>
          </Tile>
          <Tile title={`Data access, ${formatPeriod(period)}`}>
            <div className="pp-tile__figures">
              <Figures
                items={[
                  { value: formatCount(s.data.reads), label: "reads of personal data" },
                  { value: formatCount(s.data.changes), label: "changes" },
                  { value: formatCount(s.data.unlinked), label: "without a linked action" },
                ]}
                note="A read with no action behind it is flagged for review."
              />
            </div>
          </Tile>
        </div>
      </Section>
    </>
  );
}
