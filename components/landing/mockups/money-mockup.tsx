"use client";

import NumberFlow from "@number-flow/react";
import { ArrowLeft, CheckCircle2, Undo2 } from "lucide-react";
import { labels } from "@/content/landing";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/format";
import { moneyAlert, moneyCase, moneyRows, people } from "@/lib/mock/landing";
import { Camera } from "../motion/camera";
import { AppWindow, live, MockupFrame, Reveal, StepLine, stepState } from "../motion/primitives";
import { ScriptedPointer } from "../motion/scripted-pointer";
import { useCueTimeline } from "../motion/use-cue-timeline";
import { moneyCues } from "../scripts";
import { FEATURE_FRAME, windowPlace, type Side } from "./frame";

const who = people.daniel;
const ROW_CUES = ["r1", "r2", "r3", "r4", "r5", "r6"] as const;

/**
 * Feature 3, Money that matches. The month's money actions match against Stripe while the count climbs, one refund
 * turns out to be paid twice, and Daniel opens the case and reverses the second charge.
 */
export function MoneyMockup({ side, moneyActions }: { side: Side; moneyActions: number }) {
  const { ref, has, act, visitor } = useCueTimeline(moneyCues, { trigger: "in-view" });
  const focus = visitor ? null : has("camera.out2") ? null : has("camera.case") ? "case" : has("camera.in") && !has("camera.out") ? "duplicate" : null;
  const matchedRows = ROW_CUES.filter((c) => has(c)).length;
  // The count climbs with the rows and lands on the month's total when matching is done.
  const count = has("done") ? moneyActions : Math.round((moneyActions * 0.94 * matchedRows) / ROW_CUES.length);
  const caseOpen = has("case");
  const reversed = has("reversed");
  const cols = "grid grid-cols-[1fr_1fr_.8fr_1.4fr_1fr] items-center gap-3";

  return (
    <MockupFrame rootRef={ref} {...FEATURE_FRAME} focus={{ x: 360, y: 40 }} label={labels.money}>
      <Camera focus={focus} scale={1.22}>
        <AppWindow title="Warg" dark style={windowPlace(side)}>
          <div className="flex h-full flex-col py-5 pl-6 pr-12">
            <div className="mb-4 flex items-center justify-between gap-6">
              <p className="flex items-center gap-2 text-heading font-medium text-ink">
                {caseOpen && <ArrowLeft className="size-4 text-ink-tertiary" aria-hidden />}
                Money <span className="text-ink-tertiary">/</span> {caseOpen ? "Case" : "October"}
              </p>
              <span className="flex items-center gap-3">
                <span className="tabular text-small text-ink-secondary">
                  <NumberFlow value={count} className="text-ink" /> matched
                </span>
                <StepLine state={stepState(has("start"), has("done"))} running="Matching October refunds" verb="Matched" object="October refunds" detail={moneyAlert.attention} />
              </span>
            </div>

            {/* The table and the case share one place: opening the case swaps the view in one frame. */}
            {!caseOpen ? (
              <>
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
                      <div key={row.cue} data-camera-target={"problem" in row ? "duplicate" : undefined} className={cn(cols, "status-badge border-t border-border px-4 py-3 text-small", bad && "bg-rejected-tint")}>
                        <span className="text-ink">{row.kind}</span>
                        <span className="text-ink-secondary">{row.agent}</span>
                        <span className={cn("tabular text-right font-mono", bad ? "text-rejected" : matched ? "text-approved" : "text-ink")}>{formatMoney(row.amount)}</span>
                        <span className="truncate pl-4 font-mono text-label text-ink-secondary">{row.ref}</span>
                        {matched ? <span className={bad ? "text-rejected" : "text-ink"}>{"problem" in row ? row.problem : "Matched"}</span> : <span className={has("start") ? "shimmer" : "text-ink-tertiary"}>Matching</span>}
                      </div>
                    );
                  })}
                </div>
                <Reveal show={has("alert")} variant="result" className="mt-4">
                  <div className="flex items-start justify-between gap-6 rounded-card border border-rejected-border bg-panel p-4">
                    <p className="max-w-110 text-small text-ink">{moneyAlert.text}</p>
                    <span data-pointer-target="open" {...live(() => act("pointer.click"))} className="reveal-late shrink-0 rounded-control bg-primary px-3 py-1.5 text-small font-medium text-primary-ink data-[pointer-hover=true]:bg-primary-hover">
                      {moneyAlert.open}
                    </span>
                  </div>
                </Reveal>
              </>
            ) : (
              <div data-camera-target="case" className="flex flex-col gap-3">
                <p className="text-body font-medium text-ink">{moneyCase.title}</p>
                <div className="grid grid-cols-2 gap-3">
                  {moneyCase.charges.map((c, i) => {
                    const gone = i === 1 && reversed;
                    return (
                      <div key={c.id} className={cn("status-badge rounded-card border p-4", gone ? "border-approved-border bg-approved-tint" : i === 1 ? "border-rejected-border" : "border-border")}>
                        <p className="flex items-center justify-between font-mono text-small">
                          <span className="text-ink">{c.id}</span>
                          <span className="text-ink-tertiary">{c.time}</span>
                        </p>
                        <p className={cn("tabular mt-2 text-title font-medium", gone ? "text-ink-tertiary line-through" : "text-ink")}>{formatMoney(c.amount)}</p>
                        <p className="mt-1 text-label text-ink-secondary">
                          {c.by} · {c.note}
                        </p>
                      </div>
                    );
                  })}
                </div>
                <ol className="mt-1 flex flex-col gap-2 border-l border-border pl-4">
                  {moneyCase.timeline.map((e) => (
                    <li key={e.time} className="text-small">
                      <span className="tabular mr-2 font-mono text-label text-ink-tertiary">{e.time}</span>
                      <span className="text-ink-secondary">{e.text}</span>
                    </li>
                  ))}
                  <li>
                    <Reveal show={reversed} variant="row">
                      <p className="text-small">
                        <span className="tabular mr-2 font-mono text-label text-ink-tertiary">{moneyCase.timelineDone.time}</span>
                        <span className="text-ink">{moneyCase.timelineDone.text}</span>
                      </p>
                    </Reveal>
                  </li>
                </ol>
                {reversed ? (
                  <div className="result-in flex items-start gap-2.5 rounded-card border border-approved-border bg-approved-tint p-4">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-approved" aria-hidden />
                    <div>
                      <p className="result-sweep rounded-full px-1 text-small font-medium text-ink">{moneyCase.reversed}</p>
                      <p className="mt-0.5 px-1 text-label text-ink-secondary">{moneyCase.recorded}</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-end">
                    <span data-pointer-target="reverse" {...live(() => act("pointer.click2"))} className="flex items-center gap-1.5 rounded-control bg-primary px-3 py-1.5 text-small font-medium text-primary-ink data-[pointer-hover=true]:bg-primary-hover">
                      <Undo2 className="size-3.5" aria-hidden />
                      {moneyCase.reverse}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </AppWindow>
        <ScriptedPointer
          rootRef={ref}
          target={visitor ? null : has("pointer.move2") ? "reverse" : has("pointer.move") ? "open" : null}
          pressed={has("pointer.click2") || (has("pointer.click") && !has("pointer.move2"))}
          leaving={has("pointer.leave")}
          label={who.first}
          tone={who.tone}
        />
      </Camera>
    </MockupFrame>
  );
}
