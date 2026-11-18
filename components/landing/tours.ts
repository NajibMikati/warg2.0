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
export const byText = (doc: ParentNode, selector: string, text: RegExp) =>
  [...doc.querySelectorAll(selector)].filter((e) => text.test((e.textContent ?? "").replace(/\s+/g, " ").trim()) && (e as HTMLElement).getClientRects().length > 0).pop();
/** The smallest visible element containing the text. */
export const smallest = (doc: ParentNode, selector: string, text: RegExp) =>
  [...doc.querySelectorAll(selector)].filter((e) => text.test((e.textContent ?? "").replace(/\s+/g, " ")) && (e as HTMLElement).getClientRects().length > 0).sort((a, b) => (a.textContent?.length ?? 0) - (b.textContent?.length ?? 0))[0];


import { ASK_QUESTION, AUDITOR_EMAIL, MONEY_REASON, POLICY_RULE, SPEND_RULE, STORE_CREDIT_LIMIT } from "@/lib/mock/landing";

const firstIn = (d: Document, sel: string, n = 0) => [...d.querySelectorAll(sel)].filter((e) => (e as HTMLElement).getClientRects().length)[n];
const navLink = (d: Document, href: string) => d.querySelector(`a[href="${href}"]`);
const button = (d: Document, text: RegExp) => byText(d, "button", text);

/** Hero, looping, no camera: approve a refund with its reason, then walk Decisions, a customer, Agents. */
const heroTour: TourStep[] = [
  { find: (d) => byText(d, "li", /^Refund to Omar/), act: "click", wait: 800 },
  { find: (d) => smallest(d, "h2, h3, p, div", /^Why this needs you$/), act: "hover", wait: 1100 },
  { find: (d) => smallest(d, "h2, h3, p, div", /^If approved$/), act: "hover", wait: 900 },
  { find: (d) => [...d.querySelectorAll("button")].filter((b) => /^Approve\s*A?$/.test(b.textContent?.trim() ?? "")).pop(), act: "click", wait: 700 },
  { find: (d) => button(d, /^Confirm/), act: "click", wait: 1300 },
  { find: (d) => navLink(d, "/customers"), act: "click", wait: 900 },
  { find: (d) => firstIn(d, "#main tbody tr"), act: "click", wait: 1200 },
  { find: (d) => smallest(d, "div", /promise to this customer is overdue/), act: "hover", wait: 1200 },
  { find: (d) => navLink(d, "/agents"), act: "click", wait: 900 },
  { find: (d) => smallest(d, "span, div", /^Limit suggestion$/), act: "hover", wait: 1100 },
  { find: (d) => navLink(d, "/approvals"), act: "click", wait: 1200 },
];

/**
 * The card or row around an element, so the camera frames a whole thing a person would read, not a word. Climbs
 * until it reaches something card-sized (in the app's own pixels).
 */
/** The first open exception in the money checks table for a check. */
const openRow = (d: Document, check: RegExp) => [...d.querySelectorAll("tr")].find((t) => check.test(t.textContent ?? "") && /Exception/.test(t.textContent ?? "")) ?? null;
const region = (el: Element | null | undefined) => {
  let n = el;
  while (n && n.parentElement) {
    const r = n.getBoundingClientRect();
    const cls = typeof n.className === "string" ? n.className : "";
    if (r.width >= 220 && /rounded-(card|panel|dialog|control)|border/.test(cls)) return n;
    if (n.tagName === "TR" || n.getAttribute("role") === "dialog") return n;
    n = n.parentElement;
  }
  return el ?? null;
};
const dialog = (d: Document) => d.querySelector('[role="dialog"]');

/**
 * Approvals that learn. The point: Warg proposes a safer limit with its evidence, a person accepts in two
 * clicks, and the limit changes on the spot. Camera: gentle zooms on the proposal, the confirmation and the new limit.
 */
const approvalsTour: TourStep[] = [
  { find: (d) => byText(d, "a, button", /^Review evidence$/), act: "hover", shot: { zoom: 1.25, find: (d) => region(byText(d, "a, button", /^Review evidence$/)) }, wait: 1500 },
  { find: (d) => button(d, /^Raise limit$/), act: "click", wait: 900 },
  { find: (d) => [...(dialog(d)?.querySelectorAll("button") ?? [])].filter((b) => /^Raise limit$/.test(b.textContent?.trim() ?? "")).pop(), act: "click", shot: { zoom: 1.5, find: dialog }, wait: 1300 },
  { find: (d) => smallest(d, "span, div, p", /per refund$/), act: "hover", scroll: true, shot: { zoom: 1.25, find: (d) => region(smallest(d, "span, div, p", /per refund$/)) }, wait: 1800 },
  { find: (d) => smallest(d, "p, span, div", /^Autonomy, weekly/), act: "hover", shot: "wide", wait: 1400 },
];

/** The app's confirmation toast, and the shot that frames it: every story ends on its result. */
const toast = (d: Document) => d.querySelector("[data-sonner-toast]");
/** A toast slides and stacks as it lands, so a zoom on it would end up cutting it: results show on the wide shot. */
const toastShot = "wide" as const;
/** In a window a PDF never downloads: it opens as its page (components/shell/document-preview), read, then closed. */
const filePage = (d: Document) => d.querySelector("[data-document-preview] article");
const closeFile = (d: Document) => d.querySelector('[data-document-preview] button[aria-label="Close"]');

/**
 * Money that matches. Problem: a refund ran twice. Action: open it, see Stripe paid double, explain it.
 * Result: the exception is marked explained, with who and why, on the record.
 */
