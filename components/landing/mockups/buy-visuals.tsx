"use client";

import { Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { labels } from "@/content/landing";
import { CODE_CARD_RESULT, CODE_CARD_TEXT, readOnlySetup, VENDORS } from "@/lib/mock/landing";
import { Reveal, StepLine, stepState, Typewriter } from "../motion/primitives";
import { useCueTimeline } from "../motion/use-cue-timeline";
import { useReducedMotion } from "../motion/use-reduced-motion";
import { codeCardCues, readOnlyCardCues, VENDOR_CYCLE_MS } from "../scripts";

function Visual({ label, rootRef, children }: { label: string; rootRef: React.RefObject<HTMLDivElement | null>; children: React.ReactNode }) {
  return (
    <div role="img" aria-label={label} className="absolute inset-0">
      <div ref={rootRef} inert aria-hidden className="absolute inset-x-5 top-5 select-none">
        {children}
      </div>
    </div>
  );
}

/** Start read-only: connect two systems, read 90 days, and the first report is ready. */
export function ReadOnlyVisual() {
  const { ref, has } = useCueTimeline(readOnlyCardCues, { trigger: "in-view" });
  return (
    <Visual label={labels.readOnly} rootRef={ref}>
      <div className="rounded-card border border-border bg-panel p-4">
        <div className="flex flex-col gap-2.5">
          <StepLine state={has("intercom") ? "done" : "pending"} running="Connecting Intercom" verb="Connected" object="Intercom" />
          <StepLine state={stepState(has("stripe.run"), has("stripe.done"))} running="Connecting Stripe" verb="Connected" object="Stripe" />
          <StepLine state={stepState(has("read.run"), has("read.done"))} running={readOnlySetup.days} verb="Read" object={readOnlySetup.readCount} />
        </div>
        <Reveal show={has("ready")} variant="result" className="mt-4">
          <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
            <span className="text-small text-ink">Your report is ready</span>
            <span className="reveal-late rounded-control bg-primary px-2.5 py-1 text-label font-medium text-primary-ink">Open</span>
          </div>
        </Reveal>
      </div>
    </Visual>
  );
}

/** Works with every vendor: a picker whose selection moves every two seconds while it is on screen. */
export function VendorsVisual() {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [i, setI] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    let visible = false;
    let t: number | undefined;
    const tick = () => {
      window.clearTimeout(t);
      if (!visible || document.hidden) return;
      t = window.setTimeout(() => {
        setI((n) => (n + 1) % VENDORS.length);
        tick();
      }, VENDOR_CYCLE_MS);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = !!e && e.intersectionRatio >= 0.4;
      tick();
    }, { threshold: [0, 0.4] });
    io.observe(el);
    document.addEventListener("visibilitychange", tick);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", tick);
      window.clearTimeout(t);
    };
  }, [reduced]);

  return (
    <Visual label={labels.vendors} rootRef={ref}>
      <div className="w-64 rounded-card border border-border bg-panel p-1.5 shadow-menu">
        {VENDORS.map((v, n) => (
          <div key={v} className={`flex h-8 items-center justify-between rounded-control px-2.5 text-small ${n === i ? "bg-selected text-ink" : "text-ink-secondary"}`}>
            {v}
            {n === i && <Check className="size-4 text-ink" aria-hidden />}
          </div>
        ))}
      </div>
    </Visual>
  );
}

/** One call from your code: the check is typed, and Warg's answer prints. */
export function CodeVisual() {
  const { ref, has } = useCueTimeline(codeCardCues, { trigger: "in-view" });
  return (
    <Visual label={labels.code} rootRef={ref}>
      <div className="rounded-card border border-border bg-panel p-4 font-mono text-small leading-6">
        <p className="text-ink">
          <Typewriter text={CODE_CARD_TEXT} state={has("result") ? "done" : has("type") ? "typing" : "idle"} />
        </p>
        <p className="stream-line text-accent" data-shown={has("result") ? "true" : "false"}>
          {CODE_CARD_RESULT}
        </p>
      </div>
    </Visual>
  );
}
