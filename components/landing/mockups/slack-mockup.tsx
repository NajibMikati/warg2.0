"use client";

import { CheckCircle2, MessageSquare } from "lucide-react";
import { WargMark } from "@/components/brand/warg-mark";
import { labels } from "@/content/landing";
import { people, SDK_CALL, SDK_RESULT_LINES, slackEarlier, slackMessage as m, terminalTitle } from "@/lib/mock/landing";
import { Camera } from "../motion/camera";
import { AppWindow, live, MockupFrame, Reveal, Typewriter } from "../motion/primitives";
import { ScriptedPointer } from "../motion/scripted-pointer";
import { useCueTimeline } from "../motion/use-cue-timeline";
import { slackApiCues } from "../scripts";
import { FEATURE_FRAME, type Side } from "./frame";

const RESULT_CUES = ["result1", "result2", "result3", "result4"] as const;

/** Feature 5, In Slack and in your code: a refund approved from a chat thread, then an in-house agent calling Warg. */
export function SlackMockup({ side }: { side: Side }) {
  const { ref, has, act, visitor } = useCueTimeline(slackApiCues, { trigger: "in-view" });
  const focus = visitor || has("camera.out") ? null : has("camera.terminal") ? "terminal" : has("camera.slack") ? "slack" : null;
  const approved = has("approved");
  const chat = side === "left" ? { left: 84, top: 56, width: 760, height: 520 } : { left: 56, top: 56, width: 760, height: 520 };
  const term = side === "left" ? { left: 24, top: 392, width: 540, height: 260 } : { left: 336, top: 392, width: 540, height: 260 };

  return (
    <MockupFrame rootRef={ref} {...FEATURE_FRAME} focus={{ x: 40, y: 40 }} label={labels.slack}>
      <Camera focus={focus} scale={1.22}>
        <AppWindow title={m.channel} dark style={chat}>
          <div className="flex h-full flex-col">
            <div className="flex h-11 items-center border-b border-border px-5 text-small font-medium text-ink">{m.channel}</div>
            <div className="flex flex-1 flex-col gap-5 p-5">
              <div className="flex gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-control border border-border bg-panel">
                  <WargMark size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-small">
                    <b className="font-semibold text-ink">Warg</b> <span className="text-ink-tertiary">{slackEarlier.time}</span>
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-small text-ink-secondary">
                    <CheckCircle2 className="size-3.5 text-approved" aria-hidden />
                    {slackEarlier.text}
                  </p>
                </div>
              </div>
              <div data-camera-target="slack" className="flex gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-control border border-border bg-panel">
                  <WargMark size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-small">
                    <b className="font-semibold text-ink">Warg</b> <span className="text-ink-tertiary">2:24 PM</span>
                  </p>
                  <p className="mt-1 text-small text-ink">
                    {m.lead} <b className="font-semibold">{m.amount}</b> {m.rest}
                  </p>
                  {approved ? (
                    <div className="result-in mt-3">
                      <p className="flex items-center gap-1.5 text-small text-approved">
                        <CheckCircle2 className="size-4" aria-hidden />
                        <span className="result-sweep rounded-full px-1">{m.approved}</span>
                      </p>
                      <p className="mt-2 flex items-center gap-1.5 text-label text-accent">
                        <MessageSquare className="size-3.5" aria-hidden />
                        {m.replies}
                      </p>
                      <Reveal show={has("reply")} variant="row" className="mt-2">
                        <div className="flex gap-2.5 border-l-2 border-border pl-3">
                          <span className="flex size-6 shrink-0 items-center justify-center rounded-tiny border border-border bg-panel">
                            <WargMark size={11} />
                          </span>
                          <p className="text-small text-ink">
                            <b className="font-semibold">Warg</b> <span className="text-ink-tertiary">2:25 PM</span>
                            <br />
                            {m.threadReply}
                          </p>
                        </div>
                      </Reveal>
                    </div>
                  ) : (
                    <div className="mt-3 flex gap-2">
                      <span data-pointer-target="approve" {...live(() => act("pointer.click"))} className="rounded-control bg-approved-solid px-3.5 py-1.5 text-small font-medium text-on-solid data-[pointer-hover=true]:bg-approved">
                        Approve
                      </span>
                      <span className="rounded-control border border-border px-3.5 py-1.5 text-small">Change</span>
                      <span className="rounded-control border border-border px-3.5 py-1.5 text-small">Deny</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </AppWindow>

        <AppWindow title={terminalTitle} dark style={term}>
          <div data-camera-target="terminal" className="h-full bg-panel p-4 font-mono text-label leading-5 text-ink">
            <p>
              <span className="text-ink-tertiary">$ </span>
              <Typewriter text={SDK_CALL} state={has("result1") ? "done" : has("type") ? "typing" : "idle"} />
            </p>
            <div className="mt-2">
              {SDK_RESULT_LINES.map((line, i) => (
                <p key={line} className="stream-line whitespace-pre text-ink-secondary" data-shown={has(RESULT_CUES[i]!) ? "true" : "false"}>
                  {line}
                </p>
              ))}
            </div>
          </div>
        </AppWindow>

        <ScriptedPointer rootRef={ref} target={!visitor && has("pointer.move") ? "approve" : null} pressed={has("pointer.click")} leaving={has("pointer.leave")} label={people.maya.first} tone={people.maya.tone} />
      </Camera>
    </MockupFrame>
  );
}
