"use client";

import NumberFlow from "@number-flow/react";
import { Check, ChevronDown, CircleCheck, FileText } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { WargMark } from "@/components/brand/warg-mark";
import { labels } from "@/content/landing";
import { cn } from "@/lib/cn";
import { CODE_CARD_BADGE, CODE_CARD_RESULT, CODE_CARD_TEXT, readOnlySetup as r, VENDORS } from "@/lib/mock/landing";
import { Panel } from "../motion/panel";
import { Reveal, Typewriter } from "../motion/primitives";
import { useCueTimeline } from "../motion/use-cue-timeline";
import { useReducedMotion } from "../motion/use-reduced-motion";
import { codeCardCues, readOnlyCardCues, VENDOR_CYCLE_MS } from "../scripts";

/** A small app window that sits on its card's painted panel, bleeding off the bottom like the feature windows. */
function MiniWindow({ title, className, children }: { title: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("absolute left-6 right-6 top-8 overflow-hidden rounded-[10px] border border-border bg-panel text-ink", className)} style={{ boxShadow: "var(--window-shadow-light)" }}>
      <div className="relative flex h-7 items-center border-b border-border bg-section px-2.5">
        <span className="flex gap-1" aria-hidden>
          <i className="size-2 rounded-full bg-border-strong" />
          <i className="size-2 rounded-full bg-border-strong" />
          <i className="size-2 rounded-full bg-border-strong" />
        </span>
        <span className="absolute inset-x-0 text-center text-label text-ink-secondary">{title}</span>
      </div>
      {children}
    </div>
  );
}

function Visual({ label, tone, rootRef, children }: { label: string; tone: "stone" | "mist" | "ink"; rootRef: React.RefObject<HTMLDivElement | null>; children: React.ReactNode }) {
  return (
    <div role="img" aria-label={label} className="absolute inset-0">
      <Panel tone={tone} className="size-full">
        <div ref={rootRef} inert aria-hidden className="relative size-full select-none">
          {children}
        </div>
      </Panel>
    </div>
  );
}

const CONNECT = ["c1", "c2", "c3", "c4"] as const;

/** Start read-only: four systems connect one by one, 90 days are read, and the first report is ready. */
export function ReadOnlyVisual() {
  const { ref, has } = useCueTimeline(readOnlyCardCues, { trigger: "in-view" });
  const reading = has("read") && !has("read.done");
  return (
    <Visual label={labels.readOnly} tone="stone" rootRef={ref}>
      <MiniWindow title="Warg setup" className="bottom-0">
        <ul className="divide-y divide-border">
          {r.systems.map((s, i) => {
            const on = has(CONNECT[i]!);
            return (
              <li key={s.name} className="flex items-center gap-3 px-4 py-2.5 text-small">
                <BrandLogo name={s.name} size={20} />
                <span className="flex-1 text-ink">{s.name}</span>
                <span className="text-label text-ink-tertiary">{s.kind}</span>
                <span className={cn("status-badge flex w-24 items-center justify-center gap-1 rounded-full px-2 py-0.5 text-label", on ? "bg-approved-tint text-approved" : "bg-section text-ink-secondary")}>
                  {on && <Check className="size-3" aria-hidden />}
                  {on ? "Connected" : "Connect"}
                </span>
              </li>
            );
          })}
        </ul>
        <div className="border-t border-border px-4 py-3">
          <p className="flex items-center justify-between text-small">
            <span className={reading ? "shimmer" : "text-ink"}>{has("read.done") ? "Read 90 days of refunds" : r.days}</span>
            <span className="tabular text-ink-secondary">
              <NumberFlow value={has("read.done") ? r.readCount : has("read") ? Math.round(r.readCount * 0.62) : 0} /> actions
            </span>
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-section">
            <span className="block h-full origin-left rounded-full bg-accent" style={{ transform: `scaleX(${has("read.done") ? 1 : has("read") ? 0.62 : 0})`, transition: reading ? "transform 1400ms linear" : "transform 300ms ease-out" }} />
          </div>
        </div>
        <Reveal show={has("ready")} variant="result">
          <div className="m-3 mt-0 rounded-card border border-border bg-section p-3">
            <p className="flex items-center gap-1.5 text-small font-medium text-ink">
              <FileText className="size-3.5 text-ink-secondary" aria-hidden />
              Your first report is ready
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {r.report.map((x) => (
                <div key={x.label}>
                  <p className="tabular text-body font-medium text-ink">{x.value}</p>
                  <p className="text-label text-ink-tertiary">{x.label}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </MiniWindow>
    </Visual>
  );
}

const VENDOR_LOGO: Record<string, string | undefined> = { Decagon: "Decagon", Sierra: "Sierra", "Intercom Fin": "Intercom", "Zendesk AI": "Zendesk" };

/** Works with every vendor: like a model picker, the selection moves every two seconds while it is on screen. */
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
    const io = new IntersectionObserver(
      ([e]) => {
        visible = !!e && e.intersectionRatio >= 0.4;
        tick();
      },
      { threshold: [0, 0.4] },
    );
    io.observe(el);
    document.addEventListener("visibilitychange", tick);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", tick);
      window.clearTimeout(t);
    };
  }, [reduced]);

  return (
    <Visual label={labels.vendors} tone="mist" rootRef={ref}>
      <div className="absolute inset-x-6 top-8">
        <div className="rounded-[10px] border border-border bg-panel p-3 text-ink" style={{ boxShadow: "var(--window-shadow-light)" }}>
          <p className="text-small text-ink-tertiary">Route every agent through Warg</p>
          <div className="mt-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5 rounded-full bg-section px-2.5 py-1 text-label text-ink">
              <WargMark size={10} />
              Policy check
            </span>
            <span className="flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-label text-ink">
              {VENDORS[i]}
              <ChevronDown className="size-3" aria-hidden />
            </span>
          </div>
        </div>
        <div className="ml-auto mt-1.5 w-64 rounded-[10px] border border-border bg-panel p-1.5 shadow-menu">
          <p className="px-2 pb-1 pt-1 text-label text-ink-tertiary">Agents from</p>
          {VENDORS.map((v, n) => (
            <div key={v} className={cn("flex h-9 items-center gap-2.5 rounded-control px-2 text-small", n === i ? "bg-selected text-ink" : "text-ink-secondary")}>
              {VENDOR_LOGO[v] ? <BrandLogo name={VENDOR_LOGO[v]} size={16} /> : <span className="flex size-4 items-center justify-center rounded-tiny border border-border text-[9px]">{"{}"}</span>}
              <span className="flex-1">{v}</span>
              {n === i && <Check className="size-4 text-ink" aria-hidden />}
            </div>
          ))}
        </div>
      </div>
    </Visual>
  );
}

