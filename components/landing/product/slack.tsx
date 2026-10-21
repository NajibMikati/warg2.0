import { installLine } from "@/content/landing";
import { SDK_CALL, SDK_RESULT_LINES, terminalTitle } from "@/lib/mock/landing";
import { Panel } from "../motion/panel";
import { Section } from "./kit";

/** The in-house sales agent asking before it gives a discount, and Warg's answer: the app's real waiting item. */
function Call() {
  return (
    <div className="pp-split">
      <Panel tone="ink" className="pp-stage">
        <div className="pp-term">
          <div className="pp-term__bar">
            <span className="flex gap-1.5" aria-hidden>
              <i className="browser__light" />
              <i className="browser__light" />
              <i className="browser__light" />
            </span>
            <span className="ml-2 font-mono text-[11px] text-ink-tertiary">{terminalTitle}</span>
          </div>
          <pre className="pp-term__body">
            <span className="text-ink-tertiary">$ {installLine}</span>
            {"\n\n"}
            <span className="text-ink">{SDK_CALL}</span>
            {"\n\n"}
            <span className="text-ink-secondary">{SDK_RESULT_LINES.join("\n")}</span>
          </pre>
        </div>
      </Panel>
      <div className="pp-steps">
        <p className="pp-step">
          <b>Before it acts,</b> the agent says what it wants to do: who it is, the action, the amount.
        </p>
        <p className="pp-step">
          <b>Warg answers with a decision:</b> go ahead, wait for a person, or stop. This discount is over the sales agent&apos;s limit, so it waits for Daniel Okafor.
        </p>
        <p className="pp-step">
          <b>The same policies and the same record</b> as every vendor&apos;s agent. Your own agents are not a special case.
        </p>
      </div>
    </div>
  );
}

const NOTES = [
  { n: 1, title: "To the right person", line: "Warg mentions someone allowed to approve the amount, in the channel your team already watches." },
  { n: 2, title: "With the reason", line: "The limit it is over and the policy that sent it, so nobody has to open another tab." },
  { n: 3, title: "Decided in one click", line: "Approve or reject in the thread. Warg replies with what happened and where it is recorded." },
];

export function SlackSections() {
  return (
    <>
      <Section id="call" title="One call before the action." sub="For the agents you build: ask Warg first, and act on its answer.">
        <Call />
      </Section>
      <Section id="message" title="The message carries the case." sub="Everything a person needs to decide, without leaving Slack.">
        <div className="pp-split pp-split--image">
          <Panel tone="ink" className="pp-stage pp-stage--tall">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/landing/screens/slack-light.webp" alt="A Warg approval request in Slack, approved by Maya Chen in the thread." className="pp-stage__img dark:hidden" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/landing/screens/slack-dark.webp" alt="" aria-hidden className="pp-stage__img hidden dark:block" />
          </Panel>
          <ol className="pp-steps">
            {NOTES.map((x) => (
              <li key={x.n} className="pp-step">
                <b>{x.title}.</b> {x.line}
              </li>
            ))}
          </ol>
        </div>
      </Section>
    </>
  );
}
