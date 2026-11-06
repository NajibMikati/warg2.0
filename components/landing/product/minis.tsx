"use client";

import { Check, ChevronRight, FileText, Share2, X } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { brandFor } from "@/lib/brands";
import { WargMark } from "@/components/brand/warg-mark";
import { Avatar, Button } from "@/components/ui";
import { getLimit, getPolicy, getUser, listAuditPeriods, listCommitments, listReconciliations } from "@/lib/data";
import { cn } from "@/lib/cn";
import { formatMoney, formatPeriod, formatShortDate } from "@/lib/format";
import { MODEL_CHANGE } from "@/lib/mock/decisions";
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

const LOOP = { trigger: "in-view", loop: true, holdMs: 2200 } as const;

/** One piece's loop: its steps, `every` milliseconds apart from `from`. Kept the same across renders, since a new list restarts it. */
function useLoop(ids: readonly string[], every: number, from: number) {
  const key = ids.join(",");
  const cues = useMemo(() => key.split(",").map((id, i) => ({ id, at: from + i * every })), [key, every, from]);
  return useCueTimeline(cues, LOOP);
}

const usd = (n: number) => formatMoney(n).replace(".00", "");

export type MiniCard = { id: string; title: string; line: string; link?: string; doc?: string };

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
                {c.doc && (
                  <Link href={`${docsHref}/${c.doc}`} className="learn-link feature-text__link mt-2">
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
function Stage({ rootRef, children, pointer, bare }: { rootRef: React.Ref<HTMLDivElement>; children: React.ReactNode; pointer?: React.ReactNode; bare?: boolean }) {
  return (
    <div ref={rootRef} className="absolute inset-0">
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
    <div className="flex h-12 items-center gap-3 border-b border-border px-5">
      <span className="flex-1 truncate text-body font-medium text-ink">{title}</span>
      {aside}
    </div>
  );
}

/* ----------------------------------------------------------------------------------------------- Approvals */

/** Nobody answers in time: it moves to the next person, and if they do not answer either, it is rejected and the agent told. */
function TimeoutMini() {
  const { ref, has } = useLoop(["t1", "t2", "esc", "t3", "t4", "rej"], 750, 600);
  const clock = has("rej") ? "0:00" : has("t4") ? "0:01" : has("t3") ? "0:02" : has("esc") ? "0:03" : has("t2") ? "0:01" : has("t1") ? "0:02" : "0:03";
  const rows = [
    { name: "Maya Chen", title: "Support lead", on: !has("esc"), note: has("esc") ? "No answer" : "Waiting" },
    { name: "Jonah Weiss", title: "Operations lead", on: has("esc") && !has("rej"), note: has("rej") ? "No answer" : has("esc") ? "Waiting" : "Next" },
  ];
  return (
    <Stage rootRef={ref}>
      <Head title="Refund $1,840.00 to Grace Liu" aside={<span className={cn("tabular text-small", has("rej") ? "text-rejected" : "text-ink-secondary")}>{has("rej") ? "Rejected" : `Times out in ${clock}`}</span>} />
      <div className="flex flex-col gap-1 p-3">
        {rows.map((r) => (
          <div key={r.name} className="mini-row" data-on={r.on || undefined}>
            <Avatar name={r.name} size={32} />
            <span className="min-w-0 flex-1">
              <span className="block text-body text-ink">{r.name}</span>
              <span className="block text-small text-ink-secondary">{r.title}</span>
            </span>
            <span className="text-small text-ink-secondary">{r.note}</span>
          </div>
        ))}
        <p className="mini-step px-3 pt-2 text-small text-ink-secondary" data-on={has("esc") || undefined}>
          Escalated to Jonah Weiss, the next person allowed to approve it.
        </p>
        <p className="mini-step px-3 text-small text-rejected" data-on={has("rej") || undefined}>
          Nobody decided. Rejected, and the agent was told.
        </p>
      </div>
    </Stage>
  );
}

/** A decision can be taken back for ten seconds, then it is final and on the record. */
function UndoMini() {
  const { ref, has } = useLoop(["to", "click", "approved", "final", "leave"], 800, 600);
  const approved = has("approved");
  return (
    <Stage rootRef={ref} pointer={<Pointer rootRef={ref} target={has("to") && !has("click") ? "approve" : null} pressed={has("click")} leaving={has("leave") || has("approved")} who="maya" />}>
      <Head title="Refund $860.00 to Omar Haddad" aside={<span className={cn("text-small", approved ? "text-approved" : "text-ink-secondary")}>{approved ? "Approved" : "Waiting"}</span>} />
      <div className="flex flex-col gap-4 p-5">
        <p className="text-small text-ink-secondary">Over the support agent&apos;s limit. Customer since 2021.</p>
        {approved ? (
          <div className="mini-undo" data-final={has("final") || undefined}>
            <span className="flex items-center justify-between text-small">
              <span className="text-ink">{has("final") ? "Final, and on the record" : "Approved by Maya Chen"}</span>
              <span className={cn("font-medium", has("final") ? "text-ink-tertiary" : "text-accent")}>Undo</span>
            </span>
            <span className="mini-undo__bar">
              <span />
            </span>
          </div>
        ) : (
          <div className="flex gap-2">
            <Button size="sm">Reject</Button>
            <Button variant="primary" size="sm" data-pointer-target="approve">
              Approve
            </Button>
          </div>
        )}
      </div>
    </Stage>
  );
}

/* -------------------------------------------------------------------------------------------------- Agents */

const VENDORS = ["Decagon", "Sierra", "Intercom", "Zendesk", "Salesforce", "Ada", "Kustomer", "Gorgias"];

/** Every vendor's agents reporting to Warg, a line drawn from each in turn as its action arrives. */
function VendorsMini() {
  const { ref, has } = useLoop(VENDORS.map((_, i) => `v${i}`), 700, 300);
  const lit = VENDORS.reduce((n, _, i) => (has(`v${i}`) ? i : n), -1);
  const R = 132;
  return (
    <Stage rootRef={ref} bare>
      <div className="mini-orbit">
        <svg className="mini-orbit__lines" viewBox="-180 -180 360 360" aria-hidden>
          {VENDORS.map((n, i) => {
            const a = (i / VENDORS.length) * Math.PI * 2 - Math.PI / 2;
            return <line key={n} x1={0} y1={0} x2={Math.cos(a) * R} y2={Math.sin(a) * R} data-on={i === lit || undefined} />;
          })}
        </svg>
        {VENDORS.map((n, i) => {
          const a = (i / VENDORS.length) * Math.PI * 2 - Math.PI / 2;
          return (
            <span key={n} className="mini-orbit__item" data-on={i === lit || undefined} style={{ "--x": `${Math.cos(a) * R}px`, "--y": `${Math.sin(a) * R}px` } as React.CSSProperties}>
              <Wordmark id={n.toLowerCase()} />
            </span>
          );
        })}
        <span className="mini-orbit__center">
          <WargMark size={30} />
        </span>
      </div>
    </Stage>
  );
}

/** The support agent's refund limit over time, as a line: tightened when its model changed, earned back by clean decisions. */
function LimitChartMini() {
  const { ref, has } = useLoop(["draw", "drop", "back"], 1100, 300);
  const X = (d: number) => 44 + (d / 41) * 340;
  const Y = (v: number) => 176 - (v / 600) * 150;
  const pts = [
    [0, 250],
    [6, 250],
    [6, MODEL_CHANGE.normal],
    [31, MODEL_CHANGE.normal],
    [31, MODEL_CHANGE.tightened],
    [34, MODEL_CHANGE.tightened],
    [34, MODEL_CHANGE.normal],
    [41, MODEL_CHANGE.normal],
  ] as const;
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(" ");
  return (
    <Stage rootRef={ref}>
      <Head title="Support agent" aside={<span className="text-small text-ink-secondary">Refund limit</span>} />
      <div className="p-4">
        <svg viewBox="0 0 400 196" className="mini-chart" data-step={has("back") ? 3 : has("drop") ? 2 : has("draw") ? 1 : 0} aria-hidden>
          {[0, 250, 500].map((v) => (
            <g key={v}>
              <line x1={44} x2={384} y1={Y(v)} y2={Y(v)} className="mini-chart__grid" />
              <text x={0} y={Y(v) + 4} className="mini-chart__axis">
                {usd(v)}
              </text>
            </g>
          ))}
          <path d={d} className="mini-chart__line" pathLength={1} />
          <circle cx={X(31)} cy={Y(MODEL_CHANGE.tightened)} r={4} className="mini-chart__dot mini-chart__dot--drop" />
          <circle cx={X(34)} cy={Y(MODEL_CHANGE.normal)} r={4} className="mini-chart__dot mini-chart__dot--back" />
        </svg>
        <div className="mt-1 flex justify-between gap-4 px-1 text-small">
          <span className="mini-step text-ink-secondary" data-on={has("drop") || undefined}>
            {formatShortDate(MODEL_CHANGE.at)}: new model, {usd(MODEL_CHANGE.tightened)}
          </span>
          <span className="mini-step text-ink" data-on={has("back") || undefined}>
            {MODEL_CHANGE.cleanNeeded} clean, back to {usd(MODEL_CHANGE.normal)}
          </span>
        </div>
      </div>
    </Stage>
  );
}

/* ------------------------------------------------------------------------------------------------ Policies */

/** What a change to a rule would have done to the last 30 days, before it is published: today's figures, then the draft's. */
function ImpactMini() {
  const { ref, has } = useLoop(["edit", "run"], 1300, 900);
  const draft = has("run");
  const rows = IMPACT_PREVIEW.rows.map((r) => [r.label, r.published, r.draft] as const);
  const { threshold, refunds } = IMPACT_PREVIEW;
  return (
    <Stage rootRef={ref}>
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
                  <span style={{ width: `${(v / refunds) * 100}%` }} />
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

type RuleNode = { kind: string; field?: string; operator?: string; value?: string; outcome?: string; target?: string };
const conditionText = (n: RuleNode) =>
  n.field === "amount" ? `Amount is ${n.operator === "gt" ? "over" : "under"} ${formatMoney(Number(n.value))}` : n.field === "customer_tenure_years" ? `Customer tenure is ${n.operator === "lt" ? "under" : "over"} ${n.value} year` : `${n.field} ${n.operator} ${n.value}`;

/** The four things a rule can do, each as the policy editor writes it, taken from Refunds over limit, lit in turn. */
function OutcomesMini() {
  const nodes = (getPolicy("pol_refunds")?.draftNodes ?? []) as RuleNode[];
  const pick = (outcome: string) => {
    const i = nodes.findIndex((n) => n.outcome === outcome);
    return { when: i > 0 ? conditionText(nodes[i - 1]!) : "", target: nodes[i]?.target ?? "" };
  };
  const limit = getLimit("agt_support", "refund");
  const route = pick("route");
  const safer = pick("safer");
  const block = pick("block");
  const items = [
    { name: "Approve", tone: "approved", when: `Amount is ${limit ? formatMoney(limit.value) : ""} or less` },
    { name: `Send to ${route.target}`, tone: "waiting", when: route.when },
    { name: safer.target, tone: "accent", when: safer.when },
    { name: "Block", tone: "rejected", when: block.when },
  ];
  const { ref, has } = useLoop(items.map((_, i) => `o${i}`), 1000, 300);
  const on = items.reduce((n, _, i) => (has(`o${i}`) ? i : n), 0);
  return (
    <Stage rootRef={ref}>
      <Head title="Refunds over limit" aside={<span className="text-small text-ink-secondary">Steps</span>} />
      <ul className="flex flex-col gap-1 p-3">
        {items.map((o, i) => (
          <li key={o.name} className="mini-row" data-on={i === on || undefined}>
            <span className="min-w-0 flex-1 truncate text-small text-ink-secondary">
              <span className="text-ink-tertiary">If</span> {o.when}
            </span>
            <span className="mini-outcome" data-tone={o.tone}>
              {o.name}
            </span>
          </li>
        ))}
      </ul>
    </Stage>
  );
}

/* ----------------------------------------------------------------------------------------------- Customers */

const PROMISE_LABEL = { kept: "Kept", open: "Due", overdue: "Overdue", broken: "Broken" } as const;

/** The promises agents made to customers, tracked from the message they were made in until they are kept. */
function PromisesMini() {
  const all = listCommitments();
  const picks = [all.find((c) => c.status === "kept"), all.find((c) => c.status === "open"), all.find((c) => c.status === "overdue")].filter((c) => c !== undefined);
  const { ref, has } = useLoop(picks.map((_, i) => `p${i}`), 900, 400);
  return (
    <Stage rootRef={ref}>
      <Head title="Commitments" aside={<span className="text-small text-ink-secondary">{all.length} tracked</span>} />
      <ul className="flex flex-col gap-1 p-3">
        {picks.map((c, i) => {
          const shown = has(`p${i}`);
          return (
            <li key={c.id} className="mini-row" data-on={shown || undefined} data-bad={(shown && c.status === "overdue") || undefined}>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-body text-ink">{c.text}</span>
                <span className="block text-small text-ink-secondary">Due {formatShortDate(c.dueAt)}</span>
              </span>
              <span className={cn("mini-step text-small", c.status === "kept" ? "text-approved" : c.status === "overdue" ? "text-rejected" : "text-ink-secondary")} data-on={shown || undefined}>
                {PROMISE_LABEL[c.status]}
              </span>
            </li>
          );
        })}
      </ul>
    </Stage>
  );
}

const EXPORT = ["Actions and decisions", "Messages", "Money movements", "Commitments", "Data access"];

/** A privacy request: each part of the record ticked in, the pointer prepares the export, and the file is ready. */
function ExportMini() {
  const { ref, has } = useLoop([...EXPORT.map((_, i) => `e${i}`), "to", "click", "file", "leave"], 420, 200);
  return (
    <Stage rootRef={ref} pointer={<Pointer rootRef={ref} target={has("to") && !has("leave") ? "export" : null} pressed={has("click")} leaving={has("leave")} who="leah" />}>
      <Head title="Prepare data request" />
      <div className="flex flex-col gap-2.5 p-5">
        {EXPORT.map((e, i) => (
          <span key={e} className="flex items-center gap-2.5 text-body text-ink">
            <span className="mini-tick" data-on={has(`e${i}`) || undefined}>
              <Check className="size-3" strokeWidth={3} />
            </span>
            {e}
          </span>
        ))}
        <div className="mt-2 flex items-center gap-3">
          <Button variant="primary" size="sm" data-pointer-target="export">
            Prepare export
          </Button>
          <span className="mini-step flex min-w-0 items-center gap-1.5 text-small text-ink" data-on={has("file") || undefined}>
            <FileText className="size-3.5 shrink-0 text-ink-secondary" />
            <span className="truncate font-mono">warg-cus_7HX2Q-history.pdf</span>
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
  const { ref, has } = useLoop(["n1", "n2", "n3", "flag"], 900, 300);
  const nodes = rec
    ? [
        ["Support agent asked", formatMoney(rec.wargAmount), "n1"],
        ["Warg approved", formatMoney(rec.wargAmount), "n2"],
        [`${rec.system} paid`, formatMoney(rec.systemAmount!), "n3"],
      ]
    : [];
  return (
    <Stage rootRef={ref} bare>
      <div className="mini-flow">
        {nodes.map(([k, v, cue], i) => (
          <div key={k} className="mini-flow__step">
            {i > 0 && <span className="mini-flow__link" data-on={has(cue!) || undefined} />}
            <div className="mini-flow__node" data-on={has(cue!) || undefined} data-bad={(i === 2 && has("flag")) || undefined}>
              <span className="text-small text-ink-secondary">{k}</span>
              <span className="tabular text-title text-ink">{v}</span>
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
  const { ref, has } = useLoop(["to", "click", "done", "leave"], 900, 900);
  return (
    <Stage rootRef={ref} pointer={<Pointer rootRef={ref} target={has("to") && !has("leave") ? "connect" : null} pressed={has("click")} leaving={has("leave")} who="priya" />}>
      <Head title="Payments and money" aside={<span className="text-small text-ink-secondary">Integrations</span>} />
      <ul className="flex flex-col gap-2 p-3">
        {PROVIDERS.map(([name, desc, on], i) => {
          const connected = on || (i === 1 && has("done"));
          return (
            <li key={name} className="flex items-center gap-3 rounded-card border border-border px-3 py-2.5">
              <MonoIcon name={name} size={36} />
              <span className="min-w-0 flex-1">
                <span className="block text-body font-medium text-ink">{name}</span>
                <span className="block truncate text-small text-ink-secondary">{desc}</span>
              </span>
              {connected ? (
                <span className="flex items-center gap-1.5 text-body text-approved">
                  <span className="size-1.5 rounded-full bg-approved-solid" />
                  Connected
                  <ChevronRight className="size-4 text-ink-secondary" />
                </span>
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
  const { ref, has } = useLoop(["e0", "e1", "e2", "e3"], 800, 400);
  if (!rec) return null;
  const who = getUser(rec.explanation!.by)?.name ?? "";
  const rows = [
    ["Asked", `Refund ${formatMoney(rec.wargAmount)}`],
    ["Approved", "By policy, within the agent's limit"],
    [`${rec.system} paid`, formatMoney(rec.systemAmount!)],
    [`Explained by ${who}`, rec.explanation!.note],
  ];
  return (
    <Stage rootRef={ref}>
      <Head title="October 2026" aside={<span className="text-small text-ink-secondary">Evidence</span>} />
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

/** Every month's report, a tile each: the open month first, then each signed month in turn. */
function MonthTilesMini() {
  const months = listAuditPeriods().slice(0, 6);
  const { ref, has } = useLoop(months.map((_, i) => `m${i}`), 450, 300);
  return (
    <Stage rootRef={ref} bare>
      <div className="mini-tiles">
        {months.map((p, i) => (
          <div key={p.period} className="mini-tile" data-on={has(`m${i}`) || undefined} data-open={!p.signedOff || undefined}>
            <span className="text-small text-ink-secondary">{formatPeriod(p.period)}</span>
            <span className={cn("flex items-center gap-1 text-body", p.signedOff ? "text-approved" : "text-ink")}>
              {p.signedOff ? <Check className="size-3.5" /> : null}
              {p.signedOff ? "Signed" : `${p.openItems} open`}
            </span>
            <Share2 className="mini-tile__share size-3.5" />
          </div>
        ))}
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
  months: { Piece: MonthTilesMini, tone: "ink" },
};
