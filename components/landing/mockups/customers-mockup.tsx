"use client";

import { BrandLogo } from "@/components/brand/brand-logo";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { labels } from "@/content/landing";
import { customerLedger as l, customerSummary, customerTimeline, lead } from "@/lib/mock/landing";
import { Camera } from "../motion/camera";
import { AppWindow, MockupFrame, Reveal, StepLine, stepState } from "../motion/primitives";
import { useCueTimeline } from "../motion/use-cue-timeline";
import { customerCues } from "../scripts";
import { FEATURE_FRAME, windowPlace, type Side } from "./frame";

const VENDOR_LOGO: Record<string, string> = { "Intercom Fin": "Intercom", Sierra: "Sierra", Decagon: "Decagon" };

/** Feature 4, Every customer, every promise: one history across agents, and a promise caught when it slips. */
export function CustomersMockup({ side }: { side: Side }) {
  const { ref, has } = useCueTimeline(customerCues, { trigger: "in-view" });
  const zoomed = has("camera.in") && !has("camera.out");
  const overdue = has("overdue");

  return (
    <MockupFrame rootRef={ref} {...FEATURE_FRAME} focus={{ x: 470, y: 40 }} label={labels.customers}>
      <Camera focus={zoomed ? "ledger" : null}>
        <AppWindow title="Warg" dark style={windowPlace(side)}>
          <div className="flex h-12 items-center gap-2.5 border-b border-border pl-9 pr-5">
            <Avatar name="Dana Whitfield" size={20} />
            <span className="text-heading font-medium text-ink">Dana Whitfield</span>
            <span className="h-4 w-px bg-border" aria-hidden />
            <span className="text-heading text-ink-secondary">Customers</span>
          </div>
          <div className="grid grid-cols-4 divide-x divide-border border-b border-border">
            {customerSummary.map((c) => (
              <div key={c.label} className="px-5 py-3 first:pl-9">
                <p className="text-label text-ink-tertiary">{c.label}</p>
                <p className="tabular mt-0.5 text-small font-medium text-ink">{c.value}</p>
              </div>
            ))}
          </div>
          <div className="grid h-[calc(100%-6.75rem)] grid-cols-[60fr_40fr]">
            <section className="border-r border-border py-5 pl-9 pr-5">
              <p className="mb-4 text-label text-ink-tertiary">History, every agent and channel</p>
              <ol className="flex flex-col gap-5">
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
            <section className="p-5">
              <p className="mb-4 text-label text-ink-tertiary">Promises</p>
              <Reveal show={has("ledger")} variant="row">
                <div data-camera-target="ledger" className="rounded-card border border-border bg-panel p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-small text-ink">{l.promise}</p>
                    <Badge tone={overdue ? "rejected" : "waiting"} className="status-badge shrink-0">
                      {overdue ? "Overdue" : "Due"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-label text-ink-secondary">{l.madeBy}</p>
                  <div className="mt-3 border-t border-border pt-3">
                    <StepLine state={stepState(overdue, has("checked"))} running={l.checking} verb="Checked" object={l.checkedObject} detail={l.checkedDetail} duration={l.checkedDuration} />
                  </div>
                </div>
              </Reveal>
              <Reveal show={has("routed")} variant="result" className="mt-3">
                <div className="flex gap-3 rounded-card border border-border bg-section p-4">
                  <Avatar name={lead.name} size={24} />
                  <p className="text-small text-ink">{l.routed}</p>
                </div>
              </Reveal>
            </section>
          </div>
        </AppWindow>
      </Camera>
    </MockupFrame>
  );
}
