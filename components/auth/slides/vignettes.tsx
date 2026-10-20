"use client";

import NumberFlow from "@number-flow/react";
import {
  CheckCircle2,
  CircleCheck,
  Clock,
  GitBranch,
  ShieldCheck,
  TrendingUp,
  Zap,
} from "lucide-react";
import { useLayoutEffect, useMemo, useRef } from "react";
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
  listCommitments,
  listReconciliations,
  listWaitingActions,
  policyImpact,
  queueMarkers,
  queueTitle,
} from "@/lib/data";
import {
  formatCount,
  formatMoney,
  formatMoneyShort,
  formatPercent,
  formatShortDate,
  formatTime,
  waitedFor,
} from "@/lib/format";
import { parseRule, ruleNodes } from "@/lib/rule-parser";
import type { PolicyNode } from "@/lib/types";
import { useSlideTime } from "./clock";

/**
 * The onboarding carousel's visuals. Each slide is one whole product window, built from the product's own data and
 * parts, and plays one short demo on the carousel's clock. The demos differ on purpose: keys on Approvals, a live
 * event and a hover card on Customers, checks settling on Audits, a number that changes on Learning, a sentence that
 * becomes steps and moves the forecast on Policies, and a thread on Slack. Mockups render in light mode in both themes.
 */

export const slideDurations = {
  approvals: 7000,
  customers: 6600,
  audits: 6600,
  learning: 6400,
  policies: 7200,
  slack: 7200,
} as const;

// ---------------------------------------------------------------- Engine

/** `at(cue)` is true once the slide's clock has passed that cue. */
function useScript<K extends string>(cues: Record<K, number>) {
  const t = useSlideTime();
  return { t, at: (k: K) => t >= cues[k], since: (k: K) => t - cues[k] };
}

/** How much of `text` has been typed, at `msPerChar`, `ms` after typing began. */
const typedOf = (text: string, ms: number, msPerChar = 24) =>
  ms < 0
    ? ""
    : text.slice(0, Math.min(text.length, Math.floor(ms / msPerChar) + 1));

/**
 * Shows only whole rows. Every child of the list whose box would cross the viewport's edges (after the list's own
 * translateY) is marked `data-fit-out`, so no row is ever sliced by the window.
 */
function useFit(view: React.RefObject<HTMLElement | null>, dep: unknown) {
  useLayoutEffect(() => {
    const v = view.current;
    const list = v?.firstElementChild as HTMLElement | null;
    if (!v || !list) return;
    const run = () => {
      const shift = -Number(
        /translateY\((-?[\d.]+)px\)/.exec(list.style.transform)?.[1] ?? 0,
      );
      const pad = parseFloat(getComputedStyle(v).paddingBottom) || 0;
      const limit = v.clientHeight - pad;
      for (const c of Array.from(list.children) as HTMLElement[]) {
        const top = c.offsetTop - shift;
        const out = top < 0 || top + c.offsetHeight > limit;
        if (out) c.dataset.fitOut = "";
        else delete c.dataset.fitOut;
      }
    };
    run();
    const ro = new ResizeObserver(run);
    ro.observe(v);
    return () => ro.disconnect();
  }, [view, dep]);
}

type Target = React.RefObject<HTMLElement | null>;

