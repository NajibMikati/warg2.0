"use client";

import { labels } from "@/content/landing";
import { formatMoney } from "@/lib/format";
import { moneyAlert, moneyRows } from "@/lib/mock/landing";
import { Camera } from "../motion/camera";
import { AppWindow, MockupFrame, Reveal, StepLine, stepState } from "../motion/primitives";
import { useCueTimeline } from "../motion/use-cue-timeline";
import { moneyCues } from "../scripts";
import { FEATURE_FRAME, windowPlace, type Side } from "./frame";

/** Feature 3, Money that matches: six refunds match against Stripe one by one, one was paid twice. */
export function MoneyMockup({ side, moneyActions }: { side: Side; moneyActions: number }) {
  const { ref, has } = useCueTimeline(moneyCues, { trigger: "in-view" });
  const zoomed = has("camera.in") && !has("camera.out");
  const cols = "grid grid-cols-[1.1fr_1fr_.8fr_1.5fr_1.1fr] items-center gap-3";

  return (
    <MockupFrame rootRef={ref} {...FEATURE_FRAME} focus={{ x: 400, y: 40 }} label={labels.money}>
      <Camera focus={zoomed ? "duplicate" : null}>
        <AppWindow title="Warg" dark style={windowPlace(side)}>
          <div className="flex h-full flex-col py-6 pl-6 pr-10">
            <div className="mb-5 flex items-center justify-between gap-6">
              <p className="text-heading font-medium text-ink">
                Audits <span className="text-ink-tertiary">/</span> Money
              </p>
              <StepLine
                state={stepState(has("start"), has("done"))}
                running="Matching October refunds"
                verb="Matched"
                object={`${moneyActions.toLocaleString("en-US")} money actions`}
                detail={moneyAlert.attention}
              />
            </div>

            <div className="overflow-hidden rounded-card border border-border">
              <div className={`${cols} bg-section px-4 py-2.5 text-label text-ink-tertiary`}>
                <span>Action</span>
                <span>Agent</span>
                <span className="text-right">Amount</span>
                <span className="pl-4">Stripe</span>
                <span>Status</span>
              </div>
              {moneyRows.map((row) => {
                const matched = has(row.cue);
                const bad = matched && "problem" in row;
                return (
                  <div
                    key={row.cue}
                    data-camera-target={"problem" in row ? "duplicate" : undefined}
                    className={`${cols} status-badge border-t border-border px-4 py-3 text-small ${bad ? "bg-rejected-tint" : ""}`}
                  >
                    <span className="text-ink">{row.kind}</span>
                    <span className="text-ink-secondary">{row.agent}</span>
                    <span className={`tabular text-right font-mono ${bad ? "text-rejected" : matched ? "text-approved" : "text-ink"}`}>{formatMoney(row.amount)}</span>
                    <span className="truncate pl-4 font-mono text-label text-ink-secondary">{row.ref}</span>
                    {matched ? (
                      <span className={bad ? "text-rejected" : "text-ink"}>{"problem" in row ? row.problem : "Matched"}</span>
                    ) : (
                      <span className={has("start") ? "shimmer" : "text-ink-tertiary"}>Matching</span>
                    )}
                  </div>
                );
              })}
            </div>

            <Reveal show={has("alert")} variant="result" className="mt-5">
              <div className="flex items-start justify-between gap-6 rounded-card border border-rejected-border bg-panel p-4">
                <p className="max-w-130 text-small text-ink">{moneyAlert.text}</p>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-small text-accent">{moneyAlert.why}</span>
                  <span className="reveal-late rounded-control bg-primary px-3 py-1.5 text-small font-medium text-primary-ink">{moneyAlert.open}</span>
                </div>
              </div>
            </Reveal>
          </div>
        </AppWindow>
      </Camera>
    </MockupFrame>
  );
}
