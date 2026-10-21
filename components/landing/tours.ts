/**
 * Tours through the real app, one per window on the landing page. Each finds things by what the app shows, the way
 * a person would, so the tour follows the product as it changes. A step whose element is not on screen is skipped.
 */
/**
 * One step of a tour through the real app. `find` locates the element in the app's document.
 * `zoom` moves the camera to it first (a scale), `"out"` returns to the wide shot after the step.
 * `act`: press it, rest the pointer on it, scroll it into view, or type text into it.
 */
export type TourStep = {
  find: (doc: Document) => Element | null | undefined;
  act?: "click" | "hover" | "scroll" | { type: string };
  /** Scroll the element to the middle of its panel first. Only while the camera is on the wide shot. */
  scroll?: boolean;
  /**
   * Camera: frame a region (or the element itself) at `zoom`, or return to the wide shot. Leave it out to keep
   * the current shot. The camera pans from shot to shot; the tour always ends on the wide shot.
   */
  shot?: "wide" | { zoom: number; find?: (doc: Document) => Element | null | undefined };
  wait?: number;
};

/** Text helpers for tours: find the visible element whose text matches. */
export const byText = (doc: Document, selector: string, text: RegExp) =>
  [...doc.querySelectorAll(selector)].filter((e) => text.test((e.textContent ?? "").replace(/\s+/g, " ").trim()) && (e as HTMLElement).getClientRects().length > 0).pop();
/** The smallest visible element containing the text. */
export const smallest = (doc: Document, selector: string, text: RegExp) =>
  [...doc.querySelectorAll(selector)].filter((e) => text.test((e.textContent ?? "").replace(/\s+/g, " ")) && (e as HTMLElement).getClientRects().length > 0).sort((a, b) => (a.textContent?.length ?? 0) - (b.textContent?.length ?? 0))[0];


import { POLICY_RULE } from "@/lib/mock/landing";

const firstIn = (d: Document, sel: string, n = 0) => [...d.querySelectorAll(sel)].filter((e) => (e as HTMLElement).getClientRects().length)[n];
const navLink = (d: Document, href: string) => d.querySelector(`a[href="${href}"]`);
const button = (d: Document, text: RegExp) => byText(d, "button", text);

/** Hero (Priya), looping, no camera: approve a refund with its reason, then walk Decisions, a customer, Agents. */
const heroTour: TourStep[] = [
  { find: (d) => byText(d, "li", /^Refund to Omar/), act: "click", wait: 900 },
  { find: (d) => [...d.querySelectorAll("button")].filter((b) => /^Approve\s*A?$/.test(b.textContent?.trim() ?? "")).pop(), act: "click", wait: 700 },
  { find: (d) => button(d, /^Confirm/), act: "click", wait: 1300 },
  { find: (d) => navLink(d, "/decisions"), act: "click", wait: 1500 },
  { find: (d) => navLink(d, "/customers"), act: "click", wait: 1000 },
  { find: (d) => firstIn(d, "#main tbody tr"), act: "click", wait: 1700 },
  { find: (d) => navLink(d, "/agents"), act: "click", wait: 1500 },
  { find: (d) => navLink(d, "/approvals"), act: "click", wait: 1500 },
];

/** The nearest bordered card or row around an element, so the camera frames a whole thing, not a word. */
const region = (el: Element | null | undefined) => (el?.closest("[class*='rounded-card'], [class*='rounded-dialog'], tr") as Element | null) ?? el;

/** Approvals that learn (Marcus): the case for a higher limit, raised, then the autonomy that follows. */
const approvalsTour: TourStep[] = [
  { find: (d) => byText(d, "a, button", /^Review evidence$/), act: "hover", shot: { zoom: 1.5, find: (d) => region(smallest(d, "div", /Raise the refund limit from/)) }, wait: 1200 },
  { find: (d) => button(d, /^Raise limit$/), act: "click", shot: "wide", wait: 1000 },
  { find: (d) => [...d.querySelectorAll('[role="dialog"] button')].filter((b) => /^Raise limit$/.test(b.textContent?.trim() ?? "")).pop(), act: "click", wait: 1500 },
  { find: (d) => smallest(d, "p, span, div", /^Autonomy, weekly$/), act: "hover", shot: { zoom: 1.32, find: (d) => region(smallest(d, "div", /^Autonomy, weekly/)) }, wait: 1500 },
];