/** A button in the drawer or in a popover opened from it (popovers render outside the drawer). */
const inDialogButton = (d: Document, text: RegExp) => byText(d, "[role=dialog] button", text);
const moneyTour: TourStep[] = [
  { find: (d) => smallest(d, "div, span", /^Exceptions$/), act: "hover", shot: { zoom: 1.25, find: (d) => region(smallest(d, "div, span", /^Exceptions$/)) }, wait: 1300 },
  { find: (d) => smallest(d, "tr", /Ines Moreau/), act: "click", shot: "wide", wait: 1000 },
  { find: (d) => smallest(d, "span, td, div", /^Twice$/), act: "hover", shot: { zoom: 1.25, find: (d) => region(smallest(d, "span, td, div", /^Twice$/)) }, wait: 1500 },
  { find: (d) => inDialogButton(d, /^Mark as explained$/), act: "click", wait: 700 },
  { find: (d) => d.querySelector("[role=dialog] textarea"), act: { type: MONEY_REASON }, wait: 400 },
  { find: (d) => inDialogButton(d, /^Mark as explained$/), act: "click", wait: 900 },
  { find: (d) => dialog(d) && smallest(dialog(d)!, "span, div", /^Explained$/), act: "hover", wait: 1600 },
  { find: (d) => dialog(d) && smallest(dialog(d)!, "div, p", /^Explained by/), act: "hover", shot: "wide", wait: 1200 },
];

/**
 * Every customer, every promise. Problem: a promise to Dana slipped, and a goodwill payment waits. Action:
 * open it from her page and approve it. Result: the payment is sent, on the record.
 */
const customersTour: TourStep[] = [
  { find: (d) => smallest(d, "div, p", /promise to this customer is overdue/), act: "hover", shot: { zoom: 1.5 }, wait: 1500 },
  { find: (d) => smallest(d, "li, div", /^Ship replacement was due/), act: "hover", shot: "wide", wait: 1300 },
  { find: (d) => button(d, /^Decide$/), act: "click", wait: 1300 },
  { find: (d) => smallest(d, "h2, h3, p, div", /^Why this needs you$/), act: "hover", shot: { zoom: 1.35, find: (d) => region(smallest(d, "h2, h3, p, div", /^Why this needs you$/)) }, wait: 1400 },
  { find: (d) => [...d.querySelectorAll("button")].filter((b) => /^Approve\s*A?$/.test(b.textContent?.trim() ?? "")).pop(), act: "click", wait: 700 },
  { find: (d) => button(d, /^Confirm/), act: "click", shot: { zoom: 1.4, find: (d) => region(button(d, /^Confirm/)) }, wait: 600 },
  { find: toast, act: "hover", shot: toastShot, wait: 1800 },
  { find: (d) => smallest(d, "span, div, h1", /^Approvals$/), act: "hover", shot: "wide", wait: 900 },
];

/**
 * Try it on last month first. A report, so mostly reading: what Warg would have decided, where money would
 * have waited, by agent. It ends on the action the report is for: the PDF to forward.
 */
const shadowTour: TourStep[] = [
  { find: (d) => smallest(d, "div", /^Would decide automatically/), act: "hover", shot: { zoom: 1.6, find: (d) => region(smallest(d, "div", /^Would decide automatically/)) }, wait: 1400 },
  { find: (d) => smallest(d, "div", /^Money held for review/), act: "hover", shot: "wide", wait: 1300 },
  { find: (d) => smallest(d, "tr", /Support agent/), act: "hover", shot: "wide", wait: 1400 },
  { find: (d) => button(d, /Export PDF/), act: "click", shot: "wide", wait: 800 },
  { find: filePage, act: "hover", shot: "wide", wait: 2200 },
  { find: closeFile, act: "click", wait: 700 },
  { find: (d) => smallest(d, "h1, h2", /^Shadow report$/), act: "hover", shot: "wide", wait: 800 },
];


/**
 * Agents. Problem: a new Sierra agent is about to act with no rules around it. Action: connect it through
 * Warg, map its actions, set its limits. Result: every action it takes now routes through Warg.
 */
const agentsTour: TourStep[] = [
  { find: (d) => button(d, /Connect agent/), act: "click", shot: "wide", wait: 900 },
  { find: (d) => inDialogButton(d, /^Sierra/), act: "click", shot: "wide", wait: 700 },
  { find: (d) => inDialogButton(d, /^Next$/), act: "click", shot: "wide", wait: 800 },
  { find: (d) => inDialogButton(d, /^Connect Sierra/), act: "click", shot: "wide", wait: 1000 },
  { find: (d) => inDialogButton(d, /^Next$/), act: "click", shot: "wide", wait: 1300 },
  { find: (d) => inDialogButton(d, /^Next$/), act: "click", shot: "wide", wait: 1300 },
  { find: (d) => inDialogButton(d, /^Next$/), act: "click", shot: "wide", wait: 1300 },
  { find: (d) => inDialogButton(d, /^Connect agent$/), act: "click", shot: "wide", wait: 700 },
  // The wizard listens until the agent's first action arrives, and shows it: proof it now routes through Warg.
  { find: (d) => d.querySelector("[data-first-action]"), act: "hover", shot: "wide", wait: 2200 },
  { find: (d) => inDialogButton(d, /^Open agent$/), act: "hover", shot: "wide", wait: 900 },
];

/**
 * Policies. Problem: refunds to new customers need a person. Action: write it as a sentence, add the steps
 * Warg drafts, publish. Result: the new version is live.
 */
const policiesTour: TourStep[] = [
  { find: (d) => d.querySelector("textarea"), act: { type: POLICY_RULE }, shot: { zoom: 1.3, find: (d) => region(d.querySelector("textarea")) }, wait: 900 },
  { find: (d) => button(d, /^Add \d+ steps?$/), act: "click", wait: 1300 },
  { find: (d) => button(d, /^Publish$/), act: "click", shot: "wide", wait: 800 },
  { find: (d) => inDialogButton(d, /^Publish$/), act: "click", shot: { zoom: 1.4, find: dialog }, wait: 700 },
  { find: toast, act: "hover", shot: toastShot, wait: 1900 },
  { find: (d) => button(d, /^Publish$/), act: "hover", shot: "wide", wait: 800 },
];

/**
 * Reports. Problem: the auditor needs October, and seven items are still open. Action: share a read-only
 * link to the report. Result: the auditor can read it, and every view is logged.
 */
