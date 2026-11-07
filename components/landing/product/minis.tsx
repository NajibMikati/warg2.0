"use client";

import { Check, FileText, FlaskConical, KeyRound, Lock, MessagesSquare, Wallet, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { brandFor } from "@/lib/brands";
import { WargMark } from "@/components/brand/warg-mark";
import { AgentAvatar, Avatar, Badge, Button, Checkbox, ConnectedChip, LineChart, StatusChip } from "@/components/ui";
import { ResultChip } from "@/components/audits/tables";
import { getActionType, getCustomerTimeline, getDecision, listPolicies, getAgent, getCustomer, getLimit, getPolicy, getUser, listAuditPeriods, listCommitments, listControls, listDataAccess, listReconciliations, listWaitingActions } from "@/lib/data";
import { SlackPreview } from "@/components/approvals/slack-preview";
import { RuleWarnings } from "@/components/policies/policy-insights";
import type { PolicyNode } from "@/lib/types";
import { templates as TEMPLATES } from "@/content/templates";
import { cn } from "@/lib/cn";
import { evaluate, rulesOf } from "@/lib/policy-eval";
import { formatMoney, formatPeriod, formatShortDate } from "@/lib/format";
import { LIMIT_RAISED_AT, MODEL_CHANGE } from "@/lib/mock/decisions";
import { IMPACT_PREVIEW, people, type PersonKey } from "@/lib/mock/landing";
import { docsHref } from "@/lib/seo";
import { Panel, type PanelTone } from "../motion/panel";
import { ScriptedPointer } from "../motion/scripted-pointer";
import { useCueTimeline } from "../motion/use-cue-timeline";

/*
 * The small pieces under each product page's window, built the way the landing's "Set it up once" cards are: an uneven
 * pair of cards, each with a painted panel and a piece of the app at its true size, the app's own parts and the demo
 * company's data, and the pointer doing what a person would. Each shows something no other window on the site shows,
 * in its own form: a list, a chart, a flow, a diagram. They play on a loop while on screen and take no input.
 */

/** Each run holds on its last state, fades, and starts again faded in, never a jump back to the start. */
const LOOP = { trigger: "in-view", loop: true, holdMs: 2600, fadeMs: 420 } as const;

/** One piece's loop: its steps, `every` milliseconds apart from `from`. Kept the same across renders, since a new list restarts it. */
function useLoop(ids: readonly string[], every: number, from: number) {
  const key = ids.join(",");
  const cues = useMemo(() => key.split(",").map((id, i) => ({ id, at: from + i * every })), [key, every, from]);
  return useCueTimeline(cues, LOOP);
}

/** A waiting action's line, from the demo company's queue. */
const waitingSummary = (id: string) => listWaitingActions().find((a) => a.id === id)?.summary;

/** Text typed in a character at a time while `on`, and gone again when it is not, as a person would type it. */
function useTyping(text: string, on: boolean, ms: number) {
  const [n, setN] = useState(0);
  useEffect(() => {
    // Every change of state lands on the next frame, from the same loop as the typing itself.
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!on || reduced) {
      const raf = requestAnimationFrame(() => setN(on ? text.length : 0));
      return () => cancelAnimationFrame(raf);
    }
    const start = performance.now();
    let raf = 0;
    const tick = () => {
      const next = Math.min(text.length, Math.round(((performance.now() - start) / ms) * text.length));
      setN(next);
      if (next < text.length) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, on, ms]);
  return { typed: on ? text.slice(0, n) : "", typing: on && n < text.length };
}

/** A number that runs to its new value instead of jumping, eased, as a figure being worked out. */
function useCountTo(value: number, ms = 600) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = () => {
      const t = ms > 0 ? Math.min(1, (performance.now() - start) / ms) : 1;
      const v = a + (value - a) * (1 - Math.pow(1 - t, 3));
      from.current = v;
      setShown(v);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return shown;
}

const usd = (n: number) => formatMoney(n).replace(".00", "");

/** A card: its piece, its words, and where to go next, a docs page or (with `href`) a page of the site. */
export type MiniCard = { id: string; title: string; line: string; link?: string; doc?: string; href?: string };

/** A pair of cards of one size, each piece of the app on its own painted panel, in the landing's card style. */
export function MiniGrid({ cards }: { cards: MiniCard[] }) {
  return (
    <section className="landing-section landing-container">
      <div className="setup-grid setup-grid--product">
        {cards.map((c) => {
          const m = MINIS[c.id];
          if (!m) return null;
          return (
            <article key={c.id} className="setup-card">
              <div className="setup-card__text">
                <h3 className="text-[17px] text-ink">{c.title}</h3>
                <p className="mt-1 text-[16px] leading-6 text-ink-secondary">{c.line}</p>
                {(c.href || c.doc) && (
                  <Link href={c.href ?? `${docsHref}/${c.doc}`} className="learn-link feature-text__link mt-2">
                    {c.link ?? "Learn more"} <span className="arrow">→</span>
                  </Link>
                )}
              </div>
              <Panel tone={m.tone} className="setup-card__stage">
                <m.Piece />
              </Panel>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/** The panel's contents: the app's piece in its window (or, for a diagram, on the panel itself), and the pointer over it. */
function Stage({ rootRef, leaving, children, pointer, bare }: { rootRef: React.Ref<HTMLDivElement>; leaving: boolean; children: React.ReactNode; pointer?: React.ReactNode; bare?: boolean }) {
  return (
    <div ref={rootRef} className="mini-stage absolute inset-0" data-leaving={leaving || undefined}>
      <div className={bare ? "mini-bare" : "setup-piece"} aria-hidden inert>
        {children}
      </div>
      {pointer}
    </div>
  );
}

function Pointer({ rootRef, target, pressed, leaving, who }: { rootRef: React.RefObject<HTMLDivElement | null>; target: string | null; pressed: boolean; leaving: boolean; who: PersonKey }) {
  return <ScriptedPointer rootRef={rootRef} target={target} pressed={pressed} leaving={leaving} label={people[who].first} tone={people[who].tone} />;
}

/**
 * A brand's mark in one color, in a tile the same size for every brand: its glyph, from the same source the app's logo
 * tiles use, painted in ink. So a row of brands reads as one set, as on cursor.com.
 */
function MonoIcon({ name, size = 32 }: { name: string; size?: number }) {
  const b = brandFor(name);
  const glyph = Math.round(size * 0.56);
  return (
    <span className="mini-mono" style={{ width: size, height: size }} aria-label={name} role="img">
      {b?.path ? (
        <svg viewBox="0 0 24 24" width={glyph} height={glyph} aria-hidden>
          <path d={b.path} fill="currentColor" />
        </svg>
      ) : b?.src ? (
        <span className="mini-mono__glyph" style={{ width: glyph, height: glyph, maskImage: `url(${b.src})`, WebkitMaskImage: `url(${b.src})` }} />
      ) : null}
    </span>
  );
}

/** Each wordmark's size, balanced by eye so they read alike (the same as the vendor wall's, components/landing/product/kit). */
const WORDMARK: Record<string, [w: number, h: number]> = {
  decagon: [92, 20],
  sierra: [76, 24],
  intercom: [96, 16],
  zendesk: [46, 33],
  salesforce: [81, 18],
  ada: [64, 18],
  kustomer: [92, 16],
  gorgias: [84, 22],
};

/** A vendor's wordmark in one color, at its balanced size, for the diagram on a dark panel. */
function Wordmark({ id }: { id: string }) {
  const src = `/logos/mono/${id}.png`;
  const [w, h] = WORDMARK[id] ?? [84, 20];
  return <span className="mini-wordmark" role="img" aria-label={id} style={{ width: w * 0.9, height: h * 0.9, maskImage: `url(${src})`, WebkitMaskImage: `url(${src})` }} />;
}

/** A window's title bar, as the app draws a page's header. */
function Head({ title, aside }: { title: string; aside?: React.ReactNode }) {
  return (
    <div className="flex min-h-12 items-center gap-3 border-b border-border px-5 py-2">
      <span className="min-w-0 flex-1 text-body font-medium leading-5 text-ink">{title}</span>
      {aside}
    </div>
  );
}

/* ----------------------------------------------------------------------------------------------- Approvals */

/** Nobody answers in time: the wait runs out on the first person, moves to the next, and then it is rejected and the agent told. */
function TimeoutMini() {
  const { ref, has, leaving } = useLoop(["start", "esc", "rej"], 2000, 200);
  const rows = [
    { name: "Maya Chen", title: "Support lead", on: has("start") && !has("esc"), note: has("esc") ? "No answer" : "Deciding" },
    { name: "Jonah Weiss", title: "Operations lead", on: has("esc") && !has("rej"), note: has("rej") ? "No answer" : has("esc") ? "Deciding" : "Next" },
  ];
  return (
    <Stage rootRef={ref} leaving={leaving}>
      <Head title={waitingSummary("act_8NC3T") ?? ""} aside={<span className="mini-aside"><StatusChip status={has("rej") ? "rejected" : "waiting"} /></span>} />
      <div className="flex flex-col gap-1 p-3">
        {rows.map((r) => (
          <div key={r.name} className="mini-row mini-row--timed" data-on={r.on || undefined}>
            <Avatar name={r.name} size={32} />
            <span className="min-w-0 flex-1">
              <span className="block text-body text-ink">{r.name}</span>
              <span className="block text-small text-ink-secondary">{r.title}</span>
            </span>
            <span className="text-small text-ink-secondary">{r.note}</span>
            <span className="mini-drain" aria-hidden>
              <span />
            </span>
          </div>
        ))}
        <div className="grid px-3 pt-2 text-small">
          <p className="mini-step text-ink-secondary [grid-area:1/1]" data-on={(has("esc") && !has("rej")) || undefined}>
            No answer in time, so it moved to Jonah Weiss.
          </p>
          <p className="mini-step text-rejected [grid-area:1/1]" data-on={has("rej") || undefined}>
            Nobody decided. Rejected, and the agent was told.
          </p>
        </div>
      </div>
    </Stage>
  );
}

/** A decision can be taken back for ten seconds, then it is final and on the record. */
function UndoMini() {
  // The undo window runs its full bar before it is final: "hold" only spaces the two apart.
  const { ref, has, leaving } = useLoop(["to", "click", "approved", "hold", "final", "leave"], 850, 600);
  const approved = has("approved");
  return (
    <Stage rootRef={ref} leaving={leaving} pointer={<Pointer rootRef={ref} target={has("to") && !has("click") ? "approve" : null} pressed={has("click")} leaving={has("leave") || has("approved")} who="maya" />}>
      <Head title={waitingSummary("act_4OH9C") ?? ""} aside={<span className="mini-aside"><StatusChip status={approved ? "approved" : "waiting"} /></span>} />
      <div className="flex flex-col gap-4 p-5">
        <p className="text-small text-ink-secondary">Over the support agent&apos;s limit. Customer since 2021.</p>
        {/* The buttons and the undo share one place, so the window keeps its size as one becomes the other. */}
        <div className="grid">
          <div className="mini-undo mini-swap-in [grid-area:1/1]" data-on={approved || undefined} data-run={(approved && !has("final")) || undefined} data-final={has("final") || undefined}>
            <span className="flex items-center justify-between text-small">
              <span className="text-ink">{has("final") ? "Final, and on the record" : "Approved by Maya Chen"}</span>
              <span className={cn("font-medium", has("final") ? "text-ink-tertiary" : "text-accent")}>Undo</span>
            </span>
            <span className="mini-undo__bar">
              <span />
            </span>
          </div>
          <div className="mini-swap-out flex gap-2 self-center [grid-area:1/1]" data-off={approved || undefined}>
            <Button size="sm">Reject</Button>
            <Button variant="primary" size="sm" data-pointer-target="approve">
              Approve
            </Button>
          </div>
        </div>
      </div>
    </Stage>
  );
}

/* -------------------------------------------------------------------------------------------------- Agents */

const VENDORS = ["Decagon", "Sierra", "Intercom", "Zendesk", "Salesforce", "Ada", "Kustomer", "Gorgias"];

/** Every vendor's agents reporting to Warg, a line drawn from each in turn as its action arrives. */
function VendorsMini() {
  const { ref, has, leaving } = useLoop(VENDORS.map((_, i) => `v${i}`), 700, 300);
  const lit = VENDORS.reduce((n, _, i) => (has(`v${i}`) ? i : n), -1);
  const R = 132;
  return (
    <Stage rootRef={ref} leaving={leaving} bare>
      <div className="mini-orbit">
        <svg className="mini-orbit__lines" viewBox="-180 -180 360 360" aria-hidden>
          {VENDORS.map((n, i) => {
            const a = (i / VENDORS.length) * Math.PI * 2 - Math.PI / 2;
            return <line key={n} x1={0} y1={0} x2={Math.cos(a) * R} y2={Math.sin(a) * R} data-on={i === lit || undefined} />;
          })}
          {lit >= 0 && (() => {
            const a = (lit / VENDORS.length) * Math.PI * 2 - Math.PI / 2;
            // An action travelling in from the vendor to Warg: a short bright dash along its line, keyed so each one runs anew.
            return <line key={`p${lit}`} className="mini-orbit__packet" x1={Math.cos(a) * R} y1={Math.sin(a) * R} x2={0} y2={0} pathLength={1} />;
          })()}
        </svg>
        {VENDORS.map((n, i) => {
          const a = (i / VENDORS.length) * Math.PI * 2 - Math.PI / 2;
          return (
            <span key={n} className="mini-orbit__item" data-on={i === lit || undefined} style={{ "--x": `${Math.cos(a) * R}px`, "--y": `${Math.sin(a) * R}px` } as React.CSSProperties}>
              <Wordmark id={n.toLowerCase()} />
            </span>
          );
        })}
        <span key={`c${lit}`} className="mini-orbit__center" data-hit={lit >= 0 || undefined}>
          <WargMark size={30} />
        </span>
      </div>
    </Stage>
  );
}

/** The support agent's refund limit week by week, on the agent page's own chart: raised once, then tightened when its model changed. */
function LimitChartMini() {
  const { ref, has, leaving } = useLoop(["draw", "said"], 1700, 300);
  const weeks = Array.from({ length: 11 }, (_, i) => new Date(Date.parse(`${MODEL_CHANGE.from}T12:00:00-04:00`) + i * 7 * 86_400_000));
  const limitOn = (d: Date) => (d < new Date(LIMIT_RAISED_AT) ? 300 : d < new Date(MODEL_CHANGE.at) ? MODEL_CHANGE.normal : MODEL_CHANGE.tightened);
  const firstAt = (from: string) => weeks.findIndex((d) => d >= new Date(from));
  return (
    <Stage rootRef={ref} leaving={leaving}>
      <Head title="Support agent" aside={<span className="text-small text-ink-secondary">Refund limit, weekly</span>} />
      <div className="px-5 pb-4 pt-5">
        {/* Mounted afresh as its cue fires, so the line draws in again on every run; before that it only holds the place. */}
        <div className={has("draw") ? undefined : "invisible"}>
          <LineChart
            key={has("draw") ? "on" : "off"}
            animate={has("draw")}
            preview
            label="Support agent refund limit"
            values={weeks.map(limitOn)}
            labels={weeks.map((d) => formatShortDate(d.toISOString()))}
            min={0}
            max={MODEL_CHANGE.normal}
            format={usd}
            height={170}
            markers={[
              { index: firstAt(LIMIT_RAISED_AT), label: "limit raised", tone: "accent", when: formatShortDate(LIMIT_RAISED_AT) },
              { index: firstAt(MODEL_CHANGE.at), label: `new model, tightened to ${usd(MODEL_CHANGE.tightened)}`, tone: "waiting", when: formatShortDate(MODEL_CHANGE.at) },
            ]}
          />
        </div>
        <p className="mini-step mt-3 text-small text-ink-secondary" data-on={has("said") || undefined}>
          Back to {usd(MODEL_CHANGE.normal)} after {MODEL_CHANGE.cleanNeeded} clean decisions on the new model.
        </p>
      </div>
    </Stage>
  );
}

/* ------------------------------------------------------------------------------------------------ Policies */

/** What a change to a rule would have done to the last 30 days, before it is published: today's figures, then the draft's. */
function ImpactMini() {
  const { ref, has, leaving } = useLoop(["edit", "run"], 1300, 900);
  const draft = has("run");
  const rows = IMPACT_PREVIEW.rows.map((r) => [r.label, r.published, r.draft] as const);
  const { threshold, refunds } = IMPACT_PREVIEW;
  return (
    <Stage rootRef={ref} leaving={leaving}>
      <Head title="Refunds over limit" aside={<span className="text-small text-ink-secondary">{draft ? "Draft" : "Published"}</span>} />
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-center gap-2 text-body text-ink">
          Block refunds over
          <span className="mini-value tabular" data-changed={has("edit") || undefined}>
            {formatMoney(has("edit") ? threshold.draft : threshold.published)}
          </span>
        </div>
        <p className="text-small text-ink-secondary">Impact on the last 30 days, {refunds.toLocaleString("en-US")} refunds</p>
        <ul className="flex flex-col gap-2.5">
          {rows.map(([k, now, next]) => {
            const v = draft ? next : now;
            const delta = next - now;
            return (
              <li key={k} className="flex items-center gap-3 text-small">
                <span className="w-36 shrink-0 text-ink-secondary">{k}</span>
                <span className="mini-bar">
                  <span style={{ transform: `scaleX(${v / refunds})` }} />
                </span>
                <span className="tabular w-11 text-right text-ink">{v.toLocaleString("en-US")}</span>
                <span className={cn("mini-step tabular w-10 text-right", delta > 0 ? "text-approved" : "text-ink-secondary")} data-on={draft || undefined}>
                  {delta > 0 ? `+${delta}` : delta}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </Stage>
  );
}

/** Refunds the policy is tested with, one for each thing it can do: the outcome is worked out by Warg's own policy logic. */
const TRIES = [
  { amount: 120, customer_tenure_years: 4 },
  { amount: 300, customer_tenure_years: 0.5 },
  { amount: 760, customer_tenure_years: 4 },
  { amount: 6200, customer_tenure_years: 3 },
] as const;
const OUTCOME_TONE: Record<string, string> = { approve: "approved", route: "waiting", safer: "accent", block: "rejected", block_message: "rejected" };

/** One refund tried against Refunds over limit as its amount changes, and the one outcome of four the policy gives it. */
function OutcomesMini() {
  const nodes = (getPolicy("pol_refunds")?.draftNodes ?? []) as PolicyNode[];
  const { ref, has, leaving } = useLoop(TRIES.map((_, i) => `t${i}`), 1700, 200);
  const at = TRIES.reduce((n, _, i) => (has(`t${i}`) ? i : n), 0);
  const facts = TRIES[at]!;
  const v = evaluate(nodes, { ...facts });
  // A new run starts on its first amount; only the changes within a run count up or down.
  const amount = useCountTo(facts.amount, at === 0 ? 0 : 520);
  const outcomes = [
    { key: "approve", label: "Approve" },
    ...rulesOf(nodes)
      .slice()
      .reverse()
      .map((r) => ({ key: r.outcome.outcome, label: r.outcome.outcome === "route" ? `Send to ${r.outcome.target}` : r.outcome.outcome === "safer" ? (r.outcome.target ?? "Safer version") : "Block" })),
  ];
  return (
    <Stage rootRef={ref} leaving={leaving}>
      <Head title="Refunds over limit" aside={<span className="text-small text-ink-secondary">Test the policy</span>} />
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-end justify-between gap-3">
          <span className="flex flex-col gap-0.5">
            <span className="text-small text-ink-secondary">A refund of</span>
            <span className="tabular text-[28px] leading-8 tracking-[-0.02em] text-ink">{formatMoney(Math.round(amount))}</span>
          </span>
          <span className="pb-1 text-small text-ink-secondary">Customer for {facts.customer_tenure_years < 1 ? "under a year" : `${facts.customer_tenure_years} years`}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {outcomes.map((o) => (
            <span key={o.key} className="mini-outcome" data-tone={OUTCOME_TONE[o.key]} data-on={o.key === v.outcome || undefined}>
              {o.label}
            </span>
          ))}
        </div>
        <p key={at} className="mini-rise text-small text-ink-secondary">
          {v.why[0]}
        </p>
      </div>
    </Stage>
  );
}

/* ----------------------------------------------------------------------------------------------- Customers */

/**
 * A promise in an agent's own message, picked out and tracked: Warg records it as a commitment with its date, and flags it
 * when the date passes and it has not been kept. Dana Whitfield's real history.
 */
function PromisesMini() {
  const id = "cus_7HX2Q";
  const events = getCustomerTimeline(id);
  const msg = events.find((e) => e.type === "message" && e.message);
  const promise = listCommitments().find((c) => c.customerId === id);
  const over = events.find((e) => e.type === "commitment" && e.subtype === "overdue");
  const { ref, has, leaving } = useLoop(["msg", "mark", "card", "due", "over"], 900, 300);
  if (!msg?.message || !promise) return null;
  // Sentences end at a stop followed by a capital, so "$2,000.00" stays whole.
  const sentences = msg.message.split(/(?<=[.!?])\s+(?=[A-Z])/);
  const said = sentences.find((x) => /ship by/i.test(x)) ?? sentences.at(-1)!;
  const before = sentences[sentences.indexOf(said) - 1] ?? "";
  const agent = msg.actor.kind === "agent" ? getAgent(msg.actor.agentId) : undefined;
  return (
    <Stage rootRef={ref} leaving={leaving}>
      <Head title={getCustomer(id)?.name ?? "Customer"} aside={<span className="text-small text-ink-secondary">Promises</span>} />
      <div className="flex flex-col gap-3 p-4">
        <div className="mini-rise-in flex gap-2.5" data-on={has("msg") || undefined}>
          {agent && <AgentAvatar id={agent.id} name={agent.name} size={24} />}
          <span className="min-w-0 flex-1">
            <span className="block text-label text-ink-secondary">{agent?.name}</span>
            <span className="mt-1 block rounded-card bg-section px-3 py-2 text-small leading-5 text-ink">
              {before} <mark className="mini-mark" data-on={has("mark") || undefined}>{said.trim()}</mark>
            </span>
          </span>
        </div>
        <div className="mini-rise-in flex items-center gap-3 rounded-card border border-border px-3 py-2.5" data-on={has("card") || undefined}>
          <span className="min-w-0 flex-1">
            <span className="block text-body text-ink">{promise.text}</span>
            <span className={cn("block text-small transition-colors duration-300", has("due") ? "text-waiting" : "text-ink-secondary")}>Due {formatShortDate(promise.dueAt)}</span>
          </span>
          <span className="mini-aside mini-aside--sm">
            <ResultChip value={has("over") ? "overdue" : "open"} />
          </span>
        </div>
        <p className="mini-step text-small text-ink-secondary" data-on={has("over") || undefined}>
          {over?.text ?? "Overdue: it was not kept by its date."}
        </p>
      </div>
    </Stage>
  );
}

/** A privacy request, as the customer page's sheet prepares it: each part of the record with its count, then the export. */
function ExportMini() {
  const id = "cus_7HX2Q";
  const c = getCustomer(id);
  const events = getCustomerTimeline(id);
  const parts: [string, number][] = [
    ["Actions and decisions", events.filter((e) => e.type === "action" || e.type === "decision").length],
    ["Messages", events.filter((e) => e.type === "message").length],
    ["Money movements", listReconciliations(id).length],
    ["Commitments", listCommitments().filter((x) => x.customerId === id).length],
    ["Data access", listDataAccess(id).length],
  ];
  const { ref, has, leaving } = useLoop([...parts.map((_, i) => `e${i}`), "to", "click", "file", "leave"], 380, 300);
  return (
    <Stage rootRef={ref} leaving={leaving} pointer={<Pointer rootRef={ref} target={has("to") && !has("leave") ? "export" : null} pressed={has("click")} leaving={has("leave")} who="leah" />}>
      <Head title="Prepare data request" aside={<span className="truncate text-small text-ink-secondary">{c?.name}</span>} />
      <div className="flex flex-col gap-3 p-5">
        <ul className="flex flex-col gap-1">
          {parts.map(([label, n], i) => (
            <li key={label} className="flex h-7 items-center gap-3 text-body text-ink">
              <Checkbox checked={has(`e${i}`)} aria-label={label} />
              <span className="flex-1">{label}</span>
              <span className="tabular text-ink-secondary">{n.toLocaleString("en-US")}</span>
            </li>
          ))}
        </ul>
        <div className="grid items-center justify-items-end border-t border-border pt-3">
          <Button variant="primary" size="sm" data-pointer-target="export" className="mini-swap-out [grid-area:1/1]" data-off={has("file") || undefined}>
            Prepare export
          </Button>
          <span className="mini-swap-in flex items-center gap-1.5 text-small text-ink [grid-area:1/1]" data-on={has("file") || undefined}>
            <FileText className="size-3.5 shrink-0 text-ink-secondary" />
            <span className="font-mono">warg-{id}-history.pdf</span>
          </span>
        </div>
      </div>
    </Stage>
  );
}

/* --------------------------------------------------------------------------------------------------- Money */

/** One refund's path: what the agent asked, what Warg approved, what the payment system paid, and the mismatch caught. */
function FlowMini() {
  const rec = listReconciliations().find((r) => r.check === "amount_differs" && r.systemAmount != null);
  const { ref, has, leaving } = useLoop(["n1", "n2", "n3", "flag"], 900, 300);
  const nodes = rec
    ? [
        ["Support agent asked", formatMoney(rec.wargAmount), "n1"],
        ["Warg approved", formatMoney(rec.wargAmount), "n2"],
        [`${rec.system} paid`, formatMoney(rec.systemAmount!), "n3"],
      ]
    : [];
  return (
    <Stage rootRef={ref} leaving={leaving} bare>
      <div className="mini-flow">
        {nodes.map(([k, v, cue], i) => (
          <div key={k} className="mini-flow__step">
            {i > 0 && <span className="mini-flow__link" data-on={has(cue!) || undefined} />}
            <div className="mini-flow__node" data-on={has(cue!) || undefined} data-bad={(i === 2 && has("flag")) || undefined}>
              <span className="text-small text-ink-secondary">{k}</span>
              <span className={cn("tabular text-title transition-colors duration-300", i === 2 && has("flag") ? "text-rejected" : "text-ink")}>{v}</span>
            </div>
          </div>
        ))}
        <span className="mini-flow__flag" data-on={has("flag") || undefined}>
          <X className="size-3.5" /> Amount differs, flagged the same day
        </span>
      </div>
    </Stage>
  );
}

const PROVIDERS = [
  ["Stripe", "Match refunds and payments for money audits.", true],
  ["Adyen", "Match refunds and payouts across regions.", false],
  ["PayPal", "Match PayPal refunds and disputes.", false],
  ["Square", "Match in-store refunds and credits.", false],
] as const;

/** The payment systems, as Settings lists them: one connected, and the pointer connecting the next. */
function ProvidersMini() {
  const { ref, has, leaving } = useLoop(["to", "click", "done", "leave"], 900, 900);
  return (
    <Stage rootRef={ref} leaving={leaving} pointer={<Pointer rootRef={ref} target={has("to") && !has("leave") ? "connect" : null} pressed={has("click")} leaving={has("leave")} who="priya" />}>
      <Head title="Payments and money" aside={<span className="text-small text-ink-secondary">Integrations</span>} />
      <ul className="flex flex-col gap-2 p-3">
        {PROVIDERS.map(([name, desc, on], i) => {
          const connected = on || (i === 1 && has("done"));
          return (
            <li key={name} className="flex items-center gap-3 rounded-card border border-border px-3 py-2.5">
              <MonoIcon name={name} size={36} />
              <span className="min-w-0 flex-1">
                <span className="block text-body font-medium text-ink">{name}</span>
                <span className="block text-small text-ink-secondary">{desc}</span>
              </span>
              {connected ? (
                <ConnectedChip />
              ) : (
                <Button size="sm" data-pointer-target={i === 1 ? "connect" : undefined}>
                  Connect
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </Stage>
  );
}

/* ------------------------------------------------------------------------------------------------- Reports */

/** One line of the month's report opened to its evidence: what was asked, approved, paid, and who explained it. */
function EvidenceMini() {
  const rec = listReconciliations().find((r) => r.status === "explained" && r.explanation && r.systemAmount != null);
  const { ref, has, leaving } = useLoop(["e0", "e1", "e2", "e3"], 800, 400);
  if (!rec) return null;
  const who = getUser(rec.explanation!.by)?.name ?? "";
  const rows = [
    ["Asked", `Refund ${formatMoney(rec.wargAmount)}`],
    ["Approved", "By policy, within the agent's limit"],
    [`${rec.system} paid`, formatMoney(rec.systemAmount!)],
    [`Explained by ${who}`, rec.explanation!.note],
  ];
  return (
    <Stage rootRef={ref} leaving={leaving}>
      <Head title={formatPeriod(rec.at.slice(0, 7))} aside={<span className="text-small text-ink-secondary">Evidence</span>} />
      <dl className="flex flex-col gap-3 p-5">
        {rows.map(([k, v], i) => (
          <div key={k} className="mini-step flex flex-col gap-0.5" data-on={has(`e${i}`) || undefined}>
            <dt className="text-label text-ink-secondary">{k}</dt>
            <dd className="text-small text-ink">{v}</dd>
          </div>
        ))}
      </dl>
    </Stage>
  );
}

/** Every month's report as the Reports list shows it: what moved, and who signed it, the newest first, arriving in turn. */
function MonthTilesMini() {
  const months = listAuditPeriods().slice(0, 4);
  const { ref, has, leaving } = useLoop(months.map((_, i) => `m${i}`), 500, 300);
  return (
    <Stage rootRef={ref} leaving={leaving}>
      <Head title="Reports" aside={<span className="text-small text-ink-secondary">Monthly</span>} />
      <div className="grid grid-cols-[1fr_auto] gap-x-4 border-b border-border px-5 py-2 text-label text-ink-secondary">
        <span>Period</span>
        <span>Signed off by</span>
      </div>
      <ul className="flex flex-col">
        {months.map((p, i) => {
          const signer = p.signedOff ? getUser(p.signedOff.by)?.name : undefined;
          return (
            <li key={p.period} className="mini-step grid grid-cols-[1fr_auto] items-center gap-x-4 border-b border-border px-5 py-2.5 last:border-b-0" data-on={has(`m${i}`) || undefined}>
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-body text-ink">
                  <FileText className="size-4 text-ink-secondary" aria-hidden />
                  {formatPeriod(p.period)}
                </span>
                <span className="tabular block pl-6 text-small text-ink-secondary">{formatMoney(p.moneyMoved)} moved</span>
              </span>
              {signer ? (
                <span className="flex items-center gap-2 text-small text-ink">
                  <Avatar name={signer} size={20} />
                  {signer}
                </span>
              ) : (
                <Badge tone="waiting">{p.openItems} open</Badge>
              )}
            </li>
          );
        })}
      </ul>
    </Stage>
  );
}

/* ------------------------------------------------------------------------------------------- More pieces */

/** A waiting refund as Slack shows it, Warg's own message, and the decision made there landing on the record. */
function SlackMini() {
  const action = listWaitingActions().find((a) => a.type === "refund") ?? listWaitingActions()[0];
  const { ref, has, leaving } = useLoop(["seen", "done"], 1600, 700);
  if (!action) return null;
  return (
    <Stage rootRef={ref} leaving={leaving} bare>
      <div className="mini-float flex w-[min(440px,calc(100%-48px))] flex-col gap-3">
        <SlackPreview action={action} channel="#support-approvals" />
        <span className="mini-toast mini-step" data-on={has("done") || undefined}>
          <Check className="size-3.5 text-approved" /> Approved in Slack by Maya Chen, on the record
        </span>
      </div>
    </Stage>
  );
}

/** Delegation as Settings has it: choose who gets your approvals and for which dates, save, and the waiting ones move. */
function DelegateMini() {
  const { ref, has, leaving } = useLoop(["to", "click", "pick", "toSave", "save", "move", "leave"], 700, 600);
  const items = listWaitingActions()
    .filter((a) => a.type === "refund" || a.type === "store_credit")
    .slice(0, 2)
    .map((a) => a.summary);
  const target = has("toSave") ? "save" : has("to") ? "person" : null;
  const pressed = has("toSave") ? has("save") : has("click") && !has("pick");
  return (
    <Stage rootRef={ref} leaving={leaving} pointer={<Pointer rootRef={ref} target={has("leave") ? null : target} pressed={pressed} leaving={has("leave")} who="maya" />}>
      <Head title="Delegation" aside={<span className="text-small text-ink-secondary">Maya Chen</span>} />
      <div className="flex flex-col gap-3 p-5">
        <div className="grid grid-cols-2 gap-3">
          <span className="flex min-w-0 flex-col gap-1.5">
            <span className="text-small font-medium text-ink">Send my approvals to</span>
            <span className="mini-input" data-focus={(has("click") && !has("pick")) || undefined} data-pointer-target="person">
              {has("pick") ? (
                <>
                  <Avatar name="Jonah Weiss" size={20} />
                  <span className="truncate text-ink">Jonah Weiss</span>
                </>
              ) : (
                <span className="truncate text-ink-tertiary">Choose a person</span>
              )}
            </span>
          </span>
          <span className="flex min-w-0 flex-col gap-1.5">
            <span className="text-small font-medium text-ink">Dates</span>
            <span className="mini-input">
              <span className="truncate text-ink">Oct 19 to Oct 23</span>
            </span>
          </span>
        </div>
        <div className="flex justify-end">
          <Button variant="primary" size="sm" data-pointer-target="save">
            Save
          </Button>
        </div>
        <ul className="flex flex-col gap-1.5 border-t border-border pt-3">
          {items.map((t) => (
            <li key={t} className="flex items-center justify-between gap-3 text-small">
              <span className="min-w-0 truncate text-ink">{t}</span>
              <span className="mini-swap" data-on={has("move") || undefined}>
                <span>Maya Chen</span>
                <span>Jonah Weiss</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Stage>
  );
}

/** One agent's limits, each kind of action its own: the pointer clicks one, types a new amount, and it is saved. */
function LimitsMini() {
  const agent = getAgent("agt_support");
  const { ref, has, leaving } = useLoop(["to", "click", "type", "saved", "leave"], 800, 700);
  const rows = (agent?.limits ?? []).filter((l) => l.kind === "amount").slice(0, 3);
  const raisedTo = String((rows[2]?.value ?? 0) * 2);
  const editing = has("click") && !has("saved");
  const { typed, typing } = useTyping(raisedTo, has("type"), 420);
  return (
    <Stage rootRef={ref} leaving={leaving} pointer={<Pointer rootRef={ref} target={has("to") && !has("leave") ? "limit" : null} pressed={has("click")} leaving={has("leave")} who="maya" />}>
      <Head title={agent?.name ?? "Support agent"} aside={<span className="text-small text-ink-secondary">Limits</span>} />
      <ul className="flex flex-col gap-1 p-3">
        {rows.map((l, i) => {
          const mine = i === 2;
          const shown = !mine || !has("click") ? usd(l.value) : `$${typed}`;
          return (
            <li key={l.actionTypeId} className="mini-row" data-on={mine || undefined}>
              <span className="min-w-0 flex-1 text-body text-ink">{getActionType(l.actionTypeId)?.label ?? l.actionTypeId}</span>
              <span className="mini-value tabular min-w-16 text-right text-body" data-changed={(mine && editing) || undefined} data-pointer-target={mine ? "limit" : undefined}>
                {shown}
                {mine && <span className="mini-caret" data-on={(editing && (typing || !has("type"))) || undefined} aria-hidden />}
              </span>
              <span className="grid w-20 justify-items-end text-small">
                <span className="mini-swap-out text-ink-secondary [grid-area:1/1]" data-off={(mine && has("saved")) || undefined}>
                  per action
                </span>
                {mine && (
                  <span className="mini-swap-in flex items-center gap-1 text-approved [grid-area:1/1]" data-on={has("saved") || undefined}>
                    <Check className="size-3.5" /> Saved
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </Stage>
  );
}

/**
 * A test action, as the agent page's sheet runs it: an amount typed in, what Warg would do worked out from the agent's
 * real policy and limit, and the test recorded without reaching any real system.
 */
function TestMini() {
  const agent = getAgent("agt_support");
  const { ref, has, leaving } = useLoop(["type", "verdict", "to", "click", "recorded", "leave"], 750, 400);
  const AMOUNT = 820;
  const { typed } = useTyping(String(AMOUNT), has("type"), 380);
  if (!agent) return null;
  const policy = listPolicies().find((p) => p.type === "action" && p.actionTypeIds.includes("refund") && p.appliesTo.includes(agent.id));
  const v = policy ? evaluate(policy.nodes, { amount: AMOUNT, customer_tenure_years: 3 }) : undefined;
  const verdict = v?.rule ? `${v.text}. ${policy!.name}, step ${v.rule.step}.` : "Approve automatically.";
  const limit = getLimit(agent.id, "refund");
  return (
    <Stage rootRef={ref} leaving={leaving} pointer={<Pointer rootRef={ref} target={has("to") && !has("leave") ? "test" : null} pressed={has("click")} leaving={has("leave")} who="tom" />}>
      <Head title="Send a test action" aside={<span className="text-small text-ink-secondary">{agent.name}</span>} />
      <div className="flex flex-col gap-3 p-5">
        <div className="grid grid-cols-2 gap-3">
          <span className="flex flex-col gap-1.5">
            <span className="text-small font-medium text-ink">Action</span>
            <span className="mini-input text-ink">{getActionType("refund")?.label}</span>
          </span>
          <span className="flex flex-col gap-1.5">
            <span className="text-small font-medium text-ink">Amount, in dollars</span>
            <span className="mini-input tabular text-ink" data-focus={(has("type") && !has("verdict")) || undefined}>
              {typed}
            </span>
          </span>
        </div>
        <div className="mini-step rounded-card border border-border bg-section px-4 py-3" data-on={has("verdict") || undefined}>
          <p className="flex items-center gap-2 text-label text-ink-secondary">
            <FlaskConical className="size-3.5" aria-hidden />
            Warg would
          </p>
          <p className="mt-1 text-body font-medium text-ink">{verdict}</p>
          {limit && <p className="mt-0.5 text-small text-ink-secondary">{agent.name}&apos;s automatic limit is {formatMoney(limit.value)}, and this is over it.</p>}
        </div>
        <div className="grid items-center justify-items-end">
          <Button variant="primary" size="sm" data-pointer-target="test" className="mini-swap-out [grid-area:1/1]" data-off={has("recorded") || undefined}>
            Send test
          </Button>
          <span className="mini-swap-in text-small text-ink-secondary [grid-area:1/1]" data-on={has("recorded") || undefined}>
            Test recorded. It never counts in audits.
          </span>
        </div>
      </div>
    </Stage>
  );
}

const CATEGORY_ICON = { Money: Wallet, Access: KeyRound, Customers: MessagesSquare } as const;

/** The template gallery: the pointer opens one, reads what it decides, and starts a draft from it. */
function TemplatesMini() {
  const shown = TEMPLATES.filter((t) => ["refund-approval", "discount-and-purchase-order-approval", "sensitive-system-access", "promises-and-mass-email"].includes(t.slug));
  const pick = shown[0]!;
  const policy = getPolicy(pick.policyId);
  const { ref, has, leaving } = useLoop(["to", "click", "open", "toUse", "use", "made", "leave"], 750, 500);
  const open = has("open");
  const target = has("leave") ? null : has("toUse") ? "use" : has("to") && !open ? "card" : null;
  const pressed = has("toUse") ? has("use") : has("click");
  return (
    <Stage rootRef={ref} leaving={leaving} pointer={<Pointer rootRef={ref} target={target} pressed={pressed} leaving={has("leave")} who="daniel" />}>
      <Head title={open ? (policy?.name ?? "Template") : "Templates"} aside={open ? <Badge tone="neutral">{pick.category}</Badge> : <span className="text-small text-ink-secondary">{TEMPLATES.length} ready</span>} />
      <div className="grid overflow-hidden">
        {/* The gallery and the template share one place: one slides away as the other slides in. */}
        <div className="mini-pane grid grid-cols-2 gap-2.5 p-4 [grid-area:1/1]" data-at={open ? "left" : "in"}>
          {shown.map((t, i) => {
            const Icon = CATEGORY_ICON[t.category];
            return (
              <div key={t.slug} className="mini-card" data-pointer-target={i === 0 ? "card" : undefined} data-picked={(i === 0 && has("click")) || undefined}>
                <span className="mini-mono" style={{ width: 28, height: 28 }}>
                  <Icon className="size-3.5" aria-hidden strokeWidth={1.75} />
                </span>
                <span className="mt-2 block text-small font-medium leading-4 text-ink">{getPolicy(t.policyId)?.name ?? t.slug}</span>
                <span className="mt-0.5 block text-label text-ink-secondary">{t.category}</span>
              </div>
            );
          })}
        </div>
        <div className="mini-pane flex flex-col gap-3 p-5 [grid-area:1/1]" data-at={open ? "in" : "right"}>
          <p className="rounded-card border border-border px-3 py-2.5 text-small leading-5 text-ink">{policy?.versions[0]?.sentence}</p>
          <p className="text-small text-ink-secondary">{pick.covers}</p>
          <div className="grid items-center justify-items-end">
            <Button variant="primary" size="sm" data-pointer-target="use" className="mini-swap-out [grid-area:1/1]" data-off={has("made") || undefined}>
              Use template
            </Button>
            <span className="mini-swap-in flex items-center gap-1.5 text-small text-ink-secondary [grid-area:1/1]" data-on={has("made") || undefined}>
              <Check className="size-3.5 text-approved" /> Draft ready to change
            </span>
          </div>
        </div>
      </div>
    </Stage>
  );
}

/** Every read of a customer's personal data, by which agent, and the one with no action behind it flagged. */
function DataReadsMini() {
  const reads = listDataAccess("cus_7HX2Q").slice(0, 3);
  const flagged = listDataAccess().find((d) => !d.linkedDecisionId && d.access === "read");
  const rows = [...reads.filter((r) => r.id !== flagged?.id).slice(0, 3), ...(flagged ? [flagged] : [])];
  const { ref, has, leaving } = useLoop(rows.map((_, i) => `d${i}`), 700, 300);
  return (
    <Stage rootRef={ref} leaving={leaving}>
      <Head title="Data access" aside={<span className="text-small text-ink-secondary">Personal data</span>} />
      <ul className="flex flex-col gap-2 p-4">
        {rows.map((d, i) => {
          const bad = d.id === flagged?.id;
          return (
            <li key={d.id} className="mini-pay flex items-center gap-3 rounded-card border border-border px-3 py-2.5" data-on={has(`d${i}`) || undefined} data-bad={(bad && has(`d${i}`)) || undefined}>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-body text-ink">
                  {getAgent(d.agentId)?.name ?? "Agent"} {d.access} {d.data}
                </span>
                <span className={cn("block text-small", bad ? "text-rejected" : "text-ink-secondary")}>{bad ? "No action behind it, flagged for review" : formatShortDate(d.at)}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </Stage>
  );
}

/** What one customer got, across every agent: the sum runs up from nothing, and the bar splits into its parts. */
function CustomerMoneyMini() {
  // Grace Liu, already met on the Approvals page, has all three kinds, so the split has something to show.
  const c = getCustomer("cus_3GL5Q");
  const { ref, has, leaving } = useLoop(["go", "split"], 1200, 300);
  const m = c?.moneyToCustomer ?? { refunds: 0, credits: 0, goodwill: 0 };
  const parts = [
    { label: "Refunds", value: m.refunds, tone: "var(--accent)" },
    { label: "Credits", value: m.credits, tone: "var(--approved-solid)" },
    { label: "Goodwill", value: m.goodwill, tone: "var(--waiting-solid)" },
  ];
  const total = parts.reduce((n, x) => n + x.value, 0) || 1;
  const sum = useCountTo(has("go") ? total : 0, 900);
  if (!c) return null;
  return (
    <Stage rootRef={ref} leaving={leaving}>
      <div className="flex h-12 items-center gap-2.5 border-b border-border px-5">
        <Avatar name={c.name} size={24} />
        <span className="text-body font-medium text-ink">{c.name}</span>
        <span className="ml-auto text-small text-ink-secondary">Money to customer</span>
      </div>
      <div className="flex flex-col gap-4 p-5">
        <span className="flex flex-col gap-0.5">
          <span className="text-small text-ink-secondary">Across every agent</span>
          <span className="tabular text-[28px] leading-8 tracking-[-0.02em] text-ink">{formatMoney(Math.round(sum * 100) / 100)}</span>
        </span>
        <span className="mini-split" data-on={has("split") || undefined} aria-hidden>
          {parts.map((x) => (
            <span key={x.label} style={{ flexGrow: has("split") ? Math.max(x.value / total, 0.02) : 1, background: x.tone }} />
          ))}
        </span>
        <ul className="grid grid-cols-3 gap-3">
          {parts.map((x) => (
            <li key={x.label} className="flex flex-col gap-0.5">
              <span className="flex items-center gap-1.5 text-small text-ink-secondary">
                <span className="size-2 rounded-full" style={{ background: x.tone }} aria-hidden />
                {x.label}
              </span>
              <span className="tabular text-body text-ink">{usd(x.value)}</span>
            </li>
          ))}
        </ul>
      </div>
    </Stage>
  );
}

/**
 * What the payment system reports about a refund Warg approved once: the first payment matches, then the same refund is
 * paid again, and the second payment is flagged the same day, as the money checks list shows it.
 */
function TwiceMini() {
  const rec = listReconciliations().find((r) => r.check === "executed_twice");
  const { ref, has, leaving } = useLoop(["p1", "m1", "p2", "flag", "note"], 850, 400);
  if (!rec) return null;
  const dec = getDecision(rec.decisionId);
  const by = dec?.decidedBy?.kind === "user" ? getUser(dec.decidedBy.userId)?.name : undefined;
  const payments = [
    { id: "p1", label: "Paid", on: has("p1"), chip: has("m1") ? <ResultChip value="matched" /> : null, bad: false },
    { id: "p2", label: "Paid again", on: has("p2"), chip: has("flag") ? <Badge tone="rejected">Executed twice</Badge> : null, bad: has("flag") },
  ];
  return (
    <Stage rootRef={ref} leaving={leaving}>
      <Head title={dec?.action.summary ?? `Refund ${formatMoney(rec.wargAmount)}`} aside={<span className="mini-aside"><ResultChip value={has("flag") ? "exception" : has("m1") ? "matched" : "pending"} /></span>} />
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-center gap-3 rounded-card border border-border px-3 py-2">
          <WargMark size={22} />
          <span className="min-w-0 flex-1">
            <span className="block text-body text-ink">Approved once</span>
            <span className="block text-small text-ink-secondary">{by ? `By ${by}` : "By policy"}</span>
          </span>
          <span className="tabular text-body text-ink">{formatMoney(rec.wargAmount)}</span>
        </div>
        <p className="-mb-1 px-1 text-label text-ink-secondary">What {rec.system} reported</p>
        <ul className="flex flex-col gap-2">
          {payments.map((p) => (
            <li key={p.id} className="mini-pay flex items-center gap-3 rounded-card border border-border px-3 py-2.5" data-on={p.on || undefined} data-bad={p.bad || undefined}>
              <MonoIcon name={rec.system} size={28} />
              <span className="min-w-0 flex-1">
                <span className="block text-body text-ink">{p.label}</span>
                <span className="block text-small text-ink-secondary">{formatShortDate(rec.at)}</span>
              </span>
              {/* The amount over its result, so the row stays two lines however narrow the piece. */}
              <span className="flex flex-col items-end gap-1">
                <span className={cn("tabular text-body transition-colors duration-300", p.bad ? "text-rejected" : "text-ink")}>{formatMoney(rec.wargAmount)}</span>
                <span className="flex h-6 items-center">{p.chip}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="mini-step px-1 text-small text-ink-secondary" data-on={has("note") || undefined}>
          Flagged the same day. The month cannot be signed off until it is explained.
        </p>
      </div>
    </Stage>
  );
}

/** An exception closed by a person, in the app's own dialog: the reason typed, and it goes in the report next to the item. */
function ExplainMini() {
  const rec = listReconciliations().find((r) => r.status === "explained" && r.explanation);
  const { ref, has, leaving } = useLoop(["typed", "to", "click", "done", "leave"], 950, 300);
  const note = rec?.explanation?.note ?? "";
  const { typed, typing } = useTyping(note, has("typed"), 1400);
  if (!rec) return null;
  const item = getDecision(rec.decisionId)?.action.summary ?? rec.summary;
  // The pointer is the person the record says explained it.
  const who = rec.explanation!.by.replace("usr_", "") as PersonKey;
  return (
    <Stage rootRef={ref} leaving={leaving} pointer={<Pointer rootRef={ref} target={has("to") && !has("leave") ? "explain" : null} pressed={has("click")} leaving={has("leave")} who={who in people ? who : "leah"} />}>
      <div className="flex flex-col gap-3 p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-heading font-medium text-ink">Mark as explained</span>
          <span className="mini-aside"><ResultChip value={has("done") ? "explained" : "exception"} /></span>
        </div>
        <p className="text-body text-ink-secondary">{item}</p>
        <div className="flex flex-col gap-1.5">
          <span className="text-small font-medium text-ink">Note</span>
          <div className="mini-field text-small" data-typed={(has("typed") && !has("done")) || undefined}>
            {typed || <span className="text-ink-tertiary">What happened and why it is acceptable</span>}
            <span className="mini-caret" data-on={typing || undefined} aria-hidden />
          </div>
          <span className="text-small text-ink-secondary">Required. It goes in the report next to this item.</span>
        </div>
        <div className="grid justify-items-end">
          <span className="mini-swap-out flex gap-2 [grid-area:1/1]" data-off={has("done") || undefined}>
            <Button size="sm">Cancel</Button>
            <Button variant="primary" size="sm" data-pointer-target="explain">
              Mark as explained
            </Button>
          </span>
          <span className="mini-swap-in flex items-center gap-1.5 self-center text-small text-ink-secondary [grid-area:1/1]" data-on={has("done") || undefined}>
            <Check className="size-3.5 text-approved" /> Explained by {getUser(rec.explanation!.by)?.name}, in the report
          </span>
        </div>
      </div>
    </Stage>
  );
}

/** The money controls, each with the check that satisfies it, and this month's result from the real money checks. */
function ControlsMini() {
  const recs = listReconciliations();
  const controls = Object.entries(listControls())
    .filter(([, c]) => c.area === "Money")
    .slice(0, 4)
    .map(([check, c]) => ({ ...c, open: recs.filter((r) => r.check === check && r.status === "exception").length }));
  const { ref, has, leaving } = useLoop(controls.map((_, i) => `c${i}`), 650, 300);
  return (
    <Stage rootRef={ref} leaving={leaving}>
      <Head title="Controls" aside={<span className="text-small text-ink-secondary">This month</span>} />
      <ul className="flex flex-col gap-1 p-3">
        {controls.map((c, i) => (
          <li key={c.id} className="mini-row" data-on={has(`c${i}`) || undefined}>
            <span className="w-14 shrink-0 font-mono text-label text-ink-secondary">{c.id}</span>
            <span className="min-w-0 flex-1 text-small text-ink">{c.name}</span>
            <span className="mini-step" data-on={has(`c${i}`) || undefined}>
              {c.open ? <Badge tone="rejected">{c.open} open</Badge> : <ResultChip value="passed" />}
            </span>
          </li>
        ))}
      </ul>
    </Stage>
  );
}

/** A signed month changed later: the change is an amendment, with who and why, and the signed report stays as signed. */
function AmendMini() {
  const p = listAuditPeriods().find((x) => x.signedOff);
  const { ref, has, leaving } = useLoop(["late", "amend"], 1300, 900);
  if (!p?.signedOff) return null;
  const signer = getUser(p.signedOff.by)?.name;
  const preparer = p.signedOff.preparedBy ? getUser(p.signedOff.preparedBy)?.name : undefined;
  return (
    <Stage rootRef={ref} leaving={leaving}>
      <Head title={`Audit report, ${formatPeriod(p.period)}`} aside={<Badge tone="approved" icon={<Lock aria-hidden strokeWidth={1.5} />}>Signed</Badge>} />
      <div className="flex flex-col gap-3 p-5">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-small">
          {preparer && (
            <>
              <dt className="text-ink-secondary">Prepared by</dt>
              <dd className="text-ink">{preparer}</dd>
            </>
          )}
          <dt className="text-ink-secondary">Signed off by</dt>
          <dd className="text-ink">
            {signer}, {formatShortDate(p.signedOff.at)}
          </dd>
        </dl>
        {/* A change after sign-off arrives as its own line; the signed report above it does not move. */}
        <div className="mini-pay flex items-start gap-3 rounded-card border border-border px-3 py-2.5" data-on={has("late") || undefined}>
          <FileText className="mt-0.5 size-4 shrink-0 text-ink-secondary" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-small font-medium text-ink">Amendment 1</span>
            <span className="block text-small text-ink-secondary">A change after sign-off, with who made it and why.</span>
          </span>
          <span className="mini-step" data-on={has("amend") || undefined}>
            <Badge tone="neutral">Recorded</Badge>
          </span>
        </div>
        <p className="mini-step text-small text-ink-secondary" data-on={has("amend") || undefined}>
          The signed report stays exactly as it was signed.
        </p>
      </div>
    </Stage>
  );
}

/** Two steps in the wrong order, the warning the editor gives, and the order put right so the warning goes. */
function WarningsMini() {
  const { ref, has, leaving } = useLoop(["warn", "fix"], 3200, 900);
  const route: PolicyNode[] = [
    { id: "c1", kind: "condition", field: "amount", operator: "gt", value: "2000" },
    { id: "o1", kind: "outcome", outcome: "route", target: "Controller" },
  ];
  const block: PolicyNode[] = [
    { id: "c2", kind: "condition", field: "amount", operator: "gt", value: "5000" },
    { id: "o2", kind: "outcome", outcome: "block" },
  ];
  const fixed = has("fix");
  // The warning is drawn from the order as it was, and only hidden once fixed, so it keeps its place and the window its height.
  const nodes: PolicyNode[] = [{ id: "t", kind: "trigger", text: "A support agent proposes a refund" }, ...route, ...block];
  const over = (n: PolicyNode[]) => (n[0]?.kind === "condition" ? `If amount is over ${formatMoney(Number(n[0].value))}` : "");
  const pair = [
    [over(route), "Send to Controller"],
    [over(block), "Block"],
  ];
  return (
    <Stage rootRef={ref} leaving={leaving}>
      <Head title="Refunds over limit" aside={<span className="text-small text-ink-secondary">Editor</span>} />
      <div className="flex flex-col gap-3 p-5">
        {/* Each step keeps its node and slides to its new place, so the reorder reads as a move, not a swap. */}
        <ol className="relative h-[108px]">
          {pair.map(([when, then], k) => {
            const at = fixed ? 1 - k : k;
            return (
              <li key={then} className="mini-node mini-node--slot flex items-center justify-between gap-3 text-small" style={{ transform: `translateY(${at * 58}px)` }}>
                <span className="min-w-0 text-ink-secondary">
                  <span className="text-ink-tertiary">Step {at + 1}</span> {when}
                </span>
                <span className="shrink-0 text-ink">{then}</span>
              </li>
            );
          })}
        </ol>
        {/* The warning and the all-clear share one place, so the window keeps its height. */}
        <div className="grid">
          <div className="mini-step [grid-area:1/1]" data-on={(has("warn") && !fixed) || undefined}>
            <RuleWarnings nodes={nodes} noun="refund" />
          </div>
          <p className="mini-step flex items-center gap-1.5 self-start text-small text-approved [grid-area:1/1]" data-on={fixed || undefined}>
            <Check className="size-3.5" /> Order fixed. No warnings.
          </p>
        </div>
      </div>
    </Stage>
  );
}

const MINIS: Record<string, { Piece: () => React.ReactNode; tone: PanelTone }> = {
  timeout: { Piece: TimeoutMini, tone: "petrol" },
  undo: { Piece: UndoMini, tone: "stone" },
  vendors: { Piece: VendorsMini, tone: "ink" },
  limit: { Piece: LimitChartMini, tone: "sage" },
  impact: { Piece: ImpactMini, tone: "clay" },
  outcomes: { Piece: OutcomesMini, tone: "mist" },
  promises: { Piece: PromisesMini, tone: "sage" },
  export: { Piece: ExportMini, tone: "stone" },
  flow: { Piece: FlowMini, tone: "petrol" },
  providers: { Piece: ProvidersMini, tone: "mist" },
  evidence: { Piece: EvidenceMini, tone: "clay" },
  slack: { Piece: SlackMini, tone: "ink" },
  delegate: { Piece: DelegateMini, tone: "mist" },
  limits: { Piece: LimitsMini, tone: "stone" },
  test: { Piece: TestMini, tone: "clay" },
  templates: { Piece: TemplatesMini, tone: "sage" },
  reads: { Piece: DataReadsMini, tone: "clay" },
  money: { Piece: CustomerMoneyMini, tone: "petrol" },
  twice: { Piece: TwiceMini, tone: "stone" },
  explain: { Piece: ExplainMini, tone: "sage" },
  controls: { Piece: ControlsMini, tone: "petrol" },
  amend: { Piece: AmendMini, tone: "mist" },
  warnings: { Piece: WarningsMini, tone: "clay" },
  months: { Piece: MonthTilesMini, tone: "ink" },
};