const RESULTS = ["result1", "result2", "result3"] as const;

/** One call from your code: the check is typed into the agent's code, Warg answers, and the action is held. */
export function CodeVisual() {
  const { ref, has } = useCueTimeline(codeCardCues, { trigger: "in-view" });
  return (
    <Visual label={labels.code} tone="ink" rootRef={ref}>
      <MiniWindow title="returns-agent / agent.ts" className="bottom-0">
        <div className="font-mono text-label leading-6">
          <div className="grid grid-cols-[28px_1fr] px-2 pt-3">
            {[
              <span key="l1">
                <span className="text-accent">import</span> {"{ warg }"} <span className="text-accent">from</span> <span className="text-approved">&quot;@warg/sdk&quot;</span>;
              </span>,
              <span key="l2"> </span>,
              <span key="l3">
                <span className="text-accent">async function</span> refund(action) {"{"}
              </span>,
              <span key="l4" className="pl-4">
                <Typewriter text={CODE_CARD_TEXT} state={has("result1") ? "done" : has("type") ? "typing" : "idle"} />
              </span>,
              <span key="l5" className="pl-4 text-ink-tertiary">{"if (d.outcome !== \"approve\") return d;"}</span>,
              <span key="l6">{"}"}</span>,
            ].map((line, n) => (
              <div key={n} className="contents">
                <span className="select-none pr-2 text-right text-ink-tertiary">{n + 1}</span>
                <span className="truncate text-ink">{line}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 border-t border-border bg-section px-4 py-3">
            <p className="text-ink-tertiary">Response</p>
            {CODE_CARD_RESULT.map((l, n) => (
              <p key={l} className="stream-line whitespace-pre text-ink-secondary" data-shown={has(RESULTS[n]!) ? "true" : "false"}>
                {l}
              </p>
            ))}
            <Reveal show={has("badge")} variant="result" className="mt-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-waiting-tint px-2.5 py-1 font-sans text-label text-waiting">
                <CircleCheck className="size-3" aria-hidden />
                {CODE_CARD_BADGE}
              </span>
            </Reveal>
          </div>
        </div>
      </MiniWindow>
    </Visual>
  );
}