const reportTour: TourStep[] = [
  { find: (d) => smallest(d, "tr, div", /^Items open\s*\d+$/), act: "hover", shot: { zoom: 1.4, find: (d) => region(smallest(d, "div", /^Money moved by agents/)) }, wait: 1500 },
  { find: (d) => button(d, /Share with an auditor/), act: "click", shot: "wide", wait: 900 },
  { find: (d) => d.querySelector("[role=dialog] input[type=email]"), act: { type: AUDITOR_EMAIL }, shot: { zoom: 1.45, find: dialog }, wait: 500 },
  { find: (d) => inDialogButton(d, /^Create link$/), act: "click", wait: 700 },
  { find: toast, act: "hover", shot: toastShot, wait: 1900 },
  { find: (d) => button(d, /Share with an auditor/), act: "hover", shot: "wide", wait: 800 },
];

/** Approvals queue, for the approvals product page: the case, the reason, approved, on the record. */
const queueTour: TourStep[] = [
  { find: (d) => byText(d, "li", /^Refund to Omar/), act: "click", shot: "wide", wait: 900 },
  { find: (d) => smallest(d, "h2, h3, p, div", /^Why this needs you$/), act: "hover", shot: { zoom: 1.35, find: (d) => region(smallest(d, "h2, h3, p, div", /^Why this needs you$/)) }, wait: 1500 },
  { find: (d) => [...d.querySelectorAll("button")].filter((b) => /^Approve\s*A?$/.test(b.textContent?.trim() ?? "")).pop(), act: "click", wait: 700 },
  { find: (d) => button(d, /^Confirm/), act: "click", shot: { zoom: 1.4, find: (d) => region(button(d, /^Confirm/)) }, wait: 600 },
  { find: toast, act: "hover", shot: toastShot, wait: 1900 },
  { find: (d) => smallest(d, "span, div, h1", /^Approvals$/), act: "hover", shot: "wide", wait: 800 },
];

/* ------------------------------------------------------- Product page sections: the real screens, one story each */

/** Approval authority: Maya's limit is raised and saved, and Approvals routes by it at once. */
const authorityTour: TourStep[] = [
  { find: (d) => d.querySelector('input[aria-label^="Most Maya Chen"]'), act: "hover", shot: { zoom: 1.4, find: (d) => region(d.querySelector('input[aria-label^="Most Maya Chen"]')) }, wait: 1300 },
  { find: (d) => d.querySelector('input[aria-label^="Most Maya Chen"]'), act: { type: "5000" }, wait: 500 },
  { find: (d) => button(d, /^Save$/), act: "click", scroll: true, wait: 600 },
  { find: toast, act: "hover", shot: toastShot, wait: 1900 },
  { find: (d) => smallest(d, "h1, h2, div", /^Approval authority$/), act: "hover", shot: "wide", wait: 800 },
];

/** Agents: the list with its limit suggestion, narrowed to the agents being watched. */
const agentsListTour: TourStep[] = [
  { find: (d) => smallest(d, "span, div", /^Limit suggestion$/), act: "hover", shot: "wide", wait: 1400 },
  { find: (d) => button(d, /^Watching$/), act: "click", shot: "wide", wait: 1200 },
  { find: (d) => firstIn(d, "#main a[href^='/agents/agt_']"), act: "hover", shot: "wide", wait: 1300 },
  { find: (d) => button(d, /^Watching$/), act: "click", shot: "wide", wait: 900 },
];

/** A model change: the banner, then the limit tightening and coming back on the autonomy chart. */
const modelTour: TourStep[] = [
  { find: (d) => smallest(d, "div, p, span", /^Model changed/), act: "hover", shot: { zoom: 1.45, find: (d) => region(smallest(d, "div, p, span", /^Model changed/)) }, wait: 1600 },
  { find: (d) => smallest(d, "li, p, span, div", /^Oct 2: Model changed/), act: "hover", shot: "wide", wait: 1500 },
  { find: (d) => smallest(d, "li, p, span, div", /^Oct 5: Refund limit restored/), act: "hover", wait: 1500 },
  { find: (d) => smallest(d, "p, span, div", /^Autonomy, weekly/), act: "hover", shot: "wide", wait: 800 },
];

/**
 * Watch only for one agent. Opens on the agent's settings: the switch is brought into view, the camera closes in on
 * it, it is switched on and saved. The agent keeps running; Warg only records.
 */
const watchCard = (d: Document) => d.querySelector('[aria-label^="Watch only"]')?.closest<HTMLElement>(".rounded-card") ?? null;
const watchOnlyTour: TourStep[] = [
  // The settings open from their tab, by the pointer, never by the address.
  { find: (d) => tab(d, /^Settings$/), act: "click", scroll: true, wait: 900 },
  { find: watchCard, act: "hover", scroll: true, shot: "wide", wait: 900 },
  { find: (d) => d.querySelector('[aria-label^="Watch only"]'), act: "hover", shot: { zoom: 1.4, find: watchCard }, wait: 1100 },
  { find: (d) => d.querySelector('[aria-label^="Watch only"]'), act: "click", wait: 1000 },
  { find: (d) => button(d, /^Save$/), act: "click", scroll: true, shot: "wide", wait: 600 },
  { find: toast, act: "hover", shot: toastShot, wait: 1900 },
  { find: watchCard, act: "hover", scroll: true, shot: "wide", wait: 800 },
];

/** The policy editor: the sentence it is, and the steps Warg read from it. */
const policyStepsTour: TourStep[] = [
  { find: (d) => smallest(d, "h2, h3, p, div, span", /^The policy in one sentence$/), act: "hover", shot: { zoom: 1.4, find: (d) => region(smallest(d, "h2, h3, p, div, span", /^The policy in one sentence$/)) }, wait: 1600 },
  { find: (d) => smallest(d, "div, button", /^When\s*A support agent proposes a refund/), act: "hover", shot: "wide", wait: 1300 },
  { find: (d) => smallest(d, "div, button", /^If\s*Amount is over/), act: "hover", wait: 1100 },
  { find: (d) => smallest(d, "div, button", /Send to Support leads/), act: "hover", wait: 1100 },
  { find: (d) => tab(d, /^Editor$/), act: "hover", shot: "wide", wait: 800 },
];

