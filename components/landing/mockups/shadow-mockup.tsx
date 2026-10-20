"use client";

import NumberFlow from "@number-flow/react";
import { CheckCircle2, Eye } from "lucide-react";
import { labels } from "@/content/landing";
import { cn } from "@/lib/cn";
import { people, shadowCopy as c, shadowRows, type ShadowFigures } from "@/lib/mock/landing";
import { Camera } from "../motion/camera";
import { AppWindow, live, MockupFrame, Reveal, StepLine, stepState } from "../motion/primitives";
import { ScriptedPointer } from "../motion/scripted-pointer";
import { useCueTimeline } from "../motion/use-cue-timeline";
import { shadowCues } from "../scripts";
import { FEATURE_FRAME, windowPlace, type Side } from "./frame";

const who = people.maya;

/**
 * Feature 7, Shadow mode. Warg replays last month next to what really happened, without acting; every place it
 * would have decided differently lights up, the month's totals land, and Maya turns Warg on.
 */
export function ShadowMockup({ side, figures: n }: { side: Side; figures: ShadowFigures }) {
  const { ref, has, act, visitor } = useCueTimeline(shadowCues, { trigger: "in-view" });
  const zoomed = !visitor && has("camera.in") && !has("camera.out");
  const totals = has("totals");
  const isLive = has("live");
  const cols = "grid grid-cols-[1.2fr_1fr_1fr_1.3fr] items-center gap-3";
  const tiles = [
    { label: "Actions replayed", value: n.actions },
    { label: "Decided on its own", value: n.automatic },
    { label: "Sent to a person", value: n.people },
    { label: "Hours saved", value: n.hours },
  ];

  return (
    <MockupFrame rootRef={ref} {...FEATURE_FRAME} focus={{ x: 60, y: 300 }} label={labels.shadow}>
      <Camera focus={zoomed ? "totals" : null} scale={1.2}>
        <AppWindow title="Warg" dark style={windowPlace(side)}>
          <div className="flex h-full flex-col gap-4 py-5 pl-6 pr-12">
            <div className="flex items-center justify-between gap-4">
              <p className="flex items-center gap-2 text-heading font-medium text-ink">
                <Eye className="size-4 text-ink-secondary" aria-hidden />
                {c.title}
              </p>
              <StepLine state={stepState(has("run"), has("done"))} running={c.running} verb={c.verb} object="September" detail="nothing was changed" />
            </div>
            <div className="overflow-hidden rounded-card border border-border">
              <div className={`${cols} bg-section px-4 py-2.5 text-label text-ink-tertiary`}>
                <span>Action</span>
                <span>Agent</span>
                <span>What happened</span>
                <span>What Warg would do</span>
              </div>
              {shadowRows.map((r) => (
                <div key={r.cue} className={cn(cols, "status-badge border-t border-border px-4 py-2.5 text-small", has(r.cue) && !r.same && "bg-accent-soft/50")}>
                  <span className="text-ink">{r.action}</span>
                  <span className="text-ink-secondary">{r.agent}</span>
                  <span className="text-ink-secondary">{r.happened}</span>
                  {has(r.cue) ? <span className={r.same ? "text-ink-secondary" : "font-medium text-accent"}>{r.warg}</span> : <span className={has("run") ? "shimmer" : "text-ink-tertiary"}>Replaying</span>}
                </div>
              ))}
            </div>
            <div data-camera-target="totals" className="grid grid-cols-4 gap-3">
              {tiles.map((t) => (
                <div key={t.label} className="rounded-card border border-border bg-panel p-3.5">
                  <p className="text-label text-ink-tertiary">{t.label}</p>
                  <p className="tabular mt-1 text-title font-medium text-ink">
                    <NumberFlow value={totals ? t.value : 0} />
                  </p>
                </div>
              ))}
            </div>
            <div>
              {isLive ? (
                <div className="result-in flex items-center gap-2 rounded-card border border-approved-border bg-approved-tint px-4 py-3 text-small text-ink">
                  <CheckCircle2 className="size-4 text-approved" aria-hidden />
                  <span className="result-sweep rounded-full px-1">{c.live}</span>
                </div>
              ) : (
                <Reveal show={totals} variant="fade">
                  <div className="flex justify-end">
                    <span data-pointer-target="on" {...live(() => act("pointer.click"))} className="rounded-control bg-primary px-3.5 py-1.5 text-small font-medium text-primary-ink data-[pointer-hover=true]:bg-primary-hover">
                      {c.turnOn}
                    </span>
                  </div>
                </Reveal>
              )}
            </div>
          </div>
        </AppWindow>
        <ScriptedPointer rootRef={ref} target={!visitor && has("pointer.move") ? "on" : null} pressed={has("pointer.click")} leaving={has("pointer.leave")} label={who.first} tone={who.tone} />
      </Camera>
    </MockupFrame>
  );
}