/** Every agent, one place (Maya): agents from every vendor in one list; she watches one. */
const agentsTour: TourStep[] = [
  { find: (d) => smallest(d, "span, div", /^Limit suggestion$/), act: "hover", shot: { zoom: 1.5 }, wait: 1300 },
  { find: (d) => [...d.querySelectorAll('button[aria-label*="atch"]')][1], act: "click", shot: { zoom: 1.5 }, wait: 1300 },
  { find: (d) => button(d, /Shadow report/), act: "hover", shot: "wide", wait: 1000 },
];

/** Money that matches (Daniel): a refund executed twice, opened to its reconciliation. */
const moneyTour: TourStep[] = [
  { find: (d) => smallest(d, "tr", /Ines Moreau/), act: "scroll", wait: 500 },
  { find: (d) => smallest(d, "tr", /Ines Moreau/), act: "hover", shot: { zoom: 1.45 }, wait: 900 },
  { find: (d) => smallest(d, "tr", /Ines Moreau/), act: "click", wait: 1100 },
  { find: (d) => smallest(d, "td, div", /^Twice$/), act: "hover", shot: { zoom: 1.45, find: (d) => d.querySelector('[role="dialog"]') }, wait: 1500 },
];

/** Every customer, every promise (Marcus): the overdue promise, from the banner to the commitment. */
const customersTour: TourStep[] = [
  { find: (d) => byText(d, "a, button", /^View commitment$/), act: "hover", shot: { zoom: 1.45, find: (d) => smallest(d, "div", /promise to this customer is overdue/) }, wait: 1100 },
  { find: (d) => byText(d, "a, button", /^View commitment$/), act: "click", wait: 1300 },
  { find: (d) => smallest(d, "td, div", /^Ship replacement$/) ?? smallest(d, "tr", /Ship replacement/), act: "hover", shot: "wide", wait: 1500 },
];

/** Rules in plain English (Priya): a sentence becomes steps in the policy editor. */
const policiesTour: TourStep[] = [
  { find: (d) => d.querySelector("textarea"), act: "scroll", wait: 500 },
  { find: (d) => d.querySelector("textarea"), act: { type: POLICY_RULE }, shot: { zoom: 1.45, find: (d) => region(d.querySelector("textarea")) }, wait: 1000 },
  { find: (d) => button(d, /^Add \d+ steps?$/), act: "click", wait: 1500 },
  { find: (d) => button(d, /^Publish$/), act: "hover", shot: "wide", wait: 1000 },
];

/** Shadow mode (Maya): what Warg's policies would have done, before turning it on. */
const shadowTour: TourStep[] = [
  { find: (d) => smallest(d, "div", /^Would decide automatically/), act: "hover", shot: { zoom: 1.35 }, wait: 1300 },
  { find: (d) => smallest(d, "div", /^Approver time saved/), act: "hover", shot: { zoom: 1.35 }, wait: 1300 },
  { find: (d) => smallest(d, "tr", /Support agent/), act: "hover", shot: { zoom: 1.35, find: (d) => d.querySelector("table") }, wait: 1500 },
];

/** Month-end, already written (Leah): the month's report, then sharing it. */
const reportTour: TourStep[] = [
  { find: (d) => smallest(d, "tr, div", /^Items open\s*7$/), act: "hover", shot: { zoom: 1.4, find: (d) => region(smallest(d, "div", /^Money moved by agents/)) }, wait: 1500 },
  { find: (d) => smallest(d, "tr, div", /^Items resolved\s*16$/), act: "hover", wait: 1200 },
  { find: (d) => button(d, /Share with an auditor/), act: "hover", shot: "wide", wait: 1000 },
];

export const tours = { hero: heroTour, approvals: approvalsTour, agents: agentsTour, money: moneyTour, customers: customersTour, policies: policiesTour, shadow: shadowTour, report: reportTour };
export type TourName = keyof typeof tours;

/**
 * Hero, after the visitor takes over: each page has a short walk-through that plays when the visitor arrives on it
 * and rests for a moment, and again whenever they come back to it. Any movement from the visitor stops it at once.
 * Walk-throughs point and hover; the only clicks stay on the same page (a row, a tab).
 */