/** Policies: every policy with what it decided on its own, narrowed to the action policies. */
const policiesListTour: TourStep[] = [
  { find: (d) => smallest(d, "div, span", /^Decided automatically$/), act: "hover", shot: "wide", wait: 1500 },
  { find: (d) => button(d, /^Customer checks$/), act: "click", shot: "wide", wait: 1300 },
  { find: (d) => button(d, /^Action policies$/), act: "click", wait: 1300 },
  { find: (d) => button(d, /^All$/), act: "click", wait: 800 },
];

/** Versions: every published version of the refund policy, who published it and what changed. */
const versionsTour: TourStep[] = [
  { find: (d) => tab(d, /^Versions$/), act: "click", wait: 1000 },
  { find: (d) => smallest(d, "tr", /^Version 4/), act: "hover", shot: "wide", wait: 1500 },
  { find: (d) => smallest(d, "tr", /^Version 2/), act: "hover", wait: 1400 },
  { find: (d) => tab(d, /^Editor$/), act: "click", shot: "wide", wait: 900 },
];

/** A customer's history, narrowed to the money, then the promises, then everything again. */
const historyTour: TourStep[] = [
  { find: (d) => smallest(d, "li, div", /Support agent \(Decagon\) told Dana Whitfield/), act: "hover", scroll: true, shot: { zoom: 1.35 }, wait: 1500 },
  { find: (d) => byText(d, "button[aria-pressed]", /^Money$/), act: "click", scroll: true, wait: 1200 },
  { find: (d) => byText(d, "button[aria-pressed]", /^Commitments$/), act: "click", scroll: true, wait: 1300 },
  { find: (d) => byText(d, "button[aria-pressed]", /^All$/), act: "click", scroll: true, shot: "wide", wait: 900 },
];

/** A refund paid at a different amount than approved: opened, the two amounts read, and given to someone to fix. */
const assignTour: TourStep[] = [
  { find: (d) => openRow(d, /Amount differs/), act: "click", shot: "wide", wait: 1000 },
  // The amount the payment system paid: the last cell of the Amount row.
  { find: (d) => (dialog(d) && smallest(dialog(d)!, "td, div, span", /^Amount$/))?.parentElement?.lastElementChild, act: "hover", shot: { zoom: 1.45, find: dialog }, wait: 1700 },
  { find: (d) => inDialogButton(d, /Choose a person/), act: "click", wait: 700 },
  { find: (d) => [...d.querySelectorAll("[role=option]")].find((o) => /Daniel Okafor/.test(o.textContent ?? "")), act: "click", wait: 1000 },
  { find: toast, act: "hover", shot: toastShot, wait: 1700 },
  { find: (d) => inDialogButton(d, /Download evidence pack/), act: "hover", shot: "wide", wait: 800 },
];

/** September's signed report: the totals, then the sign-off and its lock. */
const reportSignedTour: TourStep[] = [
  { find: (d) => smallest(d, "tr, div", /^Money moved by agents/), act: "hover", shot: "wide", wait: 1500 },
  { find: (d) => smallest(d, "p, div", /^Signed off by/), act: "hover", scroll: true, shot: { zoom: 1.4, find: (d) => region(smallest(d, "p, div", /^Signed off by/)) }, wait: 1800 },
  { find: (d) => d.querySelector('[aria-label="Locked"]'), act: "hover", wait: 1200 },
  { find: (d) => button(d, /Download PDF/), act: "hover", shot: "wide", wait: 800 },
];

/** Every month: the open one, then September opened from the list. */
const reportsTabTour: TourStep[] = [
  { find: (d) => tab(d, /^Reports$/), act: "click", wait: 1000 },
  { find: (d) => smallest(d, "tr", /^October 2026/), act: "hover", shot: "wide", wait: 1500 },
  { find: (d) => smallest(d, "tr", /^September 2026/), act: "click", wait: 1300 },
  { find: (d) => smallest(d, "h1, h2, div", /^Audit report, September 2026$/), act: "hover", shot: "wide", wait: 1300 },
];

/* -------------------------------------------------- Product page heroes: their own stories, not the landing's */

/** Approvals: before deciding a large purchase order, ask the agent a question. The item waits for its answer. */
const askTour: TourStep[] = [
  { find: (d) => smallest(d, "h2, h3, p, div", /^Why this needs you$/), act: "hover", shot: "wide", wait: 1500 },
  { find: (d) => [...d.querySelectorAll("button")].filter((b) => /^Ask\s*Q?$/.test(b.textContent?.trim() ?? "")).pop(), act: "click", wait: 700 },
  { find: (d) => d.querySelector('input[placeholder="What should the agent check?"]'), act: { type: ASK_QUESTION }, shot: { zoom: 1.4 }, wait: 500 },
  { find: (d) => [...d.querySelectorAll("button")].filter((b) => /^Send$/.test(b.textContent?.trim() ?? "") && (b as HTMLElement).getClientRects().length).pop(), act: "click", wait: 700 },
  { find: toast, act: "hover", shot: toastShot, wait: 1900 },
  { find: (d) => smallest(d, "span, div, h1", /^Approvals$/), act: "hover", shot: "wide", wait: 800 },
];

