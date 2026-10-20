"use client";

import NumberFlow from "@number-flow/react";
import { CheckCircle2 } from "lucide-react";
import { labels } from "@/content/landing";
import { formatMoney } from "@/lib/format";
import { approvalsFeature as f, reviewer } from "@/lib/mock/landing";
import { Camera } from "../motion/camera";
import { AppWindow, MockupFrame, Reveal } from "../motion/primitives";
import { ScriptedPointer } from "../motion/scripted-pointer";
import { useCueTimeline } from "../motion/use-cue-timeline";
import { approvalsCues } from "../scripts";
import { FEATURE_FRAME, windowPlace, type Side } from "./frame";

/** Feature 1, Approvals that learn: 38 clean approvals, a suggested higher limit, accepted with one click. */
export function ApprovalsMockup({ side }: { side: Side }) {
  const { ref, has } = useCueTimeline(approvalsCues, { trigger: "in-view" });
  const raised = has("policy.diff");
  const zoomed = has("camera.in") && !has("camera.out");

  return (
    <MockupFrame rootRef={ref} {...FEATURE_FRAME} focus={{ x: 350, y: 40 }} label={labels.approvals}>
      <Camera focus={zoomed ? "suggestion" : null}>
        <AppWindow title="Warg" style={windowPlace(side)}>
          <div className="grid h-full grid-cols-[300px_1fr]">
            <div className="overflow-hidden border-r border-border px-4 pt-4">
              <div className="mb-2 flex items-center justify-between gap-2 text-small">
                <span className="text-ink">{f.scope}</span>
                <span className="tabular rounded-full bg-section px-2 py-0.5 font-mono text-label text-ink-secondary">
                  limit <NumberFlow value={raised ? f.limitAfter : f.limitBefore} format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }} locales="en-US" />
                </span>
              </div>
              {f.past.map((amount, i) => (
                <div key={i} className="flex items-center justify-between gap-2 border-t border-border py-2 text-small">
                  <span className="flex items-center gap-1.5 text-ink-secondary">
                    <CheckCircle2 className="size-3.5 text-approved" aria-hidden />
                    Approved by a person
                  </span>
                  <span className="tabular font-mono text-ink">{formatMoney(amount)}</span>
                </div>
              ))}
            </div>

            <div className="py-6 pl-6 pr-10">
              <div data-camera-target="suggestion" className="rounded-[12px] border border-border bg-panel p-5">
                <p className="text-body text-ink">{f.question}</p>
                <p className="mt-2 text-small text-ink-secondary">{f.evidence}</p>
                <div className="mt-4 flex gap-2">
                  <span data-pointer-target="raise" className="rounded-control bg-primary px-3 py-1.5 text-small font-medium text-primary-ink data-[pointer-hover=true]:bg-primary-hover">
                    {f.raise}
                  </span>
                  <span className="rounded-control bg-soft px-3 py-1.5 text-small text-ink">{f.notNow}</span>
                </div>
              </div>

              <Reveal show={raised} variant="result" className="mt-4">
                <div className="rounded-[12px] border border-border bg-section p-4 font-mono text-small leading-5">
                  <div className="mb-1.5 flex items-center justify-between font-sans text-small">
                    <span className="text-ink-secondary">{f.diffTitle}</span>
                    <span className="result-sweep rounded-full px-2 py-0.5 text-approved">Live</span>
                  </div>
                  <div className="text-rejected line-through">{f.oldLine}</div>
                  <div className="text-approved">{f.newLine}</div>
                  <div className="mt-2 font-sans text-label text-ink-tertiary">{f.effective}</div>
                </div>
              </Reveal>

              <Reveal show={has("impact")} variant="fade" className="mt-3">
                <p className="text-small text-ink-secondary">{f.impact}</p>
              </Reveal>
            </div>
          </div>
        </AppWindow>

        <ScriptedPointer rootRef={ref} target={has("pointer.move") ? "raise" : null} pressed={has("pointer.click")} leaving={has("pointer.leave")} label={reviewer.first} />
      </Camera>
    </MockupFrame>
  );
}
