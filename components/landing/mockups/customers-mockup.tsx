"use client";

import { Mail, Send } from "lucide-react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { labels } from "@/content/landing";
import { CUSTOMER_REPLY, customerLedger as l, customerSent, customerSummary, customerTimeline, people } from "@/lib/mock/landing";
import { Camera } from "../motion/camera";
import { AppWindow, live, MockupFrame, Reveal, StepLine, stepState, Typewriter } from "../motion/primitives";
import { ScriptedPointer } from "../motion/scripted-pointer";
import { useCueTimeline } from "../motion/use-cue-timeline";
import { customerCues } from "../scripts";
import { FEATURE_FRAME, windowPlace, type Side } from "./frame";

const VENDOR_LOGO: Record<string, string> = { "Intercom Fin": "Intercom", Sierra: "Sierra", Decagon: "Decagon" };
const who = people.marcus;

/**
 * Feature 4, Every customer, every promise. One history across three vendors' agents; the promise slips, Warg
 * checks Shopify and routes it to Marcus, and Marcus writes to Dana. His update lands at the top of her history.
 */
export function CustomersMockup({ side }: { side: Side }) {
  const { ref, has, act, visitor } = useCueTimeline(customerCues, { trigger: "in-view" });
  const zoomed = !visitor && has("camera.in") && !has("camera.out");
  const overdue = has("overdue");
  const sent = has("sent");
  const composing = has("compose") && !sent;

  return (
    <MockupFrame rootRef={ref} {...FEATURE_FRAME} focus={{ x: 470, y: 40 }} label={labels.customers}>
      <Camera focus={zoomed ? "ledger" : null} scale={1.22}>
        <AppWindow title="Warg" dark style={windowPlace(side)}>
          <div className="flex h-12 items-center gap-2.5 border-b border-border px-5">
            <Avatar name="Dana Whitfield" size={20} />
            <span className="text-heading font-medium text-ink">Dana Whitfield</span>
            <span className="h-4 w-px bg-border" aria-hidden />
            <span className="text-heading text-ink-secondary">Customers</span>
          </div>
          <div className="grid grid-cols-4 divide-x divide-border border-b border-border">
            {customerSummary.map((c) => (
              <div key={c.label} className="px-5 py-3">
                <p className="text-label text-ink-tertiary">{c.label}</p>
                <p className="tabular mt-0.5 text-small font-medium text-ink">{c.label === "Open promises" && sent ? "1, update sent" : c.value}</p>
              </div>
            ))}
          </div>
          <div className="grid h-[calc(100%-6.75rem)] grid-cols-[55fr_45fr]">
            <section className="border-r border-border p-5">
              <p className="mb-4 text-label text-ink-tertiary">History, every agent and channel</p>
              <ol className="flex flex-col gap-5">
                {/* Marcus's update arrives at the top. Its row is always there, so nothing below jumps. */}
                <li>
                  <Reveal show={sent} variant="result">
                    <div className="flex gap-3 rounded-card bg-approved-tint/60 p-2 -m-2">
                      <Avatar name={customerSent.by} size={24} />
                      <div className="min-w-0 flex-1">
                        <p className="text-label text-ink-tertiary">
                          {customerSent.date} · {customerSent.channel} · {customerSent.by}
                        </p>
                        <p className="mt-0.5 text-small text-ink">{customerSent.text}</p>
                      </div>
                    </div>
                  </Reveal>
                </li>
                {customerTimeline.map((e) => (
                  <li key={e.cue}>
                    <Reveal show={has(e.cue)} variant="row">
                      <div className="flex gap-3">
                        <BrandLogo name={VENDOR_LOGO[e.vendor] ?? e.vendor} size={24} />
                        <div className="min-w-0 flex-1">
                          <p className="text-label text-ink-tertiary">
                            {e.date} · {e.channel} · {e.vendor}
                          </p>
                          <p className="mt-0.5 text-small text-ink">
                            {"promise" in e ? <span className="underline decoration-ink-tertiary decoration-dotted underline-offset-3">{e.text}</span> : e.text}
                          </p>
                        </div>
                      </div>
                    </Reveal>
                  </li>
                ))}
              </ol>
            </section>
            <section className="flex flex-col gap-3 py-5 pl-5 pr-10">
              <p className="text-label text-ink-tertiary">Promises</p>
              <Reveal show={has("ledger")} variant="row">
                <div data-camera-target="ledger" className="rounded-card border border-border bg-panel p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-small text-ink">{l.promise}</p>
                    <Badge tone={sent ? "approved" : overdue ? "rejected" : "waiting"} className="status-badge shrink-0">
                      {sent ? "Update sent" : overdue ? "Overdue" : "Due"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-label text-ink-secondary">{l.madeBy}</p>
                  <div className="mt-3 border-t border-border pt-3">
                    <StepLine state={stepState(overdue, has("checked"))} running={l.checking} verb="Checked" object={l.checkedObject} detail={l.checkedDetail} duration={l.checkedDuration} />
                  </div>
                </div>
              </Reveal>
              <Reveal show={has("routed")} variant="result">
                <div className="rounded-card border border-border bg-section p-4">
                  <div className="flex gap-3">
                    <Avatar name={who.name} size={24} />
                    <p className="text-small text-ink">{l.routed}</p>
                  </div>
                  {!has("compose") && (
                    <div className="mt-3 flex justify-end">
                      <span data-pointer-target="reply" {...live(() => act("pointer.click"))} className="flex items-center gap-1.5 rounded-control bg-primary px-3 py-1.5 text-small font-medium text-primary-ink data-[pointer-hover=true]:bg-primary-hover">
                        <Mail className="size-3.5" aria-hidden />
                        Reply to Dana
                      </span>
                    </div>
                  )}
                  {has("compose") && (
                    <div className="result-in mt-3 rounded-control border border-accent bg-panel p-2.5">
                      <p className="min-h-10 text-small text-ink">
                        <Typewriter text={CUSTOMER_REPLY} state={sent || has("pointer.move2") ? "done" : has("type") ? "typing" : "idle"} />
                      </p>
                      <div className="mt-2 flex justify-end">
                        {composing ? (
                          <span data-pointer-target="send" {...live(() => act("pointer.click2"))} className="flex items-center gap-1.5 rounded-control bg-primary px-3 py-1 text-small font-medium text-primary-ink data-[pointer-hover=true]:bg-primary-hover">
                            <Send className="size-3.5" aria-hidden />
                            Send
                          </span>
                        ) : (
                          <span className="text-label text-approved">Sent to Dana</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </Reveal>
            </section>
          </div>
        </AppWindow>
        <ScriptedPointer
          rootRef={ref}
          target={visitor ? null : has("pointer.move2") ? "send" : has("pointer.move") ? "reply" : null}
          pressed={has("pointer.click2") || (has("pointer.click") && !has("pointer.move2"))}
          leaving={has("pointer.leave")}
          label={who.first}
          tone={who.tone}
        />
      </Camera>
    </MockupFrame>
  );
}