/** Agent limits: the store credit limit edited in place and saved. */
const limitEditTour: TourStep[] = [
  { find: (d) => smallest(d, "tr, div", /^Store credit/), act: "hover", scroll: true, shot: { zoom: 1.4 }, wait: 1300 },
  { find: (d) => d.querySelector('button[aria-label="Edit the Store credit limit"]'), act: "click", wait: 600 },
  { find: (d) => d.querySelector('input[aria-label="Automatic limit for Store credit"]'), act: { type: STORE_CREDIT_LIMIT }, wait: 500 },
  { find: (d) => d.querySelector('button[aria-label="Save limit"]') ?? button(d, /^Save limit$/), act: "click", wait: 800 },
  { find: (d) => inDialogButton(d, /^Raise limit$/), act: "click", wait: 700 },
  { find: toast, act: "hover", shot: toastShot, wait: 1700 },
  { find: (d) => smallest(d, "tr, div", /^Store credit/), act: "hover", shot: "wide", wait: 1600 },
  { find: (d) => tab(d, /^Limits$/), act: "hover", shot: "wide", wait: 800 },
];

/** Policies: a spend rule written as a sentence into Spend over limit, its steps added, and published. */
const spendTour: TourStep[] = [
  { find: (d) => d.querySelector("textarea"), act: { type: SPEND_RULE }, shot: { zoom: 1.4 }, wait: 900 },
  { find: (d) => button(d, /^Add \d+ steps?$/), act: "click", wait: 1300 },
  { find: (d) => button(d, /^Publish$/), act: "click", shot: "wide", wait: 800 },
  { find: (d) => inDialogButton(d, /^Publish$/), act: "click", wait: 700 },
  { find: toast, act: "hover", shot: toastShot, wait: 1900 },
  { find: (d) => tab(d, /^Editor$/), act: "hover", shot: "wide", wait: 800 },
];

/** Customers: a privacy request answered with one export of everything Warg holds about Dana. */
const dataRequestTour: TourStep[] = [
  { find: (d) => d.querySelector('button[aria-label^="More actions for Dana"]'), act: "click", wait: 700 },
  { find: (d) => [...d.querySelectorAll("[role=menuitem]")].find((m) => /Prepare data request/.test(m.textContent ?? "")), act: "click", wait: 900 },
  { find: (d) => dialog(d) && smallest(dialog(d)!, "h2, h3, p, div, span, legend", /^Include$/), act: "hover", wait: 1500 },
  { find: (d) => inDialogButton(d, /^Prepare export$/), act: "click", wait: 900 },
  { find: filePage, act: "hover", shot: "wide", wait: 2200 },
  { find: closeFile, act: "click", wait: 700 },
  { find: (d) => smallest(d, "h1, h2, div", /^Dana Whitfield$/), act: "hover", shot: "wide", wait: 800 },
];

/** Money: a payment with no valid approval behind it, and its evidence pack for the auditors. */
const evidenceTour: TourStep[] = [
  { find: (d) => openRow(d, /No valid approval/), act: "click", scroll: true, shot: { zoom: 1.4 }, wait: 1000 },
  { find: (d) => dialog(d) && smallest(dialog(d)!, "p, div", /^No valid approval/), act: "hover", wait: 1700 },
  { find: (d) => inDialogButton(d, /Download evidence pack/), act: "click", wait: 900 },
  { find: filePage, act: "hover", shot: "wide", wait: 2200 },
  { find: closeFile, act: "click", wait: 700 },
  { find: (d) => inDialogButton(d, /Choose a person/), act: "hover", wait: 800 },
];

/** Money checks: every connection reporting, and the one that broke, in plain words, with the way to fix it. */
const healthTour: TourStep[] = [
  { find: (d) => smallest(d, "div, span", /^Stripe$/), act: "hover", wait: 1300 },
  { find: (d) => smallest(d, "p, div, span", /401 Unauthorized\. NetSuite rejected/), act: "hover", scroll: true, shot: { zoom: 1.3 }, wait: 1900 },
  { find: (d) => button(d, /^Reconnect NetSuite$/), act: "hover", scroll: true, wait: 1500 },
  { find: (d) => smallest(d, "h1, h2, div", /^Integration health$/), act: "hover", scroll: true, shot: "wide", wait: 900 },
];

/** Customers: any customer found in a moment, with what agents last did for them. */
const customersListTour: TourStep[] = [
  { find: (d) => d.querySelector('input[aria-label="Search customers"]'), act: { type: "Whitfield" }, wait: 900 },
  { find: (d) => smallest(d, "tr", /Dana Whitfield/), act: "hover", shot: "wide", wait: 1600 },
  { find: (d) => smallest(d, "th, div, span", /^Money to customer/), act: "hover", wait: 1200 },
];

/** Shadow: the report run again over this month instead of the last thirty days. */
const shadowPeriodTour: TourStep[] = [
  { find: (d) => smallest(d, "div", /^Would decide automatically/), act: "hover", shot: { zoom: 1.4 }, wait: 1400 },
  { find: (d) => byText(d, "button", /to Oct 18, 2026$/), act: "click", shot: "wide", wait: 800 },
  { find: (d) => [...d.querySelectorAll("button")].find((b) => /^This month$/.test(b.textContent?.trim() ?? "") && (b as HTMLElement).getClientRects().length), act: "click", wait: 1300 },
  { find: (d) => smallest(d, "div", /^Would decide automatically/), act: "hover", shot: { zoom: 1.4 }, wait: 1600 },
  { find: (d) => smallest(d, "tr", /Support agent/), act: "hover", shot: { zoom: 1.4 }, wait: 1300 },
  { find: (d) => smallest(d, "h1, h2", /^Shadow report$/), act: "hover", shot: "wide", wait: 800 },
];

/** Slack: connected from notification settings, then approvals assigned to you sent there. */
const slackSettingsTour: TourStep[] = [
  { find: (d) => smallest(d, "h2, h3, h4, p, div, span", /^What an approval looks like in Slack$/), act: "hover", shot: { zoom: 1.4 }, wait: 1600 },
  { find: (d) => byText(d, "#main button", /^Connect$/), act: "click", shot: "wide", wait: 700 },
  { find: toast, act: "hover", shot: toastShot, wait: 1700 },
  { find: (d) => d.querySelector('[aria-label="Approvals assigned to me by Slack"]'), act: "click", shot: { zoom: 1.4 }, wait: 900 },
  { find: (d) => d.querySelector('[aria-label="Approvals close to timing out by Slack"]'), act: "click", wait: 1200 },
  { find: (d) => smallest(d, "h1, h2", /^Notifications$/), act: "hover", shot: "wide", wait: 800 },
];

