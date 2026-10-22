import { getAgent, getLimit, getUser, listWaitingActions } from "@/lib/data";
import { formatMoney } from "@/lib/format";
import { authorityChain, defaultAuthority } from "@/lib/mock/authority";
import { Panel } from "../motion/panel";
import { Section, Shot, Tile } from "./kit";

/**
 * Who decides: the app's own approval authority settings, live, beside how the refund waiting for Maya Chen got
 * there: $860.00 is over the agent's limit and under Maya's.
 */
function Ladder() {
  const agent = getAgent("agt_support")!;
  const limit = getLimit("agt_support", "refund")!;
  const omar = listWaitingActions().find((a) => /Omar Haddad/.test(a.summary) && a.type === "refund")!;
  return (
    <div className="pp-split">
      <Shot src="/settings/authority" tour="authority" person="jonah" poster="authority" tone="stone" label="Warg's approval authority settings: the most each person can approve, and Maya Chen's limit raised and saved." />
      <div className="pp-steps">
        <p className="pp-step">
          <b>{formatMoney(omar.amount ?? 0)}</b> is over the {agent.name.toLowerCase()}&apos;s {formatMoney(limit.value)} limit, so it cannot act alone.
        </p>
        <p className="pp-step">
          <b>{getUser(omar.assignedTo!)?.name}</b> can approve refunds up to {formatMoney(defaultAuthority[omar.assignedTo!]!.max ?? 0)}, so it stops there, not higher.
        </p>
        <p className="pp-step">
          <b>Over {formatMoney(defaultAuthority[omar.assignedTo!]!.max ?? 0)}</b>, it would climb to {getUser(authorityChain[1]!)?.name}, then {getUser(authorityChain[2]!)?.name}.
        </p>
      </div>
    </div>
  );
}

/** Both screens in the tiles are drawn at this share of their real size, so the queue and Slack read at one scale. */
const SHOT_SCALE = 0.5;

const KEYS: [string, string][] = [
  ["J", "Next"],
  ["K", "Previous"],
  ["A", "Approve"],
  ["R", "Reject"],
  ["E", "Change"],
  ["X", "Tick"],
];

export function ApprovalsSections() {
  return (
    <>
      <Section id="ladder" title="Every action finds someone who can decide it." sub="Under its limit, an agent acts alone. Above it, the action goes to the first person allowed to approve that much.">
        <Ladder />
      </Section>
      <Section id="limits" title="Limits that follow the record." sub="Warg suggests a higher limit only after people approved the same kind of action, unchanged, many times. When the model changes, it tightens again.">
        <Shot wide src="/agents/agt_support" tour="limitEdit" person="maya" poster="w-agent" tone="sage" label="The support agent's limits in Warg: the store credit limit edited in place and saved." />
      </Section>
      <Section id="where" title="Decide where you already are." sub="The same case, the same limits and the same record, wherever the decision is made.">
        <div className="pp-grid-3">
          <Tile title="In the queue" line="Every waiting action with why it needs you and what happens if you approve.">
            <Panel tone="petrol" className="pp-shot">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/landing/screens/hero-light.webp" alt="Warg's approvals queue" className="pp-shot__img dark:hidden" style={{ width: 1360 * SHOT_SCALE }} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/landing/screens/hero-dark.webp" alt="" aria-hidden className="pp-shot__img hidden dark:block" style={{ width: 1360 * SHOT_SCALE }} />
            </Panel>
          </Tile>
          <Tile title="In Slack" line="The request arrives with the case. One click approves it.">
            <Panel tone="ink" className="pp-shot">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/landing/screens/slack-light.webp" alt="A Warg approval request in Slack" className="pp-shot__img dark:hidden" style={{ width: 768 * SHOT_SCALE }} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/landing/screens/slack-dark.webp" alt="" aria-hidden className="pp-shot__img hidden dark:block" style={{ width: 768 * SHOT_SCALE }} />
            </Panel>
          </Tile>
          <Tile title="From the keyboard" line="Work the queue without touching the mouse.">
            <Panel tone="stone" className="pp-shot pp-keys">
              {KEYS.map(([k, label]) => (
                <span key={k} className="pp-keys__row">
                  <kbd className="pp-key">{k}</kbd>
                  <span className="text-[14px] text-ink-secondary">{label}</span>
                </span>
              ))}
            </Panel>
          </Tile>
        </div>
      </Section>
    </>
  );
}
