import { Panel } from "../motion/panel";
import { Pair, Section, Shot, Tile } from "./kit";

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
      <Section id="decide" title="Only the people you choose.">
        <Pair>
          <Tile title="The right person" line="Each action goes to the first person allowed to approve it.">
            <Shot src="/settings/authority" tour="authority" person="jonah" poster="authority" tone="stone" label="Warg's approval authority settings: the most each person can approve, and Maya Chen's limit raised and saved." />
          </Tile>
          <Tile title="Limits that adapt" line="Warg suggests a higher limit once people keep approving the same action.">
            <Shot src="/agents/agt_support" tour="approvals" person="maya" poster="approvals" tone="sage" label="The support agent in Warg: a suggested refund limit, its evidence, and the limit raised." />
          </Tile>
        </Pair>
      </Section>
      <Section id="where" title="Decide anywhere.">
        <div className="pp-grid-3">
          <Tile title="In the queue" line="Everything waiting, with the whole case.">
            <Panel tone="petrol" className="pp-shot">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img loading="lazy" decoding="async" src="/landing/screens/pp/queue-wide-light.webp" alt="Warg's approvals queue" className="pp-shot__img dark:hidden" style={{ width: 1200 * SHOT_SCALE }} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img loading="lazy" decoding="async" src="/landing/screens/pp/queue-wide-dark.webp" alt="" aria-hidden className="pp-shot__img hidden dark:block" style={{ width: 1200 * SHOT_SCALE }} />
            </Panel>
          </Tile>
          <Tile title="In Slack" line="Approve from the message.">
            <Panel tone="ink" className="pp-shot">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img loading="lazy" decoding="async" src="/landing/screens/slack-light.webp" alt="A Warg approval request in Slack" className="pp-shot__img dark:hidden" style={{ width: 768 * SHOT_SCALE }} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img loading="lazy" decoding="async" src="/landing/screens/slack-dark.webp" alt="" aria-hidden className="pp-shot__img hidden dark:block" style={{ width: 768 * SHOT_SCALE }} />
            </Panel>
          </Tile>
          <Tile title="From the keyboard" line="Work the queue without the mouse.">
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