/* ------------------------------------------------------------------------------ Warg 3.0 */

const taskRow = (d: Document, name: RegExp) => byText(d, "#main li", name);
const badge = (d: Document, text: RegExp) => smallest(d, "#main span", text);

/**
 * Hero, looping, no camera: past cases graded and a task reaching go. Tasks with their verdicts, the refund task's page
 * where the evidence clears the bar, then one case with the team and the AI side by side, and back.
 */
const tasksHeroTour: TourStep[] = [
  { find: (d) => taskRow(d, /^Refund requests/), act: "hover", wait: 1100 },
  { find: (d) => taskRow(d, /^Damage claims/), act: "hover", wait: 1100 },
  { find: (d) => byText(d, "#main a", /^Refund requests$/), act: "click", wait: 1200 },
  { find: (d) => smallest(d, "#main div", /^Ready\. The agent was right/), act: "hover", wait: 1600 },
  { find: (d) => smallest(d, "#main span", /reached the/), act: "hover", wait: 1300 },
  { find: (d) => navLink(d, "/cases"), act: "click", wait: 1000 },
  // The newest cases are still open. Open the first where a side was wrong, so the case shows what grading found.
  { find: (d) => [...d.querySelectorAll("#main tbody tr")].find((t) => /Wrong/.test(t.textContent ?? "")), act: "scroll", wait: 600 },
  { find: (d) => [...d.querySelectorAll("#main tbody tr")].find((t) => /Wrong/.test(t.textContent ?? ""))?.querySelector("a"), act: "click", wait: 1200 },
  { find: (d) => smallest(d, "#main span", /^Differs from the outcome$/), act: "hover", wait: 1400 },
  { find: (d) => smallest(d, "#main span", /^Captured, never sent$/), act: "hover", wait: 1200 },
  { find: (d) => navLink(d, "/tasks"), act: "click", wait: 1300 },
];

/** Start with last month: closed cases imported, each with a first verdict. Camera on the imports, then a task. */
const pastCasesTour: TourStep[] = [
  { find: (d) => smallest(d, "#main h2", /^Imports$/), act: "hover", scroll: true, wait: 700 },
  { find: (d) => byText(d, "#main li", /^Refund requests/), act: "hover", shot: { zoom: 1.3, find: (d) => byText(d, "#main li", /^Refund requests/) }, wait: 1500 },
  { find: (d) => byText(d, "#main li", /^Damage claims/), act: "hover", shot: { zoom: 1.3, find: (d) => byText(d, "#main li", /^Damage claims/) }, wait: 1500 },
  { find: (d) => byText(d, "#main a", /^Refund requests$/), act: "click", shot: "wide", wait: 1200 },
  { find: (d) => smallest(d, "#main div", /^Ready\. The agent was right/), act: "hover", wait: 1600 },
];

/** Beside your team: one claim, the team's steps and the AI's, and where the AI's reserve differs from the outcome. */
const besideTour: TourStep[] = [
  { find: (d) => smallest(d, "#main h2", /^What really happened$/), act: "hover", shot: { zoom: 1.25, find: (d) => region(smallest(d, "#main h2", /^What really happened$/)) }, wait: 1500 },
  { find: (d) => smallest(d, "#main h2", /^The team$/), act: "hover", shot: "wide", wait: 1000 },
  { find: (d) => smallest(d, "#main span", /^Captured, never sent$/), act: "hover", wait: 1200 },
  { find: (d) => badge(d, /^Differs from the outcome$/), act: "hover", shot: { zoom: 1.35, find: (d) => region(badge(d, /^Differs from the outcome$/)) }, wait: 1800 },
  { find: (d) => smallest(d, "#main p", /first went wrong at/), act: "hover", shot: "wide", wait: 1400 },
];

/** Graded by what happened: cases changed after closing, one opened, and the reversal that flipped the team's grade. */
const gradedTour: TourStep[] = [
  { find: (d) => tab(d, /^Changed after closing$/), act: "click", wait: 1000 },
  { find: (d) => firstIn(d, "#main tbody tr"), act: "hover", shot: { zoom: 1.3, find: (d) => firstIn(d, "#main tbody tr") }, wait: 1500 },
  { find: (d) => firstIn(d, "#main tbody tr a"), act: "click", shot: "wide", wait: 1200 },
  { find: (d) => smallest(d, "div", /^Changed after closing\./), act: "hover", shot: { zoom: 1.3 }, wait: 1800 },
  { find: (d) => smallest(d, "#main span", /^Team/), act: "hover", shot: "wide", wait: 1400 },
];

/** A verdict you can sign: every task, go or not yet, and the export a risk team signs. */
const verdictTour: TourStep[] = [
  { find: (d) => smallest(d, "#main p", /ready to automate\./), act: "hover", shot: { zoom: 1.25, find: (d) => region(smallest(d, "#main p", /ready to automate\./)) }, wait: 1500 },
  { find: (d) => smallest(d, "#main p", /below the .* target\. About/), act: "hover", scroll: true, shot: "wide", wait: 1500 },
  { find: (d) => smallest(d, "#main p", /Fix the steps where it fails/), act: "hover", scroll: true, wait: 1500 },
  { find: (d) => button(d, /^Export report$/), act: "hover", shot: { zoom: 1.4, find: (d) => button(d, /^Export report$/) }, wait: 1600 },
];

/** Grading, for its product page: the task the AI is not ready for, and where it fails. */
const failuresTour: TourStep[] = [
  { find: (d) => smallest(d, "#main div", /^Not ready\. The agent was right/), act: "hover", wait: 1400 },
  { find: (d) => smallest(d, "#main h2", /^Where the agent fails$/), act: "hover", shot: { zoom: 1.3, find: (d) => region(smallest(d, "#main li", /^Set reserve/)) }, wait: 1800 },
  { find: (d) => smallest(d, "#main h2", /^Cases with errors$/), act: "hover", scroll: true, shot: "wide", wait: 1200 },
  { find: (d) => firstIn(d, "#main tbody tr a"), act: "click", wait: 1200 },
  { find: (d) => badge(d, /^Differs from the outcome$/), act: "hover", wait: 1500 },
];

