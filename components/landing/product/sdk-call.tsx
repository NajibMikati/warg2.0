import { installLine } from "@/content/landing";
import { SDK_CALL, SDK_RESULT_LINES, terminalTitle } from "@/lib/mock/landing";
import { Panel } from "../motion/panel";

/** The in-house sales agent asking before it gives a discount, and Warg's answer: the app's real waiting item. */
export function Call() {
  return (
    <Panel tone="ink" className="pp-call">
      <div className="pp-term pp-term--fill">
        <div className="pp-term__bar">
          <span className="flex gap-1.5" aria-hidden>
            <i className="browser__light" />
            <i className="browser__light" />
            <i className="browser__light" />
          </span>
          <span className="ml-2 font-mono text-[11px] text-ink-tertiary">{terminalTitle}</span>
        </div>
        <pre className="pp-term__body" tabIndex={0}>
          <span className="text-ink-tertiary">$ {installLine}</span>
          {"\n\n"}
          <span className="text-ink">{SDK_CALL}</span>
          {"\n\n"}
          <span className="text-ink-secondary">{SDK_RESULT_LINES.join("\n")}</span>
        </pre>
      </div>
    </Panel>
  );
}
