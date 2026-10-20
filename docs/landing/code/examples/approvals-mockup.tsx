"use client";

/**
 * Worked example with every motion layer: panel background, camera zoom, scripted pointer,
 * press feedback, result moment and a number change. Feature 1, "Approvals that learn".
 *
 * Layer order (outside in): MockupFrame > Panel > Camera > AppWindow + ScriptedPointer.
 * The pointer lives inside the Camera so it zooms with the product, like a screen recording.
 */
import NumberFlow from "@number-flow/react";
import { useCueTimeline } from "../motion/use-cue-timeline";
import { ScriptedPointer } from "../motion/scripted-pointer";
import { Camera } from "../motion/camera";
import { Panel } from "../motion/panel";
import { AppWindow, MockupFrame, Reveal } from "../motion/primitives";
import { approvalsCues } from "../scripts/scripts";

const PAST = [240, 210, 189, 275, 160, 199, 288, 230]; // first rows of the 38; import from mock data in the build

export function ApprovalsMockup() {
  const { ref, has } = useCueTimeline(approvalsCues, { trigger: "in-view" });
  const raised = has("policy.diff");
  const zoomed = has("camera.in") && !has("camera.out");

  return (
    <MockupFrame
      rootRef={ref}
      width={920}
      height={640}
      label="Warg suggesting a higher auto-approve limit after 38 approvals, and a reviewer accepting it."
    >
      <Panel tone="stone" className="size-full">
        <Camera focus={zoomed ? "suggestion" : null}>
          <AppWindow title="Warg" className="right-[-24px] top-14" style={{ width: 860, height: 600 }}>
            <div className="grid h-full grid-cols-[300px_1fr]">
              <div className="border-r border-border p-4">
                <div className="mb-3 flex items-center justify-between text-[12px]">
                  <span className="text-ink">Refunds · delivered orders</span>
                  <span className="rounded-full bg-section px-2 py-0.5 font-mono text-[11px] text-ink-secondary">
                    limit $<NumberFlow value={raised ? 300 : 150} />
                  </span>
                </div>
                {PAST.map((amount, i) => (
                  <div key={i} className="flex items-center justify-between border-t border-border py-2 text-[12px]">
                    <span className="text-ink-secondary">Approved by a person</span>
                    <span className="font-mono tabular-nums text-ink">${amount}.00</span>
                  </div>
                ))}
                <div className="pt-2 text-[11px] text-ink-tertiary">30 more, all approved</div>
              </div>

              <div className="p-6">
                <div data-camera-target="suggestion" className="rounded-[12px] border border-border bg-panel p-5">
                  <div className="text-[13px] text-ink">Raise the auto-approve limit to $300 for delivered orders?</div>
                  <div className="mt-2 text-[12px] text-ink-secondary">
                    38 of 38 approved by people · median review 6 minutes · 0 reversed
                  </div>
                  <div className="mt-4 flex gap-2">
                    <span
                      data-pointer-target="raise"
                      className="rounded-[8px] bg-primary px-3 py-1.5 text-[12px] text-primary-ink data-[pointer-hover=true]:bg-primary-hover"
                    >
                      Raise to $300
                    </span>
                    <span className="rounded-[8px] bg-soft px-3 py-1.5 text-[12px] text-ink">Not now</span>
                  </div>
                </div>

                {/* Result moment: lands from .96 with blur, origin at the button above, then the chip sweeps. */}
                <Reveal show={raised} variant="result" className="mt-4">
                  <div className="rounded-[12px] border border-border bg-section p-4 font-mono text-[12px] leading-[20px]">
                    <div className="mb-1 flex items-center justify-between font-sans text-[12px]">
                      <span className="text-ink-secondary">refund-limit · delivered orders</span>
                      <span className="result-sweep rounded-full px-2 py-0.5 text-approved">Live</span>
                    </div>
                    <div className="text-rejected line-through">auto-approve up to $150</div>
                    <div className="text-approved">auto-approve up to $300</div>
                    <div className="mt-2 font-sans text-[11px] text-ink-tertiary">Effective now · Changed by Priya Raman</div>
                  </div>
                </Reveal>

                <Reveal show={has("impact")} variant="fade" className="mt-3">
                  <div className="text-[12px] text-ink-secondary">About 140 fewer approvals a month for your team.</div>
                </Reveal>
              </div>
            </div>
          </AppWindow>

          <ScriptedPointer
            rootRef={ref}
            target={has("pointer.move") ? "raise" : null}
            pressed={has("pointer.click")}
            leaving={has("pointer.leave")}
            label="Priya"
          />
        </Camera>
      </Panel>
    </MockupFrame>
  );
}