/** Verdicts, for its product page: a task that needs more cases, and how many. */
const neededTour: TourStep[] = [
  { find: (d) => smallest(d, "#main div", /^Not ready\. The agent was right/), act: "hover", shot: { zoom: 1.25 }, wait: 1800 },
  { find: (d) => smallest(d, "#main h2", /^Accuracy against target$/), act: "hover", shot: "wide", wait: 1200 },
  { find: (d) => smallest(d, "#main h3", /^Proven accuracy by week$/), act: "hover", scroll: true, wait: 1600 },
  { find: (d) => button(d, /^Export report$/), act: "hover", wait: 1200 },
];

export const tours = {
  hero: heroTour,
  approvals: approvalsTour,
  queue: queueTour,
  agents: agentsTour,
  money: moneyTour,
  customers: customersTour,
  policies: policiesTour,
  shadow: shadowTour,
  report: reportTour,
  authority: authorityTour,
  agentsList: agentsListTour,
  model: modelTour,
  watchOnly: watchOnlyTour,
  policySteps: policyStepsTour,
  policiesList: policiesListTour,
  versions: versionsTour,
  history: historyTour,
  assign: assignTour,
  reportSigned: reportSignedTour,
  reportsTab: reportsTabTour,
  ask: askTour,
  limitEdit: limitEditTour,
  spend: spendTour,
  dataRequest: dataRequestTour,
  evidence: evidenceTour,
  shadowPeriod: shadowPeriodTour,
  health: healthTour,
  customersList: customersListTour,
  slackSettings: slackSettingsTour,
  tasksHero: tasksHeroTour,
  pastCases: pastCasesTour,
  beside: besideTour,
  graded: gradedTour,
  verdict: verdictTour,
  failures: failuresTour,
  needed: neededTour,
};
export type TourName = keyof typeof tours;

/**
 * Workflows on a phone, recorded for phones (components/landing/phone-video.tsx). A phone shows a crop of the desktop
 * app, so these stay inside the crop. A tour left out here uses its desktop steps.
 */
const queueItem = (d: Document, name: RegExp) => byText(d, "li", name);
const approveButton = (d: Document) => [...d.querySelectorAll("button")].filter((b) => /^Approve\s*A?$/.test(b.textContent?.trim() ?? "") && (b as HTMLElement).getClientRects().length).pop();
const why = (d: Document) => smallest(d, "h2, h3, p, div", /^Why this needs you$/);
const ifApproved = (d: Document) => smallest(d, "h2, h3, p, div", /^If approved$/);
const confirm = (d: Document) => button(d, /^Confirm/);
const lastButton = (d: Document, text: RegExp) => [...d.querySelectorAll("button")].filter((b) => text.test(b.textContent?.trim() ?? "") && (b as HTMLElement).getClientRects().length).pop();

export const phoneTours: Partial<Record<TourName, TourStep[]>> = {
  /** The one window with the navbar: it opens a case, then walks the product through the navbar, back to where it began. */
  hero: [
    { find: (d) => queueItem(d, /^Refund to Omar/), act: "click", wait: 1000 },
    { find: why, act: "hover", wait: 1300 },
    { find: ifApproved, act: "hover", wait: 1200 },
    { find: (d) => navLink(d, "/customers"), act: "click", wait: 1000 },
    { find: (d) => smallest(d, "#main tr", /Dana Whitfield/), act: "click", wait: 1200 },
    { find: (d) => smallest(d, "div", /promise to this customer is overdue/), act: "hover", wait: 1200 },
    { find: (d) => navLink(d, "/agents"), act: "click", wait: 1000 },
    { find: (d) => smallest(d, "span, div", /^Limit suggestion$/), act: "hover", wait: 1100 },
    { find: (d) => navLink(d, "/approvals"), act: "click", wait: 1500 },
  ],
  queue: [
    { find: (d) => queueItem(d, /^Refund to Omar/), act: "click", wait: 1000 },
    { find: why, act: "hover", wait: 1500 },
    { find: approveButton, act: "click", wait: 800 },
    { find: confirm, act: "click", wait: 600 },
    { find: toast, act: "hover", wait: 2000 },
  ],
  ask: [
    { find: why, act: "hover", wait: 1500 },
    { find: (d) => lastButton(d, /^Ask\s*Q?$/), act: "click", wait: 700 },
    { find: (d) => d.querySelector('input[placeholder="What should the agent check?"]'), act: { type: ASK_QUESTION }, wait: 500 },
    { find: (d) => lastButton(d, /^Send$/), act: "click", wait: 700 },
    { find: toast, act: "hover", wait: 2000 },
  ],
  approvals: [
    { find: (d) => byText(d, "a, button", /^Review evidence$/), act: "hover", wait: 1500 },
    { find: (d) => button(d, /^Raise limit$/), act: "click", wait: 900 },
    { find: (d) => [...(dialog(d)?.querySelectorAll("button") ?? [])].filter((b) => /^Raise limit$/.test(b.textContent?.trim() ?? "")).pop(), act: "click", wait: 1500 },
    { find: (d) => smallest(d, "span, div, p", /per refund$/), act: "hover", wait: 1800 },
  ],
  customers: [
    { find: (d) => smallest(d, "div, p", /promise to this customer is overdue/), act: "hover", wait: 1500 },
    { find: (d) => smallest(d, "li, div", /^Ship replacement was due/), act: "hover", wait: 1300 },
    { find: (d) => button(d, /^Decide$/), act: "click", wait: 1500 },
    { find: why, act: "hover", wait: 1400 },
    { find: approveButton, act: "click", wait: 800 },
    { find: confirm, act: "click", wait: 600 },
    { find: toast, act: "hover", wait: 2000 },
  ],
  policies: policiesTour.slice(0, 5),
  spend: spendTour.slice(0, 5),
  shadow: shadowTour.slice(0, 6),
  report: reportTour.slice(0, 5),
  authority: authorityTour.slice(0, 4),
  watchOnly: watchOnlyTour.slice(0, 6),
  agents: agentsTour.slice(0, 9),
  dataRequest: dataRequestTour.slice(0, 6),
  evidence: evidenceTour.slice(0, 4),
  assign: assignTour.slice(0, 5),
  slackSettings: slackSettingsTour.slice(0, 5),
  shadowPeriod: shadowPeriodTour.slice(0, 5),
  limitEdit: limitEditTour.slice(0, 7),
  policySteps: policyStepsTour.slice(0, 4),
  policiesList: policiesListTour.slice(1),
};