export const heroPageTours: { match: RegExp; steps: TourStep[] }[] = [
  { match: /^\/approvals/, steps: [
    { find: (d) => firstIn(d, "#main li", 1), act: "click", wait: 700 },
    { find: (d) => smallest(d, "p, div", /^Why this needs you$/), act: "hover", wait: 800 },
    { find: (d) => smallest(d, "p, div", /^If approved$/), act: "hover", wait: 700 },
    { find: (d) => [...d.querySelectorAll("button")].filter((b) => /^Approve\s*A?$/.test(b.textContent?.trim() ?? "")).pop(), act: "hover", wait: 800 },
  ] },
  { match: /^\/decisions/, steps: [
    { find: (d) => smallest(d, "div, span, p", /^Decided by policy/), act: "hover", wait: 700 },
    { find: (d) => byText(d, "button, [role=tab]", /^Waiting/), act: "click", wait: 800 },
    { find: (d) => firstIn(d, "#main tbody tr"), act: "hover", wait: 700 },
    { find: (d) => button(d, /^Export/), act: "hover", wait: 600 },
  ] },
  { match: /^\/customers\/cus_/, steps: [
    { find: (d) => smallest(d, "div", /promise to this customer is overdue/), act: "hover", wait: 800 },
    { find: (d) => smallest(d, "div", /^Net money to customer/), act: "hover", wait: 700 },
    { find: (d) => smallest(d, "div", /^Open items/), act: "hover", wait: 700 },
    { find: (d) => byText(d, "button, [role=tab]", /^Commitments/), act: "click", wait: 800 },
  ] },
  { match: /^\/customers/, steps: [
    { find: (d) => firstIn(d, "#main tbody tr"), act: "hover", wait: 600 },
    { find: (d) => firstIn(d, "#main tbody tr", 3), act: "hover", wait: 600 },
    { find: (d) => firstIn(d, "#main input"), act: "hover", wait: 600 },
  ] },
  { match: /^\/agents\/agt_/, steps: [
    { find: (d) => button(d, /^Raise limit$/), act: "hover", wait: 800 },
    { find: (d) => smallest(d, "p, span, div", /^Autonomy, weekly$/), act: "hover", wait: 800 },
    { find: (d) => byText(d, "button, [role=tab]", /^Limits/), act: "hover", wait: 600 },
  ] },
  { match: /^\/agents/, steps: [
    { find: (d) => smallest(d, "span, div", /^Limit suggestion$/), act: "hover", wait: 700 },
    { find: (d) => firstIn(d, "#main svg polyline"), act: "hover", wait: 600 },
    { find: (d) => button(d, /Shadow report/), act: "hover", wait: 600 },
    { find: (d) => button(d, /Connect agent/), act: "hover", wait: 700 },
  ] },
  { match: /^\/policies\/pol_/, steps: [
    { find: (d) => d.querySelector("textarea"), act: "hover", wait: 700 },
    { find: (d) => smallest(d, "div, button", /^When\s*A support agent proposes a refund/), act: "hover", wait: 700 },
    { find: (d) => button(d, /^Publish$/), act: "hover", wait: 700 },
  ] },
  { match: /^\/policies/, steps: [
    { find: (d) => firstIn(d, "#main a[href^='/policies/pol_']"), act: "hover", wait: 700 },
    { find: (d) => firstIn(d, "#main a[href^='/policies/pol_']", 1), act: "hover", wait: 600 },
    { find: (d) => button(d, /New policy/), act: "hover", wait: 700 },
  ] },
  { match: /^\/audits/, steps: [
    { find: (d) => smallest(d, "div", /^Money\s/), act: "hover", wait: 700 },
    { find: (d) => smallest(d, "tr", /Ines Moreau/), act: "hover", wait: 800 },
    { find: (d) => button(d, /Export report/), act: "hover", wait: 600 },
  ] },
  { match: /^\/shadow/, steps: [
    { find: (d) => smallest(d, "div", /^Would decide automatically/), act: "hover", wait: 700 },
    { find: (d) => smallest(d, "div", /^Money held for review/), act: "hover", wait: 700 },
    { find: (d) => smallest(d, "tr", /Support agent/), act: "hover", wait: 700 },
  ] },
  { match: /./, steps: [
    { find: (d) => firstIn(d, "#main button"), act: "hover", wait: 700 },
    { find: (d) => firstIn(d, "#main button", 1), act: "hover", wait: 700 },
    { find: (d) => firstIn(d, "#main a", 0), act: "hover", wait: 700 },
  ] },
];
