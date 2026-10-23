import { installLine } from "@/content/landing";
import { SDK_CALL, SDK_RESULT_LINES, terminalTitle } from "@/lib/mock/landing";
import { Panel } from "../motion/panel";

/** The in-house sales agent asking before it gives a discount, and Warg's answer: the app's real waiting item. */
export function Call() {
  return (
    <div className="pp-split">
      <Panel tone="ink" className="pp-stage pp-stage--wide">
        <div className="pp-term pp-term--fill">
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
          <b>Warg answers with a decision:</b> go ahead, wait for a person, or stop. Over the agent&apos;s limit, it waits for the person who can approve it.
        </p>
        <p className="pp-step">
          <b>The same policies and the same record</b> as every vendor&apos;s agent. Your own agents are not a special case.
        </p>
      </div>
    </div>
  );
}