/**
 * Hero, after the visitor takes over: each page has a short walk-through that plays when the visitor arrives on it,
 * and again whenever they come back to it. Any click, scroll or key from the visitor stops it at once. Walk-throughs
 * click through the page itself (its tabs, rows and drawers); a list page ends by opening one of its items, and that
 * page's own walk-through carries on from there.
 */
/** A tab by its label; a real tab wins over a filter chip with the same word. */
const tab = (d: ParentNode, text: RegExp) => byText(d, "[role=tab]", text) ?? byText(d, "button", text);
const inDialog = (d: Document, text: RegExp) => {
  const g = dialog(d);
  return g ? tab(g, text) : null;
};
export const heroPageTours: { match: RegExp; steps: TourStep[] }[] = [
  { match: /^\/approvals/, steps: [
    { find: (d) => firstIn(d, "#main li", 1), act: "click", wait: 800 },
    { find: (d) => smallest(d, "h2, h3, p, div", /^Why this needs you$/), act: "hover", wait: 900 },
    { find: (d) => [...d.querySelectorAll("button")].filter((b) => /^Approve\s*A?$/.test(b.textContent?.trim() ?? "")).pop(), act: "click", wait: 700 },
    { find: (d) => button(d, /^Confirm/), act: "click", wait: 1200 },
  ] },
  { match: /^\/decisions/, steps: [
    { find: (d) => tab(d, /^Waiting/), act: "click", wait: 800 },
    { find: (d) => firstIn(d, "#main tbody tr"), act: "click", wait: 1000 },
    { find: (d) => inDialog(d, /^Timeline$/), act: "click", wait: 900 },
    { find: (d) => inDialog(d, /^Evidence$/), act: "click", wait: 1100 },
    { find: (d) => dialog(d)?.querySelector('button[aria-label="Next record"]'), act: "click", wait: 1000 },
    { find: (d) => dialog(d)?.querySelector('button[aria-label="Close"]'), act: "click", wait: 600 },
  ] },
  { match: /^\/customers\/cus_/, steps: [
    { find: (d) => tab(d, /^Commitments/), act: "click", wait: 1000 },
    { find: (d) => tab(d, /^Money$/), act: "click", wait: 1000 },
    { find: (d) => tab(d, /^Data access$/), act: "click", wait: 900 },
    { find: (d) => tab(d, /^Timeline$/), act: "click", wait: 900 },
  ] },
  { match: /^\/customers/, steps: [
    { find: (d) => firstIn(d, "#main tbody tr", 2), act: "hover", wait: 500 },
    { find: (d) => firstIn(d, "#main tbody tr"), act: "click", wait: 900 },
  ] },
  { match: /^\/agents\/agt_/, steps: [
    { find: (d) => button(d, /^Raise limit$/), act: "hover", wait: 800 },
    { find: (d) => tab(d, /^Decisions$/), act: "click", wait: 1000 },
    { find: (d) => tab(d, /^Policies$/), act: "click", wait: 1000 },
    { find: (d) => tab(d, /^Limits$/), act: "click", wait: 900 },
  ] },
  { match: /^\/agents/, steps: [
    { find: (d) => smallest(d, "span, div", /^Limit suggestion$/), act: "hover", wait: 800 },
    { find: (d) => firstIn(d, "#main a[href^='/agents/agt_']"), act: "click", wait: 900 },
  ] },
  { match: /^\/policies\/pol_/, steps: [
    { find: (d) => smallest(d, "div, button", /^When\s*A support agent proposes a refund/), act: "hover", wait: 800 },
    { find: (d) => tab(d, /^Versions$/), act: "click", wait: 1000 },
    { find: (d) => tab(d, /^Settings$/), act: "click", wait: 900 },
    { find: (d) => tab(d, /^Editor$/), act: "click", wait: 900 },
  ] },
  { match: /^\/policies/, steps: [
    { find: (d) => button(d, /^Action policies$/), act: "click", wait: 700 },
    { find: (d) => button(d, /^All$/), act: "click", wait: 600 },
    { find: (d) => firstIn(d, "#main a[href^='/policies/pol_']"), act: "click", wait: 900 },
  ] },
  { match: /^\/audits/, steps: [
    { find: (d) => tab(d, /^Customer service/), act: "click", wait: 1000 },
    { find: (d) => tab(d, /^Commitments/), act: "click", wait: 1000 },
    { find: (d) => tab(d, /^Money/), act: "click", wait: 900 },
    { find: (d) => button(d, /Export report/), act: "hover", wait: 700 },
  ] },
  { match: /^\/shadow/, steps: [
    { find: (d) => smallest(d, "div", /^Would decide automatically/), act: "hover", wait: 800 },
    { find: (d) => smallest(d, "div", /^Money held for review/), act: "hover", wait: 800 },
    { find: (d) => smallest(d, "tr", /Support agent/), act: "click", wait: 900 },
  ] },
  { match: /./, steps: [
    { find: (d) => firstIn(d, "#main button"), act: "hover", wait: 700 },
    { find: (d) => firstIn(d, "#main a", 0), act: "hover", wait: 700 },
  ] },
];
