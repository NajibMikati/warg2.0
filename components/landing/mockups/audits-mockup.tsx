"use client";

import { Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { labels } from "@/content/landing";
import { formatCount } from "@/lib/format";
import { auditReport as r, people, reviewer, type AuditFigures } from "@/lib/mock/landing";
import { Camera } from "../motion/camera";
import { AppWindow, live, MockupFrame, Reveal } from "../motion/primitives";
import { ScriptedPointer } from "../motion/scripted-pointer";
import { useCueTimeline } from "../motion/use-cue-timeline";
import { auditsCues } from "../scripts";
import { FEATURE_FRAME, windowPlace, type Side } from "./frame";

/** Feature 6, Audits that write themselves: the month's report assembles from the checks, then a person signs it. */
export function AuditsMockup({ side, figures: n }: { side: Side; figures: AuditFigures }) {
  const { ref, has, act, visitor } = useCueTimeline(auditsCues, { trigger: "in-view" });
  const zoomed = !visitor && has("camera.in") && !has("camera.out");
  const signed = has("signed");
  const status = signed ? "Signed" : has("ready") ? "Ready to sign" : "Assembling";

  const sections = [
    { cue: "s1", title: "Money", verb: "Matched", object: `${formatCount(n.moneyActions)} money actions`, rest: `${n.duplicates} duplicate found and recovered` },
    { cue: "s2", title: "Customers", verb: "Checked", object: `${formatCount(n.customerActions)} customer actions`, rest: `${formatCount(n.promises)} promises tracked, ${n.overdue} overdue, ${r.overdueResolved}` },
    { cue: "s3", title: "Decisions", verb: `${formatCount(n.toPerson)}`, object: "sent to a person", rest: `median review ${n.medianReview}, ${n.reversed} reversed` },
    { cue: "s4", title: "Changes", verb: `${n.policyChanges}`, object: "policy changes", rest: `both approved by ${reviewer.name}` },
  ] as const;

  return (
    <MockupFrame rootRef={ref} {...FEATURE_FRAME} focus={{ x: 90, y: 300 }} label={labels.audits}>
      <Camera focus={zoomed ? "signoff" : null} scale={1.24}>
        <AppWindow title="Warg" style={windowPlace(side)}>
          <div className="h-full overflow-hidden bg-section px-10 pt-8">
            <div className="mx-auto max-w-150 rounded-card border border-border bg-panel px-8 py-7">
              <div className="flex items-center justify-between gap-4">
                <p className="text-heading font-medium text-ink">{r.title}</p>
                <Badge tone={signed ? "approved" : "neutral"} className="status-badge">
                  <span className={status === "Assembling" && has("head") ? "shimmer" : undefined}>{status}</span>
                </Badge>
              </div>
              <div className="mt-5 flex flex-col">
                {sections.map((s) => (
                  <Reveal key={s.cue} show={has(s.cue)}>
                    <div className="border-t border-border py-3">
                      <p className="text-label text-ink-tertiary">{s.title}</p>
                      <p className="mt-1 text-small">
                        <span className="text-ink">{s.verb}</span> <span className="text-ink-secondary">{s.object}</span>
                        <span className="text-ink-secondary"> · {s.rest}</span>
                      </p>
                    </div>
                  </Reveal>
                ))}
              </div>
              <Reveal show={has("ready")} className="mt-2">
                <div data-camera-target="signoff" className="flex items-end justify-between gap-6 border-t border-border pt-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-label text-ink-tertiary">Reviewed by</p>
                    <div className="mt-2 min-h-11 border-b border-border-strong pb-1">
                      {signed && (
                        <div className="result-in">
                          <p className="text-small text-ink">{r.signed}</p>
                          <p className="mt-1 flex items-center gap-1.5 text-label text-ink-secondary">
                            <Lock className="size-3" aria-hidden />
                            {r.locked}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                  {!signed && (
                    <span data-pointer-target="sign" {...live(() => act("pointer.click"))} className="reveal-late shrink-0 rounded-control bg-primary px-3.5 py-1.5 text-small font-medium text-primary-ink data-[pointer-hover=true]:bg-primary-hover">
                      Sign off
                    </span>
                  )}
                </div>
              </Reveal>
            </div>
          </div>
        </AppWindow>
        <ScriptedPointer rootRef={ref} target={!visitor && has("pointer.move") ? "sign" : null} pressed={has("pointer.click")} leaving={has("pointer.leave")} label={people.leah.first} tone={people.leah.tone} />
      </Camera>
    </MockupFrame>
  );
}
