"use client";

import NumberFlow from "@number-flow/react";
import { CheckCircle2, TrendingDown } from "lucide-react";
import { labels } from "@/content/landing";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/format";
import { approvalsFeature as f, people } from "@/lib/mock/landing";
import { Camera } from "../motion/camera";
import { AppWindow, live, MockupFrame, Reveal, StepLine, stepState } from "../motion/primitives";
import { ScriptedPointer } from "../motion/scripted-pointer";
import { useCueTimeline } from "../motion/use-cue-timeline";
import { approvalsCues } from "../scripts";
import { FEATURE_FRAME, windowPlace, type Side } from "./frame";

const EV = ["ev1", "ev2", "ev3"] as const;
const who = people.marcus;

/**
 * Feature 1, Approvals that learn. Warg reads every past decision like this one, a scan line runs down the list,
 * the evidence lands line by line, Marcus raises the limit, and the month's forecast drops.
 */
export function ApprovalsMockup({ side }: { side: Side }) {
  const { ref, has, act, visitor } = useCueTimeline(approvalsCues, { trigger: "in-view" });
  const raised = has("policy.diff");
  const zoomed = !visitor && has("camera.in") && !has("camera.out");
  const scanning = has("scan") && !has("scan.done");
  const max = Math.max(...f.months.map((m) => m.value), f.forecast.before);

  return (
    <MockupFrame rootRef={ref} {...FEATURE_FRAME} focus={{ x: 330, y: 40 }} label={labels.approvals}>
      <Camera focus={zoomed ? "suggestion" : null} scale={1.24}>
        <AppWindow title="Warg" style={windowPlace(side)}>
          <div className="grid h-full grid-cols-[290px_1fr]">
            {/* History: the scan line passes over every past decision while Warg reads them. */}
            <div className="relative overflow-hidden border-r border-border px-4 pt-4">
              <div className="mb-2 flex items-center justify-between gap-2 text-small">
                <span className="text-ink">{f.scope}</span>
                <span className={cn("tabular status-badge rounded-full px-2 py-0.5 font-mono text-label", raised ? "bg-approved-tint text-approved" : "bg-section text-ink-secondary")}>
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
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-10 h-16 bg-accent-soft/60 mix-blend-multiply"
                style={{
                  opacity: scanning ? 1 : 0,
                  transform: `translateY(${has("scan") ? 540 : 0}px)`,
                  transition: scanning ? "transform 900ms linear, opacity 120ms ease" : "opacity 200ms ease",
                }}
              />
            </div>

            <div className="flex flex-col gap-4 py-5 pl-5 pr-12">
              <div className="flex flex-col gap-2 rounded-card border border-border p-4">
                <StepLine state={stepState(has("scan"), has("scan.done"))} running={f.scanRunning} verb={f.scanVerb} object={f.scanObject} duration="0.9s" />
                {f.evidenceLines.map((e, i) => (
                  <Reveal key={e.object} show={has(EV[i]!)} variant="row">
                    <p className="flex items-center gap-2 pl-[22px] text-small">
                      <span className="text-ink">{e.verb}</span>
                      <span className="text-ink-secondary">{e.object}</span>
                    </p>
                  </Reveal>
                ))}
              </div>

              <Reveal show={has("suggest")} variant="result">
                <div data-camera-target="suggestion" className="rounded-[12px] border border-border bg-panel p-5">
                  <p className="text-body text-ink">{f.question}</p>
                  <p className="mt-1.5 text-small text-ink-secondary">{f.evidence}</p>
                  {raised ? (
                    <div className="result-in mt-4 rounded-card border border-approved-border bg-approved-tint p-3 font-mono text-small leading-5">
                      <div className="mb-1 flex items-center justify-between font-sans">
                        <span className="text-ink-secondary">{f.diffTitle}</span>
                        <span className="result-sweep rounded-full px-2 py-0.5 text-approved">Live</span>
                      </div>
                      <div className="text-rejected line-through">{f.oldLine}</div>
                      <div className="text-approved">{f.newLine}</div>
                      <div className="mt-1.5 font-sans text-label text-ink-tertiary">{f.effective}</div>
                    </div>
                  ) : (
                    <div className="mt-4 flex gap-2">
                      <span data-pointer-target="raise" {...live(() => act("pointer.click"))} className="reveal-late rounded-control bg-primary px-3 py-1.5 text-small font-medium text-primary-ink data-[pointer-hover=true]:bg-primary-hover">
                        {f.raise}
                      </span>
                      <span className="rounded-control bg-soft px-3 py-1.5 text-small text-ink">{f.notNow}</span>
                    </div>
                  )}
                </div>
              </Reveal>

              {/* The month's forecast: November's bar drops from today's pace to the new one. */}
              <Reveal show={has("suggest")} variant="fade">
                <div className="rounded-card border border-border p-4">
                  <p className="flex items-center justify-between text-small">
                    <span className="text-ink-secondary">Approvals your team reviews, per month</span>
                    {has("impact") && (
                      <span className="result-in flex items-center gap-1 text-approved">
                        <TrendingDown className="size-3.5" aria-hidden />
                        {f.impact}
                      </span>
                    )}
                  </p>
                  <div className="mt-3 flex h-24 items-end gap-3">
                    {[...f.months, { label: f.forecast.label, value: has("impact") ? f.forecast.after : f.forecast.before }].map((m, i, all) => {
                      const last = i === all.length - 1;
                      return (
                        <div key={m.label} className="flex flex-1 flex-col items-center gap-1.5">
                          <div className="flex h-20 w-full items-end">
                            <div
                              className={cn("w-full origin-bottom rounded-t-[3px]", last ? (has("impact") ? "bg-approved-solid" : "bg-waiting-solid") : "bg-border-strong")}
                              style={{ height: "100%", transform: `scaleY(${m.value / max})`, transition: "transform 700ms cubic-bezier(0.77, 0, 0.175, 1), background-color 300ms ease" }}
                            />
                          </div>
                          <span className="text-label text-ink-tertiary">{m.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </AppWindow>

        <ScriptedPointer rootRef={ref} target={!visitor && has("pointer.move") ? "raise" : null} pressed={has("pointer.click")} leaving={has("pointer.leave")} label={who.first} tone={who.tone} />
      </Camera>
    </MockupFrame>
  );
}
