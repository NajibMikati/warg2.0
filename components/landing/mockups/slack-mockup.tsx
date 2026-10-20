"use client";

import { AtSign, Bell, ChevronDown, Hash, Headphones, Info, MessageSquare, Plus, SendHorizontal, Star, Zap } from "lucide-react";
import { WargMark } from "@/components/brand/warg-mark";
import { Avatar } from "@/components/ui/avatar";
import { labels } from "@/content/landing";
import { cn } from "@/lib/cn";
import { people, SDK_CALL, SDK_RESULT_LINES, slackEarlier, slackMessage as m, terminalTitle } from "@/lib/mock/landing";
import { Camera } from "../motion/camera";
import { MockupFrame, Reveal, Typewriter } from "../motion/primitives";
import { ScriptedPointer } from "../motion/scripted-pointer";
import { useCueTimeline } from "../motion/use-cue-timeline";
import { slackApiCues } from "../scripts";
import { FEATURE_FRAME, type Side } from "./frame";

const RESULT_CUES = ["result1", "result2", "result3", "result4"] as const;
const who = people.maya;
const CHANNELS = ["general", "support", "support-approvals", "finance-ops", "returns"];
const DMS = ["Maya Chen", "Marcus Chen", "Daniel Okafor"];

/** A macOS window's close, minimize and zoom buttons. */
function Lights() {
  return (
    <span className="flex gap-1.5" aria-hidden>
      <i className="size-2.5 rounded-full" style={{ background: "var(--mac-close)" }} />
      <i className="size-2.5 rounded-full" style={{ background: "var(--mac-min)" }} />
      <i className="size-2.5 rounded-full" style={{ background: "var(--mac-max)" }} />
    </span>
  );
}

/** Warg's bot avatar as Slack shows apps: a rounded square. */
function BotAvatar({ size = 36 }: { size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-[6px] border" style={{ width: size, height: size, borderColor: "var(--slack-border)", background: "var(--slack-bg)" }}>
      <WargMark size={Math.round(size * 0.42)} />
    </span>
  );
}

/**
 * Feature: In Slack and in your code. Slack's own screen, drawn in Slack's colors: Warg posts a refund that needs a
 * person into #support-approvals, the camera moves in, Maya approves from the message, Warg confirms in the thread.
 * Then a terminal: an in-house agent asks Warg before acting.
 */
