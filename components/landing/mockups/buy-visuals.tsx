"use client";

import { Check, ChevronDown, Eye } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { WargMark } from "@/components/brand/warg-mark";
import { labels } from "@/content/landing";
import { cn } from "@/lib/cn";
import { agentSources, CODE_CARD_BADGE, CODE_CARD_RESULT, CODE_CARD_TEXT, shadowSetup as ss } from "@/lib/mock/landing";
import { Panel, type PanelTone } from "../motion/panel";
import { Reveal, StepLine, stepState, Typewriter } from "../motion/primitives";
import { useCueTimeline } from "../motion/use-cue-timeline";
import { useReducedMotion } from "../motion/use-reduced-motion";
import { codeCardCues, readOnlyCardCues, VENDOR_CYCLE_MS } from "../scripts";

/** A card's picture: a painted panel with one product piece centered on it. Plays, takes no input. */
export function Visual({ label, tone, rootRef, children }: { label: string; tone: PanelTone; rootRef: React.RefObject<HTMLDivElement | null>; children: React.ReactNode }) {
  return (
    <div role="img" aria-label={label} className="absolute inset-0">
      <Panel tone={tone} className="size-full">
        <div ref={rootRef} aria-hidden className="mockup-live relative size-full select-none">
          {children}
        </div>
      </Panel>
    </div>
  );
}

const CONNECT = ["c1", "c2", "c3"] as const;
const RESULTS = ["r1", "r2", "r3"] as const;
const RESULT_DOT = ["bg-approved-solid", "bg-waiting-solid", "bg-rejected-solid"];

/** Start in shadow: three sources connect, Warg replays 90 days without acting, and what it would decide lands. */
export function ReadOnlyVisual() {
  const { ref, has } = useCueTimeline(readOnlyCardCues, { trigger: "in-view", threshold: 0.25 });
  const running = has("run") && !has("run.done");
  return (
    <Visual label={labels.readOnly} tone="stone" rootRef={ref}>
      <div className="buy-piece p-4">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-[14px] font-medium">
            <Eye className="size-4 text-ink-secondary" aria-hidden />
            Shadow mode
          </p>
          <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] text-accent">Watching, not acting</span>
        </div>

        <p className="mt-4 text-[12px] text-ink-tertiary">{has("c3") ? "3 sources connected" : "Connecting sources"}</p>
        <div className="mt-1.5 flex items-center gap-1.5">
          {ss.rows.map((row, i) => {
            const on = has(CONNECT[i]!);
            return (
              <span key={row.name} className={cn("status-badge flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[8px] border px-1.5 py-1.5 text-[12px]", on ? "border-approved-border bg-approved-tint text-ink" : "border-border bg-section text-ink-tertiary")}>
                <BrandLogo name={row.name} size={16} />
                {row.name}
              </span>
            );
          })}
        </div>

        <div className="mt-4 border-t border-border pt-3.5">
          <StepLine state={stepState(has("run"), has("run.done"))} running={ss.running} verb={ss.verb} object={ss.object} duration="1.8s" />
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-section">
            <span className="block h-full origin-left rounded-full bg-accent" style={{ transform: `scaleX(${has("run") ? 1 : 0})`, transition: running ? "transform 1800ms linear" : "none" }} />
          </div>
        </div>

        <ul className="mt-3.5 flex flex-col gap-1">
          {ss.results.map((x, i) => (
            <li key={x.label}>
              <Reveal show={has(RESULTS[i]!)} variant="row">
                <p className="flex items-center justify-between rounded-[6px] px-1 py-1 text-[13px]">
                  <span className="flex items-center gap-2 text-ink-secondary">
                    <span aria-hidden className={cn("size-1.5 rounded-full", RESULT_DOT[i])} />
                    {x.label}
                  </span>
                  <span className="tabular font-medium text-ink">{x.value}</span>
                </p>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </Visual>
  );
}

/** Works with every vendor: a source picker whose selection moves every two seconds while it is on screen. */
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
        setI((n) => (n + 1) % agentSources.length);
        tick();
      }, VENDOR_CYCLE_MS);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        visible = !!e && e.intersectionRatio >= 0.4;
        tick();
      },
      { threshold: [0, 0.4] },
    );
    io.observe(el.closest("[data-cue-trigger]") ?? el);
    document.addEventListener("visibilitychange", tick);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", tick);
      window.clearTimeout(t);
    };
  }, [reduced]);

  const current = agentSources[i]!;
  return (
    <Visual label={labels.vendors} tone="mist" rootRef={ref}>
      <div className="buy-piece overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <span className="flex items-center gap-2 text-[13px] text-ink-secondary">
            <WargMark size={11} />
            Agent source
          </span>
          <span className="flex items-center gap-1.5 rounded-[7px] border border-border px-2 py-1 text-[13px]">
            <BrandLogo name={current.name} size={16} />
            {current.name}
            <ChevronDown className="size-3.5 text-ink-tertiary" aria-hidden />
          </span>
        </div>
        <ul className="p-1.5">
          {agentSources.map((src, n) => (
            <li key={src.name} className={cn("flex items-center gap-2.5 rounded-[8px] px-2.5 py-1.5", n === i && "bg-selected")}>
              <BrandLogo name={src.name} size={24} />
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-medium text-ink">{src.name}</span>
                <span className="block truncate text-[12px] text-ink-secondary">{src.line}</span>
              </span>
              {n === i && <Check className="size-4 shrink-0 text-ink" aria-hidden />}
            </li>
          ))}
        </ul>
      </div>
    </Visual>
  );
}

const STREAM = ["result1", "result2", "result3"] as const;

/** One call from your code: the check is typed, Warg answers, and the action waits for a person. */
export function CodeVisual() {
  const { ref, has } = useCueTimeline(codeCardCues, { trigger: "in-view", threshold: 0.25 });
  return (
    <Visual label={labels.code} tone="ink" rootRef={ref}>
      <div className="buy-piece overflow-hidden" style={{ width: "min(360px, calc(100% - 32px))" }}>
        <div className="flex items-center gap-2 border-b border-border bg-section px-3.5 py-2.5">
          <span className="flex gap-1.5" aria-hidden>
            <i className="browser__light" />
            <i className="browser__light" />
            <i className="browser__light" />
          </span>
          <span className="ml-1 font-mono text-[11px] text-ink-secondary">agent.ts</span>
        </div>
        <div className="px-4 py-3.5 font-mono text-[12px] leading-[22px]">
          <p>
            <span className="text-accent">async function</span> refund(action) {"{"}
          </p>
          <p className="pl-4">
            <Typewriter text={CODE_CARD_TEXT} state={has("result1") ? "done" : has("type") ? "typing" : "idle"} />
          </p>
          <p className="pl-4 text-ink-tertiary">{"if (d.outcome !== \"approve\") return d;"}</p>
          <p>{"}"}</p>
        </div>
        <div className="border-t border-border bg-section px-4 py-3 font-mono text-[12px] leading-5">
          {CODE_CARD_RESULT.map((l, n) => (
            <p key={l} className="stream-line whitespace-pre text-ink-secondary" data-shown={has(STREAM[n]!) ? "true" : "false"}>
              {l}
            </p>
          ))}
          <Reveal show={has("badge")} variant="result" className="mt-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-waiting-tint px-2.5 py-1 font-sans text-[12px] text-waiting">
              <span aria-hidden className="size-1.5 rounded-full bg-waiting-solid" />
              {CODE_CARD_BADGE}
            </span>
          </Reveal>
        </div>
      </div>
    </Visual>
  );
}
