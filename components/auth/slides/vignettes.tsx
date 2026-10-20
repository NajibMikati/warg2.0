"use client";

import NumberFlow from "@number-flow/react";
import { Ban, CheckCircle2, CircleCheck, Clock, GitBranch, Lock, ShieldCheck, TrendingUp, Zap } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/brand/brand-logo";
import { WargMark } from "@/components/brand/warg-mark";
import { vendorRule } from "@/components/brand/vendor-rule";
import { ActorAvatar } from "@/components/shell/actor";
import { AgentAvatar, Avatar, Badge, Kbd, LineChart } from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  auditSummary,
  currentPeriod,
  getAgent,
  getAgentStats,
  getCustomer,
  getCustomerTimeline,
  getDecision,
  getActionType,
  getLimitChanges,
  getLimitRows,
  getLimitSuggestion,
  getPolicy,
  getWeeklyAutonomy,
  listReconciliations,
  listWaitingActions,
  policyImpact,
  queueMarkers,
  queueTitle,
} from "@/lib/data";
import { formatCount, formatMoney, formatMoneyShort, formatPercent, formatShortDate, formatTime, waitedFor } from "@/lib/format";
import { parseRule } from "@/lib/rule-parser";

/**
 * The onboarding carousel's visuals: one product window per slide, built from the product's own data and parts at
 * its real sizes. Each slide plays one short scripted session, like a product demo: a pointer moves to a real
 * control, presses it, and the product answers. It plays once and rests. Mockups render in light mode in both themes.
 */

// ---------------------------------------------------------------- Script engine

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Plays a slide's cues once, from when it mounts. `at(cue)` is true once that cue's time has passed. Reduced motion jumps to the end. */
function useScript<K extends string>(cues: Record<K, number>) {
  const [now, setNow] = useState(-1);
  useEffect(() => {
    if (reducedMotion()) {
      const t = window.setTimeout(() => setNow(Infinity), 0);
      return () => window.clearTimeout(t);
    }
    const ts = [...new Set(Object.values<number>(cues))].map((ms) => window.setTimeout(() => setNow((n) => Math.max(n, ms)), ms));
    return () => ts.forEach((t) => window.clearTimeout(t));
  }, [cues]);
  return (k: K) => now >= cues[k];
}

/** Types `text` one character at a time once `start` is true. */
function useTyped(text: string, start: boolean, msPerChar = 26) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!start) return;
    if (reducedMotion()) {
      const t = window.setTimeout(() => setN(text.length), 0);
      return () => window.clearTimeout(t);
    }
    const id = window.setInterval(() => setN((x) => Math.min(text.length, x + 1)), msPerChar);
    return () => window.clearInterval(id);
  }, [start, text, msPerChar]);
  return text.slice(0, n);
}

type Target = React.RefObject<HTMLElement | null>;

/**
 * The demo pointer. It starts below the window, travels to each target on an ease-in-out curve, and shrinks slightly
 * while pressed. Positions are measured against the stage, so they hold while the slide is still settling.
 */
