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
  /** Scroll the element to the middle of its panel first. */
  scroll?: boolean;
  zoom?: number;
  out?: boolean;
  wait?: number;
};

/** Text helpers for tours: find the visible element whose text matches. */
export const byText = (doc: Document, selector: string, text: RegExp) =>
  [...doc.querySelectorAll(selector)].filter((e) => text.test((e.textContent ?? "").replace(/\s+/g, " ").trim()) && (e as HTMLElement).getClientRects().length > 0).pop();
/** The smallest visible element containing the text. */
export const smallest = (doc: Document, selector: string, text: RegExp) =>
  [...doc.querySelectorAll(selector)].filter((e) => text.test((e.textContent ?? "").replace(/\s+/g, " ")) && (e as HTMLElement).getClientRects().length > 0).sort((a, b) => (a.textContent?.length ?? 0) - (b.textContent?.length ?? 0))[0];


import { POLICY_RULE } from "@/lib/mock/landing";

const navLink = (d: Document, href: string) => d.querySelector(`a[href="${href}"]`);
const button = (d: Document, text: RegExp) => byText(d, "button", text);

/** Hero (Priya), looping, no camera: approve a refund with its reason, then walk Decisions, a customer, Agents. */
const heroTour: TourStep[] = [
  { find: (d) => byText(d, "li", /^Refund to Omar/), act: "click", wait: 1300 },
  { find: (d) => [...d.querySelectorAll("button")].filter((b) => /^Approve\s*A?$/.test(b.textContent?.trim() ?? "")).pop(), act: "click", wait: 1100 },
  { find: (d) => button(d, /^Confirm/), act: "click", wait: 1800 },
  { find: (d) => navLink(d, "/decisions"), act: "click", wait: 2400 },
  { find: (d) => navLink(d, "/customers"), act: "click", wait: 1400 },
  { find: (d) => d.querySelector('main a[href^="/customers/cus_"]'), act: "click", wait: 2600 },
  { find: (d) => navLink(d, "/agents"), act: "click", wait: 2400 },
  { find: (d) => navLink(d, "/approvals"), act: "click", wait: 2400 },
];

/** Approvals that learn (Marcus): the evidence for a higher limit, then Raise limit. */
const approvalsTour: TourStep[] = [
  { find: (d) => byText(d, "a, button", /^Review evidence$/), act: "hover", zoom: 1.44, wait: 1300 },
  { find: (d) => button(d, /^Raise limit$/), act: "click", wait: 1100 },
  { find: (d) => [...d.querySelectorAll('[role="dialog"] button')].filter((b) => /^Raise limit$/.test(b.textContent?.trim() ?? "")).pop(), act: "click", wait: 1800, out: true },
  { find: (d) => smallest(d, "div", /^Autonomy, weekly/), act: "hover", scroll: true, zoom: 1.4, wait: 1600, out: true },
];

/** Every agent, one place (Maya): every vendor's agents in one list, one starred to watch. */
const agentsTour: TourStep[] = [
  { find: (d) => smallest(d, "span, div", /^Limit suggestion$/), act: "hover", zoom: 1.46, wait: 1300 },
  { find: (d) => [...d.querySelectorAll('button[aria-label*="atch"]')][1], act: "click", wait: 1200, out: true },
  { find: (d) => button(d, /Shadow report/), act: "hover", wait: 900 },
];

/** Money that matches (Daniel): an exception that ran twice, opened to its reconciliation. */
const moneyTour: TourStep[] = [
  { find: (d) => smallest(d, "tr", /to Ines Moreau.*Executed twice|Ines Moreau/), act: "hover", scroll: true, zoom: 1.44, wait: 1000 },
  { find: (d) => smallest(d, "tr", /to Ines Moreau.*Executed twice|Ines Moreau/), act: "click", wait: 1200, out: true },
  { find: (d) => smallest(d, "td, div", /^Twice$/), act: "hover", zoom: 1.46, wait: 1800, out: true },
];

/** Every customer, every promise (Marcus): the overdue promise, from the banner to the commitment. */
const customersTour: TourStep[] = [
  { find: (d) => byText(d, "a, button", /^View commitment$/), act: "hover", zoom: 1.44, wait: 1100 },
  { find: (d) => byText(d, "a, button", /^View commitment$/), act: "click", wait: 1700, out: true },
];

/** Rules in plain English (Priya): a sentence becomes steps in the policy editor. */
const policiesTour: TourStep[] = [
  { find: (d) => d.querySelector("textarea"), act: { type: POLICY_RULE }, scroll: true, zoom: 1.44, wait: 1300 },
  { find: (d) => button(d, /^Add \d+ steps?$/), act: "click", wait: 1600, out: true },
  { find: (d) => button(d, /^Publish$/), act: "hover", wait: 900 },
];

/** Shadow mode (Maya): what Warg's policies would have done, before turning it on. */
const shadowTour: TourStep[] = [
  { find: (d) => smallest(d, "div", /^Would decide automatically/), act: "hover", zoom: 1.46, wait: 1500 },
  { find: (d) => smallest(d, "div", /^Approver time saved/), act: "hover", wait: 1300, out: true },
  { find: (d) => smallest(d, "tr", /Support agent/), act: "hover", scroll: true, zoom: 1.4, wait: 1500, out: true },
];

/** Month-end, already written (Leah): the month's report, then sharing it. */
const reportTour: TourStep[] = [
  { find: (d) => smallest(d, "tr, div", /^Items open\s*7$/), act: "hover", zoom: 1.46, wait: 1500, out: true },
  { find: (d) => smallest(d, "h2, h3, p, div", /^Money exceptions and resolutions/), act: "hover", scroll: true, zoom: 1.4, wait: 1500, out: true },
  { find: (d) => button(d, /Share with an auditor/), act: "hover", wait: 900 },
];

export const tours = { hero: heroTour, approvals: approvalsTour, agents: agentsTour, money: moneyTour, customers: customersTour, policies: policiesTour, shadow: shadowTour, report: reportTour };
export type TourName = keyof typeof tours;