/** The demo pointer: starts below the window, travels to each target on an ease-in-out curve, gives under a press. */
function Cursor({
  target,
  pressed,
  text,
}: {
  target?: Target;
  pressed?: boolean;
  text?: boolean;
}) {
  const el = useRef<HTMLDivElement>(null);
  const placed = useRef(false);
  useLayoutEffect(() => {
    const c = el.current;
    const stage = c?.offsetParent as HTMLElement | null;
    if (!c || !stage) return;
    const s = stage.getBoundingClientRect();
    const k = stage.offsetWidth / (s.width || 1);
    const r = target?.current?.getBoundingClientRect();
    if (!r) return;
    // The first move starts just below the window, measured now that the window has its final height.
    if (!placed.current) {
      c.style.transform = `translate(${Math.round(stage.offsetWidth * 0.74)}px, ${stage.offsetHeight + 24}px)`;
      void c.offsetWidth;
      delete c.dataset.snap;
      placed.current = true;
    }
    const x =
      (r.left - s.left + (text ? Math.min(28, r.width / 2) : r.width * 0.58)) *
      k;
    const y = (r.top - s.top + r.height * 0.56) * k;
    c.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }, [target, text]);
  return (
    <div
      ref={el}
      aria-hidden
      data-snap=""
      data-pressed={pressed || undefined}
      className="v-cursor"
      style={{ transform: "translate(-64px, -64px)" }}
    >
      {text ? (
        <svg
          width="22"
          height="22"
          viewBox="0 0 22 22"
          style={{ transformOrigin: "11px 11px", translate: "-11px -11px" }}
        >
          <path
            d="M8 3.5h2.2c.5 0 .8.4.8.8v13.4c0 .4-.3.8-.8.8H8M14 3.5h-2.2c-.5 0-.8.4-.8.8v13.4c0 .4.3.8.8.8H14"
            fill="none"
            className="stroke-panel"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M8 3.5h2.2c.5 0 .8.4.8.8v13.4c0 .4-.3.8-.8.8H8M14 3.5h-2.2c-.5 0-.8.4-.8.8v13.4c0 .4.3.8.8.8H14"
            fill="none"
            className="stroke-ink"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <svg
          width="22"
          height="22"
          viewBox="0 0 22 22"
          style={{ translate: "-3px -2px" }}
        >
          <path
            d="M3 2v15.6l4.3-4.1 2.7 6.2 2.9-1.3-2.7-6.1h6.1z"
            className="fill-ink stroke-panel"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Frame

/** Below this height the window scales down instead of shrinking, so its content never crowds. */
const WINDOW_MIN = 540;

/**
 * The window, whole: it fills the stage with every edge and corner in view. On a short screen it keeps its minimum
 * height and scales down to fit rather than being cut.
 */
function Stage({
  icon,
  title,
  meta,
  children,
  over,
}: {
  icon: React.ReactNode;
  title: string;
  meta?: React.ReactNode;
  children: React.ReactNode;
  over?: React.ReactNode;
}) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const win = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const o = outer.current;
    const n = inner.current;
    const w = win.current;
    if (!o || !n || !w) return;
    const fit = () => {
      const avail =
        o.clientHeight -
        parseFloat(getComputedStyle(o).paddingTop) -
        parseFloat(getComputedStyle(o).paddingBottom);
      w.style.height = `${Math.max(WINDOW_MIN, Math.floor(avail))}px`;
      n.style.transform =
        avail < WINDOW_MIN ? `scale(${(avail / WINDOW_MIN).toFixed(3)})` : "";
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(o);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={outer} className="h-full w-full pb-7 pt-9">
      <div ref={inner} className="relative origin-top">
        <div
          ref={win}
          style={{ height: WINDOW_MIN }}
          className="flex w-full flex-col overflow-hidden rounded-dialog border border-border bg-panel text-ink shadow-dialog"
        >
          <div className="flex h-12 shrink-0 items-center gap-2.5 border-b border-border px-5">
            <span className="flex text-ink-secondary [&_svg]:size-4">
              {icon}
            </span>
            <span className="text-heading font-medium">{title}</span>
            {meta && (
              <>
                <span aria-hidden className="h-4 w-px bg-border" />
                <span className="text-heading text-ink-secondary">{meta}</span>
              </>
            )}
          </div>
          <div className="relative min-h-0 flex-1">{children}</div>
        </div>
        {over}
      </div>
    </div>
  );
}

/** Delay and transform origin for an entrance. */
const css = (v: Record<string, string>) => v as React.CSSProperties;

const vendorName = (id?: string) =>
  id === "decagon" ? "Decagon" : id === "sierra" ? "Sierra" : undefined;

// ---------------------------------------------------------------- 1. Approvals: two keys, no pointer

const APPROVALS = {
  a1: 900,
  a1u: 1040,
  a1h: 1550,
  e1: 1900,
  e1u: 2040,
  e1h: 2550,
  x1: 2200,
  s1: 2450,
  a2: 3500,
  a2u: 3640,
  a2h: 4150,
  e2: 4500,
  e2u: 4640,
  e2h: 5150,
  x2: 4800,
  s2: 5050,
};
const REASONS = ["Damage confirmed in photos", "Within the quarter's budget"];

export function ApprovalsVignette() {
  const { at } = useScript(APPROVALS);
  const waiting = useMemo(() => listWaitingActions(), []);
  const queue = useMemo(
    () =>
      waiting
        .filter((a) => a.amount != null)
        .sort((a, b) =>
          a.id === "act_8NC3T" ? -1 : b.id === "act_8NC3T" ? 1 : 0,
        )
        .slice(0, 9),
    [waiting],
  );
  const view = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const decided = at("s2") ? 2 : at("s1") ? 1 : 0;
  const checked = (i: number) =>
    (i === 0 && at("e1u")) || (i === 1 && at("e2u"));
  const leaving = (i: number) => (i === 0 && at("x1")) || (i === 1 && at("x2"));
  const asking = at("a2") && !at("e2u") ? 1 : at("a1") && !at("e1u") ? 0 : -1;
  const approvePressed = (at("a1") && !at("a1u")) || (at("a2") && !at("a2u"));
  const enterPressed = (at("e1") && !at("e1u")) || (at("e2") && !at("e2u"));
  const key =
    at("e2") && !at("e2h")
      ? "Enter2"
      : at("a2") && !at("a2h")
        ? "A2"
        : at("e1") && !at("e1h")
          ? "Enter1"
          : at("a1") && !at("a1h")
            ? "A1"
            : null;

  // The decided row leaves and the queue moves up one row, so the next item lands under the same keys.
  useLayoutEffect(() => {
    const ul = list.current;
    const row = ul?.firstElementChild as HTMLElement | null;
    if (ul && row)
      ul.style.transform = `translateY(${-decided * (row.offsetHeight + 4)}px)`;
  }, [decided]);
  useFit(view, decided);

  return (
    <Stage
      icon={<Clock />}
      title="Approvals"
      meta={
        <>
          <NumberFlow value={waiting.length - decided} className="tabular" />{" "}
          waiting
        </>
      }
    >
      <div
        ref={view}
        className="absolute inset-0 overflow-hidden px-3 pb-20 pt-3"
      >
        <ul
          ref={list}
          className="flex flex-col gap-1 transition-transform duration-500 ease-[cubic-bezier(0.55,0,0.15,1)] motion-reduce:transition-none"
        >
          {queue.map((a, i) => {
            const agent = getAgent(a.agentId);
            const marker = queueMarkers(a).find((m) => m.kind !== "times_out");
            return (
              <li
                key={a.id}
                className={cn(
                  "flex items-center gap-3 rounded-card border px-3 py-3 transition-[opacity,transform,background-color,border-color] duration-300 ease-out",
                  i === decided
                    ? "border-border-strong bg-section"
                    : "border-transparent",
                  leaving(i) && "translate-x-6 opacity-0",
                )}
              >
                <AgentAvatar
                  id={a.agentId}
                  name={agent?.name ?? ""}
                  size={32}
                  vendor={vendorName(agent?.vendorId)}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-3">
                    <span className="min-w-0 flex-1 truncate text-body">
                      {queueTitle(a)}
                    </span>
                    <span className="tabular text-body font-medium">
                      {formatMoney(a.amount!)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-small text-ink-secondary">
                    <span>
                      {agent?.name}, {waitedFor(a.requestedAt)}
                    </span>
                    {marker && (
                      <span
                        className={cn(
                          "rounded-tiny px-1.5 text-label",
                          marker.kind === "new_customer"
                            ? "bg-accent-soft text-accent"
                            : "bg-waiting-tint text-waiting",
                        )}
                      >
                        {marker.label}
                      </span>
                    )}
                  </div>
                </div>
                <span className="relative size-5 shrink-0">
                  {i === decided && (
                    <span className="absolute inset-0 rounded-full border border-border-control" />
                  )}
                  {checked(i) && (
                    <span className="v-fill absolute inset-0 flex items-center justify-center rounded-full bg-approved-solid text-on-solid">
                      <CircleCheck className="size-3" aria-hidden />
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* The reason the product prefills, selected so Enter confirms it. */}
      {asking >= 0 && (
        <div
          key={asking}
          style={css({ "--o": "bottom center" })}
          className="v-pop absolute inset-x-0 bottom-18 z-10 mx-auto w-96 rounded-card border border-border bg-panel p-3 shadow-menu"
        >
          <p className="text-label text-ink-secondary">Reason</p>
          <div className="mt-1.5 flex h-9 items-center rounded-control border border-accent px-2.5 text-body">
            <span className="rounded-tiny bg-accent-soft">
              {REASONS[asking]}
            </span>
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-small text-ink-secondary">
            Press
            <span
              data-pressed={enterPressed || undefined}
              className="v-btn inline-flex"
            >
              <Kbd>Enter</Kbd>
            </span>
            to approve
          </p>
        </div>
      )}

      <div className="absolute inset-x-0 bottom-4 z-10 flex justify-center">
        <div className="flex items-center gap-1 rounded-full border border-border bg-panel p-1 text-ink shadow-bar">
          <span className="flex h-9 items-center gap-2 rounded-full border border-border px-4 text-body">
            Ask <Kbd>Q</Kbd>
          </span>
          <span className="flex h-9 items-center gap-2 rounded-full border border-border px-4 text-body">
            Reject <Kbd>R</Kbd>
          </span>
          <span
            data-pressed={approvePressed || undefined}
            className={cn(
              "v-btn flex h-9 items-center gap-2 rounded-full px-4 text-body font-medium text-primary-ink",
              asking >= 0 ? "bg-primary-hover" : "bg-primary",
            )}
          >
            Approve <Kbd tone="on-primary">A</Kbd>
          </span>
        </div>
      </div>

      {/* The key that was pressed, the way a screen recording shows keystrokes. */}
      {key && (
        <span
          key={key}
          style={css({ "--o": "bottom left" })}
          className="v-pop absolute bottom-5 left-5 z-10 flex h-8 min-w-8 items-center justify-center rounded-control bg-ink px-2.5 text-small font-medium text-ink-inverse"
        >
          {key.replace(/\d$/, "")}
        </span>
      )}
    </Stage>
  );
}

// ---------------------------------------------------------------- 2. Customers: a live event, then a hover card

const CUSTOMERS = { arrive: 900, move: 2300, hover: 3050 };

export function CustomersVignette() {
  const { at } = useScript(CUSTOMERS);
  const c = getCustomer("cus_7HX2Q")!;
  const events = useMemo(
    () =>
      [...getCustomerTimeline(c.id)]
        .sort((a, b) => b.at.localeCompare(a.at))
        .slice(0, 10),
    [c.id],
  );
  const promise = useMemo(
    () =>
      listCommitments().find(
        (m) => m.customerId === c.id && m.status === "overdue",
      ),
    [c.id],
  );
  const overdue = events.findIndex((e) => /commitment overdue/i.test(e.text));
  const view = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const row = useRef<HTMLLIElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const arrived = at("arrive");
  const hovering = at("hover");
  const linked = promise?.linkedDecisionId
    ? getDecision(promise.linkedDecisionId)
    : undefined;

  // The newest event arrives live: the timeline makes room for it from the top.
  useLayoutEffect(() => {
    const ol = list.current;
    const first = ol?.firstElementChild as HTMLElement | null;
    if (ol && first)
      ol.style.transform = arrived
        ? ""
        : `translateY(${-(first.offsetHeight + 4)}px)`;
  }, [arrived]);
  useFit(view, arrived);

  // The hover card opens under the row it describes.
  useLayoutEffect(() => {
    const r = row.current;
    const k = card.current;
    if (!r || !k) return;
    const parent = k.offsetParent as HTMLElement;
    const base = parent.getBoundingClientRect();
    const box = r.getBoundingClientRect();
    const scale = parent.offsetWidth / (base.width || 1);
    const below = (box.bottom - base.top) * scale + 6;
    const fits = below + k.offsetHeight <= parent.clientHeight - 12;
    k.style.top = `${Math.round(fits ? below : (box.top - base.top) * scale - k.offsetHeight - 6)}px`;
    k.style.setProperty("--o", fits ? "top left" : "bottom left");
  }, [hovering]);

  return (
    <Stage
      icon={<Avatar name={c.name} size={20} />}
      title={c.name}
      meta={`Customer since ${new Date(c.since).getFullYear()}`}
    >
      <div className="flex h-full flex-col">
        <div className="border-b border-waiting-border bg-waiting-tint px-5 py-3 text-body">
          1 promise is overdue: ship replacement was due Fri, Oct 16.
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
        <div
          ref={view}
          className="relative min-h-0 flex-1 overflow-hidden px-3 py-3"
        >
          <ol
            ref={list}
            className="flex flex-col gap-1 transition-transform duration-500 ease-[cubic-bezier(0.55,0,0.15,1)] motion-reduce:transition-none"
          >
            {events.map((e, i) => (
              <li
                key={e.id}
                ref={i === overdue ? row : undefined}
                className={cn(
                  "relative flex gap-3 rounded-card py-2 pl-5 pr-3 transition-[opacity,background-color] duration-300",
                  i === 0 && !arrived && "opacity-0",
                  i === 0 && arrived && "bg-accent-soft/50",
                  hovering && i === overdue && "bg-section",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-y-2.5 left-2 w-0.5 rounded-full",
                    e.actor.kind === "agent"
                      ? vendorRule[getAgent(e.actor.agentId)?.vendorId ?? ""]
                      : "bg-border",
                  )}
                />
                <ActorAvatar actor={e.actor} size={24} />
                <p className="min-w-0 flex-1 text-body text-ink">
                  {e.text}{" "}
                  <time className="text-small text-ink-secondary">
                    {i === 0
                      ? "Just now"
                      : `${formatShortDate(e.at)}, ${formatTime(e.at)}`}
                  </time>
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
      {hovering && promise && (
        <div
          ref={card}
          style={css({ "--o": "top left" })}
          className="v-pop absolute left-14 z-10 w-80 rounded-card border border-border bg-panel p-4 shadow-menu"
        >
          <div className="flex items-center gap-2">
            <span className="min-w-0 flex-1 text-body font-medium">
              {promise.text}
            </span>
            <Badge tone="waiting">Overdue</Badge>
          </div>
          <dl className="mt-3 grid grid-cols-[88px_1fr] gap-y-2 text-small">
            <dt className="text-ink-secondary">Promised by</dt>
            <dd className="flex items-center gap-1.5">
              <AgentAvatar
                id={promise.agentId}
                name={getAgent(promise.agentId)?.name ?? ""}
                size={16}
              />
              {getAgent(promise.agentId)?.name},{" "}
              {formatShortDate(promise.madeAt)}
            </dd>
            <dt className="text-ink-secondary">Due</dt>
            <dd>Fri, Oct 16</dd>
            {linked && (
              <>
                <dt className="text-ink-secondary">From</dt>
                <dd className="truncate">{linked.action.summary}</dd>
              </>
            )}
          </dl>
        </div>
      )}
      <Cursor target={at("move") ? row : undefined} />
    </Stage>
  );
}

// ---------------------------------------------------------------- 3. Audits: checks settle, then one exception

const AUDITS = {
  m1: 900,
  m2: 1500,
  move: 2400,
  hover: 3100,
  toButton: 3300,
  press: 3900,
  done: 4030,
};

export function AuditsVignette() {
  const { at } = useScript(AUDITS);
  const period = currentPeriod();
  const s = useMemo(() => auditSummary(period), [period]);
  const recs = useMemo(() => listReconciliations({ period }), [period]);
  const view = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLLIElement>(null);
  const resolve = useRef<HTMLSpanElement>(null);
  const pressed = at("press") && !at("done");
  const settled = (at("m2") ? 1 : 0) + (at("m1") ? 1 : 0);
  useFit(view, settled);

  const groups = [
    {
      key: "exception",
      label: "Exceptions",
      tone: "bg-rejected-tint text-rejected",
      rows: recs.filter((r) => r.status === "exception").slice(0, 3),
      count: s.money.exceptions - (at("done") ? 1 : 0),
    },
    {
      key: "pending",
      label: "Pending",
      tone: "bg-section text-ink-secondary",
      rows: recs.filter((r) => r.status === "pending").slice(0, 2),
      count: Math.max(0, s.money.pending - settled),
    },
    {
      key: "matched",
      label: "Matched",
      tone: "bg-approved-tint text-approved",
      rows: recs.filter((r) => r.status === "matched").slice(0, 3),
      count: s.money.matched + settled,
    },
  ];
  return (
    <Stage icon={<ShieldCheck />} title="Audits" meta="October 2026">
      <div className="flex h-full flex-col">
        <div className="grid grid-cols-3 gap-3 bg-sunken p-5">
          {[
            [
              "Money",
              formatMoneyShort(s.money.moved),
              <>
                <NumberFlow
                  value={s.money.matched + settled}
                  className="tabular"
                />{" "}
                matched
              </>,
            ],
            ["Customers", formatCount(s.customers.checked), "actions checked"],
            ["Commitments", formatCount(s.commitments.kept), "kept on time"],
          ].map(([k, v, sub]) => (
            <div
              key={String(k)}
              className="rounded-card border border-border bg-panel p-4"
            >
              <p className="text-body font-medium">{k}</p>
              <p className="mt-1.5 text-metric">{v}</p>
              <p className="mt-0.5 text-small text-ink-secondary">{sub}</p>
            </div>
          ))}
        </div>
        <div ref={view} className="relative min-h-0 flex-1 overflow-hidden">
          <ul>
            {groups.flatMap((g, gi) => [
              <li
                key={g.key}
                className={cn(
                  "flex h-9 items-center border-y border-border px-5 text-small transition-opacity",
                  g.tone,
                )}
              >
                {g.label}{" "}
                <NumberFlow
                  value={g.count}
                  className="tabular ml-1.5 text-ink"
                />
              </li>,
              ...g.rows.map((r, ri) => {
                const dec = getDecision(r.decisionId);
                const first = gi === 0 && ri === 0;
                const resolved = first && at("done");
                const nowMatched = g.key === "pending" && ri < settled;
                return (
                  <li
                    key={r.id}
                    ref={first ? row : undefined}
                    className={cn(
                      "flex h-11 items-center gap-3 border-b border-border px-5 text-body transition-[opacity,background-color] duration-200",
                      first && at("hover") && !resolved && "bg-section",
                    )}
                  >
                    <span
                      className={cn(
                        "min-w-0 flex-1 truncate",
                        (resolved || nowMatched) && "text-ink-secondary",
                      )}
                    >
                      {dec?.action.summary}
                    </span>
                    {first && !resolved && (
                      <span
                        ref={resolve}
                        data-pressed={pressed || undefined}
                        className={cn(
                          "v-btn flex h-7 items-center rounded-control border border-border-strong bg-panel px-2.5 text-small",
                          at("hover") ? "opacity-100" : "opacity-0",
                        )}
                      >
                        Resolve
                      </span>
                    )}
                    <span className="flex items-center gap-1.5 text-small text-ink-secondary">
                      <BrandLogo name={r.system} size={16} />
                      {r.system}
                    </span>
                    {resolved ? (
                      <Badge key="resolved" tone="approved" className="v-fill">
                        Resolved
                      </Badge>
                    ) : nowMatched ? (
                      <Badge key="matched" tone="approved" className="v-fill">
                        Matched
                      </Badge>
                    ) : (
                      <Badge
                        tone={
                          r.status === "exception"
                            ? "rejected"
                            : r.status === "pending"
                              ? "neutral"
                              : "approved"
                        }
                      >
                        {r.status === "exception"
                          ? "Exception"
                          : r.status === "pending"
                            ? "Pending"
                            : "Matched"}
                      </Badge>
                    )}
                  </li>
                );
              }),
            ])}
          </ul>
        </div>
      </div>
      <Cursor
        target={at("toButton") ? resolve : at("move") ? row : undefined}
        pressed={pressed}
      />
    </Stage>
  );
}

// ---------------------------------------------------------------- 4. Learning: the line draws, then the limit changes

const LEARNING = {
  suggest: 1900,
  move: 2400,
  hover: 3150,
  press: 3450,
  done: 3580,
};

export function LearningVignette() {
  const { at } = useScript(LEARNING);
  const weekly = useMemo(() => getWeeklyAutonomy("agt_support"), []);
  const stats = useMemo(() => getAgentStats("agt_support"), []);
  const sug = getLimitSuggestion("agt_support")!;
  const changes = useMemo(() => getLimitChanges("agt_support"), []);
  const limit = getAgent("agt_support")!.limits.find(
    (l) => l.actionTypeId === sug.actionTypeId,
  )!;
  const decided = getLimitRows("agt_support")[limit.actionTypeId]?.decided ?? 0;
  const raise = useRef<HTMLSpanElement>(null);
  const pressed = at("press") && !at("done");
  const idx = (iso: string) =>
    Math.max(
      0,
      weekly.findLastIndex((w) => w.start <= new Date(iso).toISOString()),
    );
  return (
    <Stage
      icon={<AgentAvatar id="agt_support" name="Support agent" size={20} />}
      title="Support agent"
      meta="Decagon"
    >
      <div className="grid grid-cols-2 divide-x divide-border border-b border-border">
        <div className="px-5 py-4">
          <p className="text-label text-ink-secondary">
            Decided by policy, 30 days
          </p>
          <p className="mt-1 text-metric">
            {formatPercent(stats.actions ? stats.byPolicy / stats.actions : 0)}
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-label text-ink-secondary">Actions, 30 days</p>
          <p className="mt-1 text-metric">{formatCount(stats.actions)}</p>
        </div>
      </div>
      <div className="px-5 pb-4 pt-4">
        <p className="mb-3 text-body font-medium">Autonomy, weekly</p>
        <LineChart
          preview
          animate
          label="Weekly autonomy"
          values={weekly.map((w) => w.value)}
          labels={weekly.map((w) => w.label)}
          min={0.3}
          max={0.8}
          height={150}
          markers={changes.map((c) => ({
            index: idx(c.at),
            label: c.label,
            tone: c.tone,
            when: formatShortDate(c.at),
          }))}
        />
      </div>
      <div className="border-t border-border px-5 py-4">
        <p className="mb-2 text-body font-medium">Limits</p>
        <div
          className={cn(
            "flex h-12 items-center gap-4 rounded-card border px-4 transition-colors duration-300",
            at("done")
              ? "border-approved-border bg-approved-tint"
              : at("suggest")
                ? "border-accent-border"
                : "border-border",
          )}
        >
          <span className="min-w-0 flex-1 text-body">
            {getActionType(limit.actionTypeId)?.label}
          </span>
          <span className="tabular text-body">
            <NumberFlow
              value={at("done") ? sug.to.value : limit.value}
              format={{ style: "currency", currency: "USD" }}
              locales="en-US"
              className="font-medium"
            />
            <span className="text-ink-secondary"> automatic</span>
          </span>
          <span className="flex w-36 justify-end">
            {at("done") ? (
              <span className="v-fill flex items-center gap-1.5 text-small text-approved">
                <CheckCircle2 className="size-4" aria-hidden />
                Raised
              </span>
            ) : at("suggest") ? (
              <span
                ref={raise}
                data-pressed={pressed || undefined}
                className={cn(
                  "v-btn v-in flex h-8 items-center whitespace-nowrap rounded-control px-3 text-small font-medium text-primary-ink",
                  at("hover") ? "bg-primary-hover" : "bg-primary",
                )}
              >
                Raise to {formatMoney(sug.to.value)}
              </span>
            ) : (
              <span className="tabular whitespace-nowrap text-body text-ink-secondary">
                {formatCount(decided)} decided
              </span>
            )}
          </span>
        </div>
        <p className="mt-2 flex h-5 items-center gap-1.5 text-small">
          {at("done") ? (
            <span key="done" className="v-in text-approved">
              Saved as a new policy version. The agent decides refunds up to{" "}
              {formatMoney(sug.to.value)} on its own.
            </span>
          ) : at("suggest") ? (
            <span
              key="why"
              className="v-in flex items-center gap-1.5 text-accent"
            >
              <TrendingUp className="size-3.5" aria-hidden />
              {sug.evidence.approved} of {sug.evidence.total} refunds over the
              limit were approved without changes
            </span>
          ) : null}
        </p>
      </div>
      <Cursor target={at("move") ? raise : undefined} pressed={pressed} />
    </Stage>
  );
}

// ---------------------------------------------------------------- 5. Policies: a sentence becomes steps, the forecast moves

const POLICIES = {
  move: 400,
  press: 1100,
  type: 1200,
  toAdd: 2800,
  hover: 3450,
  press2: 3650,
  add: 3780,
  impact: 4500,
};
const RULE = `Refunds over ${formatMoney(250)} to new customers go to Support leads.`;

/** Plain words for one parsed condition. */
function conditionText(field: string, operator: string, value: string) {
  const dir = operator === "gt" || operator === "gte" ? "over" : "under";
  if (field === "amount")
    return `amount is ${dir} ${formatMoney(Number(value))}`;
  if (field === "customer_tenure_years")
    return `tenure is ${dir} ${value} year${value === "1" ? "" : "s"}`;
  return `${field.replace(/_/g, " ")} is ${dir} ${value}`;
}

export function PoliciesVignette() {
  const { at, since } = useScript(POLICIES);
  const p = getPolicy("pol_refunds")!;
  const base = useMemo(() => p.nodes.slice(0, 3), [p]);
  const parsed = useMemo(() => parseRule(RULE), []);
  const before = useMemo(() => policyImpact(p, base).would, [p, base]);
  const after = useMemo(() => {
    let n = 0;
    const added: PolicyNode[] = ruleNodes(parsed, () => `r${n++}`);
    return policyImpact(p, [...base, ...added]).would;
  }, [p, base, parsed]);
  const field = useRef<HTMLDivElement>(null);
  const add = useRef<HTMLSpanElement>(null);
  const typed = typedOf(RULE, since("type"));
  const done = typed.length === RULE.length;
  const focused = at("press") && !at("add");
  const pressed = (at("press") && !at("type")) || (at("press2") && !at("add"));
  const w = at("impact") ? after : before;
  const cond = parsed.conditions
    .map((c) => conditionText(c.field, c.operator, c.value))
    .join(" and ");
  const steps = [
    { icon: Zap, label: "When", text: "a support agent proposes a refund" },
    {
      icon: GitBranch,
      label: "If",
      text: `amount is over ${formatMoney(500)}`,
    },
    {
      icon: CircleCheck,
      label: "Then",
      text: "Send to Support leads",
      outcome: true,
    },
    ...(at("add")
      ? [
          { icon: GitBranch, label: "If", text: cond, added: true },
          {
            icon: CircleCheck,
            label: "Then",
            text: `Send to ${parsed.outcome?.target ?? "Support leads"}`,
            outcome: true,
            added: true,
          },
        ]
      : []),
  ] as {
    icon: typeof Zap;
    label: string;
    text: string;
    outcome?: boolean;
    added?: boolean;
  }[];

  return (
    <Stage
      icon={<ShieldCheck />}
      title={p.name}
      meta={`Version ${p.publishedVersion}`}
    >
      <div className="flex h-full flex-col">
        <div className="border-b border-border px-5 py-4">
          <p className="text-label text-ink-secondary">Write a rule</p>
          <div className="mt-2 flex items-center gap-2">
            <div
              ref={field}
              className={cn(
                "v-btn flex h-10 min-w-0 flex-1 items-center overflow-hidden rounded-control border px-3 text-body",
                focused ? "border-accent" : "border-border-strong",
              )}
            >
              {typed ? (
                <span className="truncate">{typed}</span>
              ) : (
                <span className="truncate text-ink-tertiary">
                  Refunds over an amount go to a team
                </span>
              )}
              {focused && (
                <span
                  aria-hidden
                  className="ml-px h-4.5 w-px shrink-0 bg-ink"
                />
              )}
            </div>
            <span
              ref={add}
              data-pressed={(at("press2") && !at("add")) || undefined}
              className={cn(
                "v-btn flex h-10 items-center rounded-control px-3.5 text-body font-medium",
                done
                  ? at("hover")
                    ? "bg-primary-hover text-primary-ink"
                    : "bg-primary text-primary-ink"
                  : "bg-section text-ink-tertiary",
              )}
            >
              Add steps
            </span>
          </div>
        </div>
        <div className="dot-grid flex min-h-0 flex-1 flex-col items-center bg-section px-5 py-4">
          {steps.map((s, i) => (
            <div
              key={`${s.label}${i}`}
              style={s.added ? css({ "--d": `${(i - 3) * 110}ms` }) : undefined}
              className={cn("flex flex-col items-center", s.added && "v-in")}
            >
              {i > 0 && (
                <span aria-hidden className="h-3 w-px bg-border-strong" />
              )}
              <div
                className={cn(
                  "flex h-11 items-center gap-2.5 border bg-panel px-3",
                  s.outcome
                    ? "rounded-full pr-4"
                    : "w-full max-w-110 rounded-card",
                  s.added ? "border-accent-border" : "border-border",
                )}
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border text-ink-secondary [&_svg]:size-3.5">
                  <s.icon aria-hidden />
                </span>
                <span className="text-body">
                  {!s.outcome && (
                    <span className="text-ink-secondary">{s.label} </span>
                  )}
                  {s.text}
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="border-t border-border px-5 py-4">
          <div className="flex items-baseline justify-between">
            <p className="text-body font-medium">
              Last 30 days with this policy
            </p>
            {at("impact") && after.people !== before.people && (
              <span className="v-in text-small text-waiting">
                {formatCount(Math.abs(after.people - before.people))} more{" "}
                {after.people - before.people === 1
                  ? "refund goes"
                  : "refunds go"}{" "}
                to a person
              </span>
            )}
          </div>
          <div className="relative mt-3 h-2 overflow-hidden rounded-full bg-waiting-solid">
            <span
              className="absolute inset-0 origin-left bg-approved-solid transition-transform duration-700 ease-[cubic-bezier(0.55,0,0.15,1)]"
              style={{ transform: `scaleX(${w.automatic / (w.total || 1)})` }}
            />
          </div>
          <div className="mt-2.5 flex gap-6 text-small">
            <span className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="size-2 rounded-full bg-approved-solid"
              />
              Decided by policy{" "}
              <NumberFlow value={w.automatic} className="tabular font-medium" />
            </span>
            <span className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="size-2 rounded-full bg-waiting-solid"
              />
              Sent to a person{" "}
              <NumberFlow value={w.people} className="tabular font-medium" />
            </span>
          </div>
        </div>
      </div>
      <Cursor
        target={at("toAdd") ? add : at("move") ? field : undefined}
        text={!at("toAdd")}
        pressed={pressed}
      />
    </Stage>
  );
}

// ---------------------------------------------------------------- 6. Slack: the request arrives, a reason, a reply

const SLACK = {
  arrive: 500,
  move: 1300,
  press: 2000,
  type: 2100,
  toApprove: 3100,
  hover: 3750,
  press2: 3950,
  done: 4080,
  reply: 4700,
};
const REASON = "Photos confirm the split seam.";

export function SlackVignette() {
  const { at, since } = useScript(SLACK);
  const a = useMemo(
    () => listWaitingActions().find((x) => x.id === "act_8NC3T")!,
    [],
  );
  const field = useRef<HTMLDivElement>(null);
  const approve = useRef<HTMLSpanElement>(null);
  const typed = typedOf(REASON, since("type"), 26);
  const focused = at("press") && !at("toApprove");
  const pressed = (at("press") && !at("type")) || (at("press2") && !at("done"));
  return (
    <Stage
      icon={<BrandLogo name="Slack" size={16} />}
      title="#approvals"
      meta="Fieldstone"
    >
      <div className="flex h-full flex-col">
        <div className="flex min-h-0 flex-1 flex-col justify-end gap-5 overflow-hidden px-5 pb-4">
          <div className="pb-2">
            <p className="text-heading font-semibold">#approvals</p>
            <p className="mt-1 text-small text-ink-secondary">
              Warg posts every action that needs a person here. Decide in the
              thread, and it lands on the record.
            </p>
          </div>
          <div className="flex items-center gap-3 text-label text-ink-secondary">
            <span className="h-px flex-1 bg-border" />
            Today
            <span className="h-px flex-1 bg-border" />
          </div>
          <div className="flex gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-control border border-border">
              <WargMark size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-body">
                <b className="font-semibold">Warg</b>{" "}
                <span className="text-small text-ink-secondary">1:52 PM</span>
              </p>
              <div className="mt-2 flex items-center gap-2.5 rounded-card border border-border bg-section px-4 py-3">
                <AgentAvatar id="agt_sales" name="Sales agent" size={24} />
                <span className="min-w-0 flex-1 truncate text-body">
                  Give 12% discount to Harbor &amp; Pine Inns
                </span>
                <span className="flex items-center gap-1 text-small text-approved">
                  <CheckCircle2 className="size-3.5" aria-hidden />
                  Approved by Daniel Okafor
                </span>
              </div>
            </div>
          </div>
          {at("arrive") && (
            <div className="v-in flex gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-control border border-border">
                <WargMark size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-body">
                  <b className="font-semibold">Warg</b>{" "}
                  <span className="text-small text-ink-secondary">2:24 PM</span>
                </p>
                <div className="mt-2 rounded-card border border-border p-4">
                  <div className="flex items-center gap-2.5">
                    <AgentAvatar
                      id={a.agentId}
                      name="Support agent"
                      size={24}
                    />
                    <span className="text-body font-medium">{a.summary}</span>
                  </div>
                  <p className="mt-2 text-small text-ink-secondary">
                    {a.whyNeedsYou} Damage confirmed in four photos.
                  </p>
                  {at("done") ? (
                    <p className="v-in mt-3 flex items-center gap-1.5 text-small text-approved">
                      <CheckCircle2 className="size-3.5 shrink-0" aria-hidden />
                      Approved by Maya Chen: {REASON}
                    </p>
                  ) : (
                    <>
                      <div
                        ref={field}
                        className={cn(
                          "v-btn mt-3 flex h-9 items-center rounded-control border px-3 text-small",
                          focused ? "border-accent" : "border-border-strong",
                        )}
                      >
                        {typed ? (
                          <span className="text-ink">{typed}</span>
                        ) : (
                          <span className="text-ink-secondary">
                            Add a reason
                          </span>
                        )}
                        {focused && (
                          <span aria-hidden className="ml-px h-4 w-px bg-ink" />
                        )}
                      </div>
                      <div className="mt-3 flex gap-2">
                        <span
                          ref={approve}
                          data-pressed={
                            (at("press2") && !at("done")) || undefined
                          }
                          className={cn(
                            "v-btn flex h-8 items-center rounded-control px-3.5 text-small font-medium text-on-solid",
                            at("hover") ? "bg-approved" : "bg-approved-solid",
                          )}
                        >
                          Approve
                        </span>
                        <span className="flex h-8 items-center rounded-control border border-border px-3.5 text-small">
                          Reject
                        </span>
                        <span className="flex h-8 items-center px-1 text-small text-ink-secondary underline decoration-1 underline-offset-3">
                          Open in Warg
                        </span>
                      </div>
                    </>
                  )}
                </div>
                {at("reply") && (
                  <div className="v-in mt-3 flex gap-3 border-l-2 border-border pl-4">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-control border border-border">
                      <WargMark size={13} />
                    </span>
                    <div>
                      <p className="text-body">
                        <b className="font-semibold">Warg</b>{" "}
                        <span className="text-small text-ink-secondary">
                          2:25 PM
                        </span>
                      </p>
                      <p className="mt-0.5 text-body">
                        Sent through Stripe. Recorded with Maya&apos;s reason as
                        dec_8NC3T.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        <div className="px-5 pb-5">
          <div className="flex h-11 items-center rounded-card border border-border-strong px-4 text-body text-ink-tertiary">
            Message #approvals
          </div>
        </div>
      </div>
      <Cursor
        target={at("toApprove") ? approve : at("move") ? field : undefined}
        text={!at("toApprove")}
        pressed={pressed}
      />
    </Stage>
  );
}