function Cursor({ target, pressed, text }: { target?: Target; pressed?: boolean; text?: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  const placed = useRef(false);
  useLayoutEffect(() => {
    const c = el.current;
    const stage = c?.offsetParent as HTMLElement | null;
    if (!c || !stage) return;
    const s = stage.getBoundingClientRect();
    const k = stage.offsetWidth / (s.width || 1);
    const t = target?.current?.getBoundingClientRect();
    const x = t ? (t.left - s.left + (text ? Math.min(28, t.width / 2) : t.width * 0.58)) * k : stage.offsetWidth * 0.78;
    const y = t ? (t.top - s.top + t.height * 0.55) * k : stage.offsetHeight + 16;
    c.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    if (!placed.current) {
      c.dataset.snap = "";
      void c.offsetWidth;
      delete c.dataset.snap;
      placed.current = true;
    }
  }, [target, text]);
  return (
    <div ref={el} aria-hidden data-snap="" data-pressed={pressed || undefined} className="v-cursor">
      {text ? (
        <svg width="22" height="22" viewBox="0 0 22 22" style={{ transformOrigin: "11px 11px", translate: "-11px -11px" }}>
          <path d="M8 3.5h2.2c.5 0 .8.4.8.8v13.4c0 .4-.3.8-.8.8H8M14 3.5h-2.2c-.5 0-.8.4-.8.8v13.4c0 .4.3.8.8.8H14" fill="none" className="stroke-panel" strokeWidth="3" strokeLinecap="round" />
          <path d="M8 3.5h2.2c.5 0 .8.4.8.8v13.4c0 .4-.3.8-.8.8H8M14 3.5h-2.2c-.5 0-.8.4-.8.8v13.4c0 .4.3.8.8.8H14" fill="none" className="stroke-ink" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      ) : (
        <svg width="22" height="22" viewBox="0 0 22 22" style={{ translate: "-3px -2px" }}>
          <path d="M3 2v15.6l4.3-4.1 2.7 6.2 2.9-1.3-2.7-6.1h6.1z" className="fill-ink stroke-panel" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Frame

function Window({ icon, title, meta, children }: { icon: React.ReactNode; title: string; meta?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="min-h-160 w-full overflow-hidden rounded-dialog border border-border bg-panel text-ink shadow-dialog">
      <div className="flex h-12 items-center gap-2.5 border-b border-border px-5">
        <span className="flex text-ink-secondary [&_svg]:size-4">{icon}</span>
        <span className="text-heading font-medium">{title}</span>
        {meta && (
          <>
            <span aria-hidden className="h-4 w-px bg-border" />
            <span className="text-heading text-ink-secondary">{meta}</span>
          </>
        )}
      </div>
      {children}
    </div>
  );
}

/** Delay for an entrance inside one step, so related parts arrive in order. */
const d = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

/** The card that sits over the window's top right corner: the outcome of the slide's session. */
function Accent({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("v-pop absolute -top-1 right-8 z-10 rounded-card border border-border bg-panel px-4 py-3 text-ink shadow-dialog", className)}>{children}</div>;
}

/** The slide's visible area: the window starts under the headline and runs off the bottom. */
function Stage({ children }: { children: React.ReactNode }) {
  return <div className="relative h-full w-full overflow-hidden pt-12">{children}</div>;
}

const vendorName = (id?: string) => (id === "decagon" ? "Decagon" : id === "sierra" ? "Sierra" : undefined);

// ---------------------------------------------------------------- 1. Approvals

const APPROVALS = { move: 500, hover: 1250, press: 1550, check: 1680, out: 1980, next: 2140, press2: 3500, check2: 3630, out2: 3930, next2: 4090 };

export function ApprovalsVignette() {
  const at = useScript(APPROVALS);
  const waiting = listWaitingActions();
  const queue = waiting
    .filter((a) => a.amount != null)
    .sort((a, b) => (a.id === "act_8NC3T" ? -1 : b.id === "act_8NC3T" ? 1 : 0))
    .slice(0, 10);
  const approve = useRef<HTMLSpanElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const decided = at("next2") ? 2 : at("next") ? 1 : 0;
  const checking = at("check2") ? 1 : at("check") ? 0 : -1;
  const gone = (i: number) => (i === 0 && at("out")) || (i === 1 && at("out2"));
  const pressed = (at("press") && !at("check")) || (at("press2") && !at("check2"));
  const last = queue[decided - 1];

  // The decided row leaves and the queue moves up by one row, so the next item lands under the same keys.
  useLayoutEffect(() => {
    const ul = list.current;
    const row = ul?.firstElementChild as HTMLElement | null;
    if (ul && row) ul.style.transform = `translateY(${-decided * (row.offsetHeight + 4)}px)`;
  }, [decided]);

  return (
    <Stage>
      {last && (
        <Accent key={last.id} className="flex items-center gap-3 border-approved-border">
          <CheckCircle2 className="size-5 text-approved-solid" aria-hidden />
          <div>
            <p className="text-body font-medium">Approved.</p>
            <p className="text-small text-ink-secondary">{queueTitle(last)}, on the record.</p>
          </div>
        </Accent>
      )}
      <Window
        icon={<Clock />}
        title="Approvals"
        meta={
          <>
            <NumberFlow value={waiting.length - decided} className="tabular" /> waiting
          </>
        }
      >
        <ul ref={list} className="flex flex-col gap-1 p-3 transition-transform duration-500 ease-[cubic-bezier(0.55,0,0.15,1)] motion-reduce:transition-none">
          {queue.map((a, i) => {
            const agent = getAgent(a.agentId);
            const marker = queueMarkers(a).find((m) => m.kind !== "times_out");
            return (
              <li
                key={a.id}
                className={cn(
                  "flex items-center gap-3 rounded-card border px-3 py-3 transition-[opacity,background-color,border-color] duration-200",
                  i === decided ? "border-border-strong bg-section" : "border-transparent",
                  gone(i) && "opacity-0",
                )}
              >
                <AgentAvatar id={a.agentId} name={agent?.name ?? ""} size={32} vendor={vendorName(agent?.vendorId)} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-3">
                    <span className="min-w-0 flex-1 truncate text-body">{queueTitle(a)}</span>
                    <span className="tabular text-body font-medium">{formatMoney(a.amount!)}</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-small text-ink-secondary">
                    <span>
                      {agent?.name}, {waitedFor(a.requestedAt)}
                    </span>
                    {marker && <span className={cn("rounded-tiny px-1.5 text-label", marker.kind === "new_customer" ? "bg-accent-soft text-accent" : "bg-waiting-tint text-waiting")}>{marker.label}</span>}
                  </div>
                </div>
                <span className="relative size-5 shrink-0">
                  {i === decided && <span className="absolute inset-0 rounded-full border border-border-control" />}
                  {i <= checking && (
                    <span className="v-fill absolute inset-0 flex items-center justify-center rounded-full bg-approved-solid text-on-solid">
                      <CircleCheck className="size-3" aria-hidden />
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </Window>
      <div className="absolute inset-x-0 bottom-6 z-10 flex justify-center">
        <div className="flex items-center gap-1 rounded-full border border-border bg-panel p-1 text-ink shadow-bar">
          <span className="flex h-9 items-center gap-2 rounded-full border border-border px-4 text-body">
            Ask <Kbd>Q</Kbd>
          </span>
          <span className="flex h-9 items-center gap-2 rounded-full border border-border px-4 text-body">
            Reject <Kbd>R</Kbd>
          </span>
          <span ref={approve} data-pressed={pressed || undefined} className={cn("v-btn flex h-9 items-center gap-2 rounded-full px-4 text-body font-medium text-primary-ink", at("hover") ? "bg-primary-hover" : "bg-primary")}>
            Approve <Kbd tone="on-primary">A</Kbd>
          </span>
        </div>
      </div>
      <Cursor target={at("move") ? approve : undefined} pressed={pressed} />
    </Stage>
  );
}

// ---------------------------------------------------------------- 2. Customers

const CUSTOMERS = { move: 500, press: 1400, open: 1530, accent: 2500 };

export function CustomersVignette() {
  const at = useScript(CUSTOMERS);
  const c = getCustomer("cus_7HX2Q")!;
  const events = [...getCustomerTimeline(c.id)].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 10);
  const overdue = events.findIndex((e) => /commitment overdue/i.test(e.text));
  const show = useRef<HTMLSpanElement>(null);
  const pressed = at("press") && !at("open");
  return (
    <Stage>
      {at("accent") && (
        <Accent className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <BrandLogo name="Decagon" size={24} />
            <BrandLogo name="Sierra" size={24} />
          </div>
          <div>
            <p className="text-body font-medium">Two vendors, one story</p>
            <p className="text-small text-ink-secondary">Every agent on one timeline</p>
          </div>
        </Accent>
      )}
      <Window icon={<Avatar name={c.name} size={20} />} title={c.name} meta={`Customer since ${new Date(c.since).getFullYear()}`}>
        <div className="flex items-center gap-3 border-b border-waiting-border bg-waiting-tint px-5 py-3 text-body">
          <span className="min-w-0 flex-1">1 promise is overdue: ship replacement was due Fri, Oct 16.</span>
          <span ref={show} data-pressed={pressed || undefined} className="v-btn flex h-7 items-center rounded-control border border-waiting-border bg-panel px-2.5 text-small">
            Show
          </span>
        </div>
        <div className="grid grid-cols-3 divide-x divide-border border-b border-border">
          {[
            ["Net money", formatMoney(c.moneyToCustomer.lifetime)],
            ["Open promises", String(c.openCommitments)],
            ["Agents", `${c.agentIds.length}, from 2 vendors`],
          ].map(([k, v]) => (
            <div key={k} className="px-5 py-3">
              <p className="text-label text-ink-secondary">{k}</p>
              <p className="tabular mt-0.5 text-body font-medium">{v}</p>
            </div>
          ))}
        </div>
        <ol className="flex flex-col gap-1 px-3 py-3">
          {events.map((e, i) => (
            <li
              key={e.id}
              className={cn(
                "v-btn relative flex gap-3 rounded-card border py-2 pl-5 pr-3",
                at("open") && i === overdue ? "border-waiting-border bg-waiting-tint" : "border-transparent",
                at("open") && i !== overdue && "opacity-45",
              )}
            >
              <span aria-hidden className={cn("absolute inset-y-2.5 left-2 w-0.5 rounded-full", e.actor.kind === "agent" ? vendorRule[getAgent(e.actor.agentId)?.vendorId ?? ""] : "bg-border")} />
              <ActorAvatar actor={e.actor} size={24} />
              <p className="min-w-0 flex-1 text-body text-ink">
                {e.text}{" "}
                <time className="text-small text-ink-secondary">
                  {formatShortDate(e.at)}, {formatTime(e.at)}
                </time>
              </p>
            </li>
          ))}
        </ol>
      </Window>
      <Cursor target={at("move") ? show : undefined} pressed={pressed} />
    </Stage>
  );
}

// ---------------------------------------------------------------- 3. Audits

const AUDITS = { move: 500, hover: 1250, toButton: 1450, press: 2050, done: 2180, accent: 3000 };

export function AuditsVignette() {
  const at = useScript(AUDITS);
  const period = currentPeriod();
  const s = auditSummary(period);
  const recs = listReconciliations({ period });
  const row = useRef<HTMLLIElement>(null);
  const resolve = useRef<HTMLSpanElement>(null);
  const pressed = at("press") && !at("done");
  const groups = [
    { label: "Exceptions", tone: "bg-rejected-tint text-rejected", rows: recs.filter((r) => r.status === "exception").slice(0, 4), count: s.money.exceptions - (at("done") ? 1 : 0) },
    { label: "Pending", tone: "bg-section text-ink-secondary", rows: recs.filter((r) => r.status === "pending").slice(0, 2), count: s.money.pending },
    { label: "Matched", tone: "bg-approved-tint text-approved", rows: recs.filter((r) => r.status === "matched").slice(0, 4), count: s.money.matched },
  ];
  return (
    <Stage>
      {at("accent") && (
        <Accent className="flex items-center gap-3 border-approved-border bg-approved-tint">
          <Avatar name="Priya Raman" size={32} />
          <div>
            <p className="text-body font-medium">September 2026 signed off</p>
            <p className="text-small text-ink-secondary">Prepared by Leah Novak, signed by Priya Raman</p>
          </div>
          <Lock className="size-4 text-approved" aria-hidden />
        </Accent>
      )}
      <Window icon={<ShieldCheck />} title="Audits" meta="October 2026">
        <div className="grid grid-cols-3 gap-3 bg-sunken p-5">
          {[
            ["Money", formatMoneyShort(s.money.moved), `${formatCount(s.money.matched)} matched`],
            ["Customers", formatCount(s.customers.checked), "actions checked"],
            ["Commitments", formatCount(s.commitments.kept), "kept on time"],
          ].map(([k, v, sub]) => (
            <div key={k} className="rounded-card border border-border bg-panel p-4">
              <p className="text-body font-medium">{k}</p>
              <p className="mt-1.5 text-metric">{v}</p>
              <p className="mt-0.5 text-small text-ink-secondary">{sub}</p>
            </div>
          ))}
        </div>
        {groups.map((g, gi) => (
          <div key={g.label}>
            <div className={cn("flex h-9 items-center border-y border-border px-5 text-small", g.tone)}>
              {g.label} <NumberFlow value={g.count} className="tabular ml-1.5 text-ink" />
            </div>
            <ul>
              {g.rows.map((r, ri) => {
                const dec = getDecision(r.decisionId);
                const first = gi === 0 && ri === 0;
                const resolved = first && at("done");
                return (
                  <li key={r.id} ref={first ? row : undefined} className={cn("v-btn flex h-11 items-center gap-3 border-b border-border px-5 text-body last:border-b-0", first && at("hover") && !resolved && "bg-section")}>
                    <span className={cn("min-w-0 flex-1 truncate", resolved && "text-ink-secondary")}>{dec?.action.summary}</span>
                    {first && !resolved && (
                      <span ref={resolve} data-pressed={pressed || undefined} className={cn("v-btn flex h-7 items-center rounded-control border border-border-strong bg-panel px-2.5 text-small", at("hover") ? "opacity-100" : "opacity-0")}>
                        Resolve
                      </span>
                    )}
                    <span className="flex items-center gap-1.5 text-small text-ink-secondary">
                      <BrandLogo name={r.system} size={16} />
                      {r.system}
                    </span>
                    {resolved ? (
                      <Badge tone="approved" className="v-fill">
                        Resolved
                      </Badge>
                    ) : (
                      <Badge tone={r.status === "exception" ? "rejected" : r.status === "pending" ? "neutral" : "approved"}>{r.status === "exception" ? "Exception" : r.status === "pending" ? "Pending" : "Matched"}</Badge>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </Window>
      <Cursor target={at("toButton") ? resolve : at("move") ? row : undefined} pressed={pressed} />
    </Stage>
  );
}

// ---------------------------------------------------------------- 4. Learning

const LEARNING = { suggest: 1600, move: 2000, hover: 2750, press: 3050, done: 3180 };

export function LearningVignette() {
  const at = useScript(LEARNING);
  const weekly = getWeeklyAutonomy("agt_support");
  const stats = getAgentStats("agt_support");
  const sug = getLimitSuggestion("agt_support")!;
  const changes = getLimitChanges("agt_support");
  const raise = useRef<HTMLSpanElement>(null);
  const pressed = at("press") && !at("done");
  const idx = (iso: string) => Math.max(0, weekly.findLastIndex((w) => w.start <= new Date(iso).toISOString()));
  return (
    <Stage>
      {at("suggest") && (
        <Accent className="w-92">
          {at("done") ? (
            <div key="done" className="v-fill flex items-center gap-3">
              <span className="flex size-8 items-center justify-center rounded-full bg-approved-tint text-approved">
                <CheckCircle2 className="size-4" aria-hidden />
              </span>
              <div>
                <p className="text-body font-medium">Refund limit raised to {formatMoney(sug.to.value)}</p>
                <p className="text-small text-ink-secondary">Saved as a new policy version</p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <span className="flex size-8 items-center justify-center rounded-full bg-accent-soft text-accent">
                  <TrendingUp className="size-4" aria-hidden />
                </span>
                <div>
                  <p className="text-body font-medium">Raise the refund limit to {formatMoney(sug.to.value)}?</p>
                  <p className="text-small text-ink-secondary">
                    {sug.evidence.approved} of {sug.evidence.total} approved without changes
                  </p>
                </div>
              </div>
              <div className="mt-3 flex justify-end gap-2">
                <span className="flex h-8 items-center rounded-control border border-border px-3 text-small">Not now</span>
                <span ref={raise} data-pressed={pressed || undefined} className={cn("v-btn flex h-8 items-center rounded-control px-3 text-small font-medium text-primary-ink", at("hover") ? "bg-primary-hover" : "bg-primary")}>
                  Raise limit
                </span>
              </div>
            </>
          )}
        </Accent>
      )}
      <Window icon={<AgentAvatar id="agt_support" name="Support agent" size={20} />} title="Support agent" meta="Decagon">
        <div className="grid grid-cols-2 divide-x divide-border border-b border-border">
          <div className="px-5 py-4">
            <p className="text-label text-ink-secondary">Decided by policy, 30 days</p>
            <p className="mt-1 text-metric">{formatPercent(stats.actions ? stats.byPolicy / stats.actions : 0)}</p>
          </div>
          <div className="px-5 py-4">
            <p className="text-label text-ink-secondary">Actions, 30 days</p>
            <p className="mt-1 text-metric">{formatCount(stats.actions)}</p>
          </div>
        </div>
        <div className="px-5 pb-5 pt-4">
          <p className="mb-3 text-body font-medium">Autonomy, weekly</p>
          <LineChart
            preview
            animate
            label="Weekly autonomy"
            values={weekly.map((w) => w.value)}
            labels={weekly.map((w) => w.label)}
            min={0.3}
            max={0.8}
            height={200}
            markers={changes.map((c) => ({ index: idx(c.at), label: c.label, tone: c.tone, when: formatShortDate(c.at) }))}
          />
        </div>
        <div className="border-t border-border px-5 py-4">
          <p className="mb-2 text-body font-medium">Limits</p>
          <ul className="flex flex-col gap-2">
            {getAgent("agt_support")!
              .limits.filter((l) => l.kind === "amount")
              .map((l) => {
                const r = getLimitRows("agt_support")[l.actionTypeId];
                const raised = at("done") && l.actionTypeId === sug.actionTypeId;
                return (
                  <li key={l.actionTypeId} className={cn("v-btn flex h-12 items-center gap-4 rounded-card border px-4 text-body", raised ? "border-approved-border bg-approved-tint" : "border-border")}>
                    <span className="min-w-0 flex-1">{getActionType(l.actionTypeId)?.label}</span>
                    <span className="tabular text-ink-secondary">{formatMoney(raised ? sug.to.value : l.value)} automatic</span>
                    <span className="tabular w-28 whitespace-nowrap text-right">{formatCount(r?.decided ?? 0)} decided</span>
                  </li>
                );
              })}
          </ul>
        </div>
      </Window>
      <Cursor target={at("move") ? raise : undefined} pressed={pressed} />
    </Stage>
  );
}

// ---------------------------------------------------------------- 5. Policies

const POLICIES = { move: 500, press: 1250, type: 1380, toAdd: 2500, hover: 3150, press2: 3400, add: 3530, accent: 4400 };
const RULE = `Refunds over ${formatMoney(5000)} are blocked.`;

/** The written rule, read by the same parser the policy editor uses. */
function ruleSteps() {
  const r = parseRule(RULE);
  const cond = r.conditions.map((c) => ({ icon: GitBranch, label: "If", text: `Amount is ${c.operator === "gt" ? "over" : "under"} ${formatMoney(Number(c.value))}`, outcome: false }));
  return [...cond, { icon: Ban, label: "Then", text: r.outcome?.outcome === "block" ? "Block" : "Send to Support leads", outcome: true }];
}

export function PoliciesVignette() {
  const at = useScript(POLICIES);
  const p = getPolicy("pol_refunds")!;
  const { would } = policyImpact(p, p.nodes);
  const field = useRef<HTMLDivElement>(null);
  const add = useRef<HTMLSpanElement>(null);
  const typed = useTyped(RULE, at("type"));
  const focused = at("press") && !at("add");
  const pressed = (at("press") && !at("type")) || (at("press2") && !at("add"));
  const steps = [
    { icon: Zap, label: "When", text: "A support agent proposes a refund", outcome: false },
    { icon: GitBranch, label: "If", text: `Amount is over ${formatMoney(500)}`, outcome: false },
    { icon: CircleCheck, label: "Then", text: "Send to Support leads", outcome: true },
  ];
  const added = at("add") ? ruleSteps() : [];
  return (
    <Stage>
      {at("accent") && (
        <Accent>
          <p className="text-body font-medium">
            Would decide {formatCount(would.automatic + would.safer)} of {formatCount(would.total)} on its own
          </p>
          <p className="text-small text-ink-secondary">Tested on the last 30 days, before you publish</p>
        </Accent>
      )}
      <Window icon={<ShieldCheck />} title={p.name} meta={`Version ${p.publishedVersion}`}>
        <div className="border-b border-border px-5 py-5">
          <p className="text-label text-ink-secondary">Write a rule</p>
          <div className="mt-2 flex items-center gap-2">
            <div ref={field} className={cn("v-btn flex h-10 min-w-0 flex-1 items-center rounded-control border px-3 text-body", focused ? "border-accent" : "border-border-strong")}>
              {typed ? <span className="truncate">{typed}</span> : <span className="truncate text-ink-tertiary">Refunds over an amount go to a team</span>}
              {focused && <span aria-hidden className="ml-px h-4.5 w-px shrink-0 bg-ink" />}
            </div>
            <span
              ref={add}
              data-pressed={(at("press2") && !at("add")) || undefined}
              className={cn("v-btn flex h-10 items-center rounded-control px-3.5 text-body font-medium", typed.length === RULE.length ? (at("hover") ? "bg-primary-hover text-primary-ink" : "bg-primary text-primary-ink") : "bg-section text-ink-tertiary")}
            >
              Add steps
            </span>
          </div>
        </div>
        <div className="dot-grid relative flex min-h-130 flex-col items-center bg-section px-5 py-8">
          {[...steps, ...added].map((s, i) => (
            <div key={`${s.label}${i}`} style={i >= steps.length ? d((i - steps.length) * 110) : undefined} className={cn("flex flex-col items-center", i >= steps.length && "v-in")}>
              {i > 0 && <span aria-hidden className="h-6 w-px bg-border-strong" />}
              <div className={cn("flex items-center gap-3 border bg-panel px-4", s.outcome ? "h-12 rounded-full" : "h-16 w-80 rounded-card", i >= steps.length ? "border-accent-border" : "border-border")}>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-ink-secondary [&_svg]:size-4">
                  <s.icon aria-hidden />
                </span>
                <span>
                  {!s.outcome && <span className="block text-label text-ink-secondary">{s.label}</span>}
                  <span className="block text-body">{s.text}</span>
                </span>
              </div>
            </div>
          ))}
        </div>
      </Window>
      <Cursor target={at("toAdd") ? add : at("move") ? field : undefined} text={!at("toAdd")} pressed={pressed} />
    </Stage>
  );
}

// ---------------------------------------------------------------- 6. Slack

const SLACK = { move: 500, press: 1250, type: 1380, toApprove: 2400, hover: 3050, press2: 3300, done: 3430, reply: 4000, accent: 4700 };
const REASON = "Photos confirm the split seam.";

export function SlackVignette() {
  const at = useScript(SLACK);
  const a = listWaitingActions().find((x) => x.id === "act_8NC3T")!;
  const field = useRef<HTMLDivElement>(null);
  const approve = useRef<HTMLSpanElement>(null);
  const typed = useTyped(REASON, at("type"));
  const focused = at("press") && !at("toApprove");
  const pressed = (at("press") && !at("type")) || (at("press2") && !at("done"));
  return (
    <Stage>
      {at("accent") && (
        <Accent className="flex items-center gap-3">
          <span className="flex size-8 items-center justify-center rounded-full bg-approved-tint text-approved">
            <ShieldCheck className="size-4" aria-hidden />
          </span>
          <div>
            <p className="text-body font-medium">On the record</p>
            <p className="text-small text-ink-secondary">With the reason, from Slack</p>
          </div>
        </Accent>
      )}
      <Window icon={<BrandLogo name="Slack" size={16} />} title="#approvals" meta="Fieldstone">
        <div className="flex flex-col gap-5 px-5 py-5">
          <div className="flex gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-control border border-border">
              <WargMark size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-body">
                <b className="font-semibold">Warg</b> <span className="text-small text-ink-secondary">1:52 PM</span>
              </p>
              <div className="mt-2 flex items-center gap-2.5 rounded-card border border-border bg-section px-4 py-3">
                <AgentAvatar id="agt_sales" name="Sales agent" size={24} />
                <span className="min-w-0 flex-1 truncate text-body">Give 12% discount to Harbor &amp; Pine Inns</span>
                <span className="flex items-center gap-1 text-small text-approved">
                  <CheckCircle2 className="size-3.5" aria-hidden />
                  Approved by Daniel Okafor
                </span>
              </div>
            </div>
          </div>
          <div className="flex gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-control border border-border">
              <WargMark size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-body">
                <b className="font-semibold">Warg</b> <span className="text-small text-ink-secondary">2:24 PM</span>
              </p>
              <div className="mt-2 rounded-card border border-border p-4">
                <div className="flex items-center gap-2.5">
                  <AgentAvatar id={a.agentId} name="Support agent" size={24} />
                  <span className="text-body font-medium">{a.summary}</span>
                </div>
                <p className="mt-2 text-small text-ink-secondary">{a.whyNeedsYou} Damage confirmed in four photos.</p>
                {at("done") ? (
                  <p className="v-in mt-3 flex items-center gap-1.5 text-small text-approved">
                    <CheckCircle2 className="size-3.5 shrink-0" aria-hidden />
                    Approved by Maya Chen: {REASON}
                  </p>
                ) : (
                  <>
                    <div ref={field} className={cn("v-btn mt-3 flex h-9 items-center rounded-control border px-3 text-small", focused ? "border-accent" : "border-border-strong")}>
                      {typed ? <span className="text-ink">{typed}</span> : <span className="text-ink-secondary">Add a reason</span>}
                      {focused && <span aria-hidden className="ml-px h-4 w-px bg-ink" />}
                    </div>
                    <div className="mt-3 flex gap-2">
                      <span ref={approve} data-pressed={(at("press2") && !at("done")) || undefined} className={cn("v-btn flex h-8 items-center rounded-control px-3.5 text-small font-medium text-on-solid", at("hover") ? "bg-approved" : "bg-approved-solid")}>
                        Approve
                      </span>
                      <span className="flex h-8 items-center rounded-control border border-border px-3.5 text-small">Reject</span>
                      <span className="flex h-8 items-center px-1 text-small text-ink-secondary underline decoration-1 underline-offset-3">Open in Warg</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
          {at("reply") && (
            <div className="v-in ml-12 flex gap-3 border-l-2 border-border pl-4">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-control border border-border">
                <WargMark size={13} />
              </span>
              <div>
                <p className="text-body">
                  <b className="font-semibold">Warg</b> <span className="text-small text-ink-secondary">2:25 PM</span>
                </p>
                <p className="mt-0.5 text-body">Sent through Stripe. Recorded with Maya&apos;s reason as dec_8NC3T.</p>
              </div>
            </div>
          )}
        </div>
      </Window>
      <Cursor target={at("toApprove") ? approve : at("move") ? field : undefined} text={!at("toApprove")} pressed={pressed} />
    </Stage>
  );
}
