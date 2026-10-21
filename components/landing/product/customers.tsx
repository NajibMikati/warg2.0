import { auditSummary, currentPeriod, getAgent, getCustomer, getCustomerTimeline, getPolicy, getUser, listVendors, valueReport } from "@/lib/data";
import { formatCount, formatPercent, formatPeriod, formatShortDate, formatTime } from "@/lib/format";
import type { ActorRef } from "@/lib/types";
import { Panel } from "../motion/panel";
import { AppWindow, Figures, Section, Tile } from "./kit";

/** Who did it, the way the customer page names them. */
function actorName(a: ActorRef) {
  if (a.kind === "system") return { name: a.name, kind: "System" };
  if (a.kind === "user") return { name: getUser(a.userId)?.name ?? "", kind: "Person" };
  if (a.kind === "policy") return { name: `${getPolicy(a.policyId)?.name}, v${a.version}`, kind: "Policy" };
  const ag = getAgent(a.agentId);
  return { name: ag?.name ?? "", kind: listVendors().find((v) => v.id === ag?.vendorId)?.name ?? "Agent" };
}

/** Dana Whitfield's history, as Warg holds it: Shopify, two agents, a policy, a person and Warg, in one list. */
function History() {
  const c = getCustomer("cus_7HX2Q")!;
  const events = getCustomerTimeline(c.id);
  const sources = new Set(events.map((e) => actorName(e.actor).name));
  return (
    <div className="pp-split">
      <Panel tone="sage" className="pp-stage pp-stage--tall">
        <AppWindow title={c.name} meta={`Customer since ${new Date(c.since).getFullYear()}`} className="pp-stage__window">
          <ol className="pp-feed">
            {events.map((e) => {
              const a = actorName(e.actor);
              return (
                <li key={e.id} className="pp-feed__row" data-type={e.type}>
                  <span className="pp-feed__when tabular">
                    {formatShortDate(e.at)}
                    <br />
                    {formatTime(e.at)}
                  </span>
                  <span className="min-w-0">
                    <span className="pp-chip" data-kind={e.actor.kind}>
                      {a.name}
                      {e.actor.kind === "agent" && <span className="text-ink-tertiary"> · {a.kind}</span>}
                    </span>
                    <span className="mt-1 block text-[13px] leading-5 text-ink">{e.text}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </AppWindow>
      </Panel>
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