export function SlackMockup({ side }: { side: Side }) {
  const { ref, has } = useCueTimeline(slackApiCues, { trigger: "in-view" });
  const focus = has("camera.out") ? null : has("camera.terminal") ? "terminal" : has("camera.slack") ? "slack" : null;
  const approved = has("approved");
  const slackInk = { color: "var(--slack-ink)" };
  const muted = { color: "var(--slack-muted)" };

  return (
    <MockupFrame rootRef={ref} {...FEATURE_FRAME} focus={{ x: 40, y: 40 }} label={labels.slack}>
      <Camera focus={focus} scale={1.24}>
        {/* Slack */}
        <div className="absolute overflow-hidden rounded-[10px]" style={{ left: side === "left" ? 24 : 48, top: 48, width: 790, height: 560, boxShadow: "var(--window-shadow-dark)", background: "var(--slack-bg)" }}>
          <div className="flex h-8 items-center px-3" style={{ background: "var(--slack-aubergine-top)" }}>
            <Lights />
            <span className="mx-auto flex h-5 w-72 items-center justify-center rounded-[5px] text-[11px]" style={{ background: "rgb(255 255 255 / 0.12)", color: "rgb(255 255 255 / 0.8)" }}>
              Search Fieldstone
            </span>
          </div>
          <div className="grid h-[calc(100%-2rem)] grid-cols-[200px_1fr]">
            {/* Sidebar */}
            <aside className="flex flex-col gap-0.5 px-2 py-3 text-[13px]" style={{ background: "var(--slack-aubergine)", color: "rgb(255 255 255 / 0.72)" }}>
              <p className="mb-2 flex items-center gap-1 px-2 text-[15px] font-bold text-white">
                Fieldstone <ChevronDown className="size-3.5" aria-hidden />
              </p>
              <p className="flex items-center gap-2 rounded-[6px] px-2 py-1">
                <MessageSquare className="size-3.5" aria-hidden /> Threads
              </p>
              <p className="flex items-center gap-2 rounded-[6px] px-2 py-1">
                <AtSign className="size-3.5" aria-hidden /> Mentions
              </p>
              <p className="mt-3 px-2 pb-1 text-[12px]">Channels</p>
              {CHANNELS.map((c) => {
                const active = c === "support-approvals";
                return (
                  <p key={c} className={cn("flex items-center gap-2 rounded-[6px] px-2 py-1", active && "font-semibold text-white")} style={active ? { background: "var(--slack-active)" } : undefined}>
                    <Hash className="size-3.5" aria-hidden /> {c}
                  </p>
                );
              })}
              <p className="mt-3 px-2 pb-1 text-[12px]">Direct messages</p>
              {DMS.map((d) => (
                <p key={d} className="flex items-center gap-2 rounded-[6px] px-2 py-1">
                  <Avatar name={d} size={16} /> {d}
                </p>
              ))}
              <p className="mt-3 px-2 pb-1 text-[12px]">Apps</p>
              <p className="flex items-center gap-2 rounded-[6px] px-2 py-1">
                <WargMark size={9} /> Warg
              </p>
            </aside>

            {/* Channel */}
            <section className="flex min-h-0 flex-col" style={slackInk}>
              <header className="flex items-center justify-between border-b px-4 py-2.5" style={{ borderColor: "var(--slack-border)" }}>
                <div>
                  <p className="flex items-center gap-1.5 text-[15px] font-bold">
                    <Hash className="size-4" aria-hidden /> support-approvals
                    <Star className="size-3.5" style={{ color: "var(--mac-min)", fill: "var(--mac-min)" }} aria-hidden />
                  </p>
                  <p className="mt-0.5 text-[12px]" style={muted}>
                    Every refund and credit over a limit, posted by Warg
                  </p>
                </div>
                <span className="flex items-center gap-3" style={muted}>
                  <Headphones className="size-4" aria-hidden />
                  <Bell className="size-4" aria-hidden />
                  <Info className="size-4" aria-hidden />
                </span>
              </header>

              <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden px-4 pb-3 pt-3">
                <div className="flex items-center gap-3 text-[11px] font-semibold" style={muted}>
                  <span className="h-px flex-1" style={{ background: "var(--slack-border)" }} />
                  Today
                  <span className="h-px flex-1" style={{ background: "var(--slack-border)" }} />
                </div>
                <div className="flex gap-2.5">
                  <BotAvatar />
                  <div className="min-w-0 text-[14px]">
                    <p>
                      <b className="font-bold">Warg</b> <span className="rounded-[3px] px-1 text-[10px] font-semibold" style={{ background: "var(--slack-border)", ...muted }}>APP</span>{" "}
                      <span className="text-[12px]" style={muted}>{slackEarlier.time}</span>
                    </p>
                    <p className="mt-0.5">{slackEarlier.text}</p>
                  </div>
                </div>

                {/* The new request, posted by Warg while you watch. */}
                <Reveal show={has("msg")} variant="row">
                  <div data-camera-target="slack" className="-mx-2 flex gap-2.5 rounded-[8px] px-2 py-1.5" style={{ background: approved ? undefined : "var(--slack-mention)" }}>
                    <BotAvatar />
                    <div className="min-w-0 flex-1 text-[14px]">
                      <p>
                        <b className="font-bold">Warg</b> <span className="rounded-[3px] px-1 text-[10px] font-semibold" style={{ background: "var(--slack-border)", ...muted }}>APP</span>{" "}
                        <span className="text-[12px]" style={muted}>2:24 PM</span>
                      </p>
                      <p className="mt-0.5">
                        <span className="rounded-[3px] px-0.5 font-medium" style={{ background: "rgb(29 155 209 / 0.1)", color: "var(--slack-active)" }}>
                          @Maya
                        </span>{" "}
                        {m.lead} <b className="font-bold">{m.amount}</b> {m.rest}
                      </p>
                      <div className="mt-2 rounded-[6px] border-l-4 py-1 pl-3 text-[13px]" style={{ borderColor: "var(--slack-border)" }}>
                        <p style={muted}>Policy</p>
                        <p>Refunds over limit, version 4</p>
                      </div>
                      {approved ? (
                        <div className="result-in mt-2">
                          <p className="text-[13px] font-semibold" style={{ color: "var(--slack-green)" }}>
                            ✓ {m.approved}
                          </p>
                          <Reveal show={has("reply")} variant="row" className="mt-1.5">
                            <p className="flex items-center gap-1.5 text-[13px]">
                              <Avatar name={who.name} size={16} />
                              <span className="font-semibold" style={{ color: "var(--slack-active)" }}>
                                {m.replies}
                              </span>
                              <span style={muted}>{m.threadReply}</span>
                            </p>
                          </Reveal>
                        </div>
                      ) : (
                        <div className="mt-2 flex gap-2">
                          <span data-pointer-target="approve" className="rounded-[4px] px-3 py-1 text-[13px] font-bold text-white data-[pointer-hover=true]:brightness-90" style={{ background: "var(--slack-green)" }}>
                            Approve
                          </span>
                          <span className="rounded-[4px] border px-3 py-1 text-[13px] font-bold" style={{ borderColor: "var(--slack-border)" }}>
                            Change
                          </span>
                          <span className="rounded-[4px] border px-3 py-1 text-[13px] font-bold" style={{ borderColor: "var(--slack-border)" }}>
                            Deny
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </Reveal>
              </div>

              {/* Composer */}
              <div className="mx-4 mb-3 overflow-hidden rounded-[8px] border" style={{ borderColor: "var(--slack-border)" }}>
                <p className="px-3 py-2.5 text-[13px]" style={muted}>
                  Message #support-approvals
                </p>
                <div className="flex items-center justify-between px-2 py-1.5" style={{ background: "rgb(0 0 0 / 0.03)" }}>
                  <span className="flex items-center gap-2" style={muted}>
                    <Plus className="size-4" aria-hidden />
                    <Zap className="size-4" aria-hidden />
                  </span>
                  <SendHorizontal className="size-4" style={muted} aria-hidden />
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Terminal, overlapping the lower right like a second app */}
        <div className="absolute overflow-hidden rounded-[10px] border border-border bg-panel" style={{ left: side === "left" ? 360 : 420, top: 486, width: 440, height: 210, boxShadow: "var(--window-shadow-dark)" }}>
          <div className="relative flex h-7 items-center border-b border-border bg-section px-3">
            <Lights />
            <span className="absolute inset-x-0 text-center text-[11px] text-ink-secondary">{terminalTitle}</span>
          </div>
          <div data-camera-target="terminal" className="h-full p-3.5 font-mono text-label leading-5 text-ink">
            <p className="break-all">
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
        </div>

        <ScriptedPointer rootRef={ref} target={has("pointer.move") ? "approve" : null} pressed={has("pointer.click")} leaving={has("pointer.leave")} label={who.first} tone={who.tone} />
      </Camera>
    </MockupFrame>
  );
}
