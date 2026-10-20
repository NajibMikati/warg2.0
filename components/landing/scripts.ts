/**
 * Cue scripts for every landing mockup. Times are milliseconds from the moment the mockup starts.
 * Change timing here, never in components. Camera cues: "camera.*" zooms to that mockup's
 * data-camera-target; "camera.out" returns to the wide shot. Every mockup ends on the wide shot.
 *
 * Each feature has its own person at the pointer, so the page shows a team at work, not one reviewer.
 */
import { CODE_CARD_TEXT, CUSTOMER_REPLY, POLICY_RULE, SDK_CALL } from "@/lib/mock/landing";
import { HOLD_MS, offset, TYPE_LEAD_MS, TYPE_MS_PER_CHAR, typingDuration, type Cue } from "./motion/timing";

/* Hero: three scenarios chained into one loop. Each scenario's last cue + 2500ms hold = next start. */

const heroA = [
  { id: "a.arrive", at: 0 },
  { id: "a.check1.run", at: 300 },
  { id: "a.check1.done", at: 1000 },
  { id: "a.check2.done", at: 1700 },
  { id: "a.check3.done", at: 2300 },
  { id: "a.check4.done", at: 2900 },
  { id: "a.camera.in", at: 3000 },
  { id: "a.decision", at: 3100 },
  { id: "a.pointer.move", at: 3500 },
  { id: "a.pointer.click", at: 4300, input: true },
  { id: "a.approved", at: 4480 },
  { id: "a.camera.out", at: 4800 },
  { id: "a.suggest", at: 5000 },
  { id: "a.pointer.leave", at: 5400 },
] as const satisfies readonly Cue[];

const heroB = [
  { id: "b.arrive", at: 0 },
  { id: "b.check1.run", at: 300 },
  { id: "b.check1.done", at: 900 },
  { id: "b.check2.done", at: 1500 },
  { id: "b.decision", at: 1700 },
] as const satisfies readonly Cue[];

const heroC = [
  { id: "c.arrive", at: 0 },
  { id: "c.check1.run", at: 300 },
  { id: "c.check1.done", at: 1100 },
  { id: "c.camera.in", at: 1150 },
  { id: "c.decision", at: 1300 },
  { id: "c.camera.out", at: 2600 },
] as const satisfies readonly Cue[];

export const HERO_HOLD_MS = HOLD_MS;
const B_START = 5400 + HERO_HOLD_MS;
const C_START = B_START + 1700 + HERO_HOLD_MS;

export const heroCues = [...heroA, ...offset(B_START, heroB), ...offset(C_START, heroC)] as const;

/** Which scenario is on screen: the latest "x.arrive" that has fired. */
export function heroScenario(has: (id: (typeof heroCues)[number]["id"]) => boolean): "a" | "b" | "c" {
  if (has("c.arrive")) return "c";
  if (has("b.arrive")) return "b";
  return "a";
}

/* Feature 1, Approvals that learn (Marcus): Warg reads the history, builds the case, Marcus raises the limit. */
export const approvalsCues = [
  { id: "arrive", at: 0 },
  { id: "scan", at: 300 },
  { id: "scan.done", at: 1200 },
  { id: "ev1", at: 1200 },
  { id: "ev2", at: 1550 },
  { id: "ev3", at: 1900 },
  { id: "suggest", at: 2300 },
  { id: "camera.in", at: 2500 },
  { id: "pointer.move", at: 2900 },
  { id: "pointer.click", at: 3800, input: true },
  { id: "policy.diff", at: 3980 },
  { id: "camera.out", at: 4700 },
  { id: "pointer.leave", at: 4900 },
  { id: "impact", at: 5100 },
] as const satisfies readonly Cue[];

/* Feature 2, Every agent, one place: agents join, actions stream in, one waits for a person and gets decided. */
export const agentsCues = [
  { id: "row1", at: 0 },
  { id: "row2", at: 200 },
  { id: "row3", at: 400 },
  { id: "row4", at: 600 },
  { id: "feed1", at: 1100 },
  { id: "feed2", at: 1700 },
  { id: "feed3", at: 2300 },
  { id: "camera.in", at: 2700 },
  { id: "feed4", at: 2900 },
  { id: "feed4.done", at: 4300, input: true },
  { id: "camera.out", at: 4700 },
  { id: "feed5", at: 5000 },
] as const satisfies readonly Cue[];

/* Feature 3, Money that matches (Daniel): matching runs, a double refund is caught, Daniel reverses it. */
export const moneyCues = [
  { id: "start", at: 0 },
  { id: "r1", at: 500 },
  { id: "r2", at: 700 },
  { id: "r3", at: 900 },
  { id: "r4", at: 1100 },
  { id: "r5", at: 1300 },
  { id: "r6", at: 1500 },
  { id: "done", at: 1800 },
  { id: "camera.in", at: 1850 },
  { id: "alert", at: 2200 },
  { id: "camera.out", at: 2700 },
  { id: "pointer.move", at: 2800 },
  { id: "pointer.click", at: 3600, input: true },
  { id: "case", at: 3780 },
  { id: "camera.case", at: 3950 },
  { id: "pointer.move2", at: 4500 },
  { id: "pointer.click2", at: 5300, input: true },
  { id: "reversed", at: 5480 },
  { id: "camera.out2", at: 6200 },
  { id: "pointer.leave", at: 6300 },
] as const satisfies readonly Cue[];

/* Feature 4, Every customer, every promise (Marcus): the promise slips, Warg routes it, Marcus writes to Dana. */
const REPLY_AT = 4800;
const REPLY_DONE = REPLY_AT + typingDuration(CUSTOMER_REPLY);
export const customerCues = [
  { id: "t1", at: 0 },
  { id: "t2", at: 200 },
  { id: "t3", at: 400 },
  { id: "t4", at: 600 },
  { id: "ledger", at: 1200 },
  { id: "camera.in", at: 1700 },
  { id: "overdue", at: 2000 },
  { id: "checked", at: 2700 },
  { id: "routed", at: 3100 },
  { id: "camera.out", at: 3500 },
  { id: "pointer.move", at: 3700 },
  { id: "pointer.click", at: 4500, input: true },
  { id: "compose", at: 4680 },
  { id: "type", at: REPLY_AT },
  { id: "pointer.move2", at: REPLY_DONE },
  { id: "pointer.click2", at: REPLY_DONE + 800, input: true },
  { id: "sent", at: REPLY_DONE + 980 },
  { id: "pointer.leave", at: REPLY_DONE + 1500 },
] as const satisfies readonly Cue[];

/* Feature 5, In Slack and in your code (Maya): approved in the thread, then an in-house agent asks Warg first. */
const TYPE_AT = 3000;
const RESULT_AT = TYPE_AT + typingDuration(SDK_CALL);
export const slackApiCues = [
  { id: "msg", at: 0 },
  { id: "camera.slack", at: 400 },
  { id: "pointer.move", at: 800 },
  { id: "pointer.click", at: 1600, input: true },
  { id: "approved", at: 1780 },
  { id: "reply", at: 2300 },
  { id: "pointer.leave", at: 2500 },
  { id: "camera.terminal", at: 2750 },
  { id: "type", at: TYPE_AT },
  { id: "result1", at: RESULT_AT },
  { id: "result2", at: RESULT_AT + 80 },
  { id: "result3", at: RESULT_AT + 160 },
  { id: "result4", at: RESULT_AT + 240 },
  { id: "camera.out", at: RESULT_AT + 1000 },
] as const satisfies readonly Cue[];

/* Feature 6, Rules in plain English (Priya): a sentence becomes steps, the forecast moves, Priya publishes. */
const RULE_AT = 1100;
const RULE_DONE = RULE_AT + typingDuration(POLICY_RULE);
export const policyCues = [
  { id: "pointer.move", at: 300 },
  { id: "pointer.click", at: 1000, input: true },
  { id: "type", at: RULE_AT },
  { id: "parse", at: RULE_DONE },
  { id: "step1", at: RULE_DONE + 120 },
  { id: "step2", at: RULE_DONE + 320 },
  { id: "step3", at: RULE_DONE + 520 },
  { id: "camera.in", at: RULE_DONE + 700 },
  { id: "forecast", at: RULE_DONE + 1000 },
  { id: "camera.out", at: RULE_DONE + 2100 },
  { id: "pointer.move2", at: RULE_DONE + 2200 },
  { id: "pointer.click2", at: RULE_DONE + 3000, input: true },
  { id: "published", at: RULE_DONE + 3180 },
  { id: "pointer.leave", at: RULE_DONE + 3700 },
] as const satisfies readonly Cue[];

/** Where the typed rule's caret is at a given cue time, for a static final render. */
export const RULE_TYPING = { at: RULE_AT, msPerChar: TYPE_MS_PER_CHAR, lead: TYPE_LEAD_MS };

/* Feature 7, Shadow mode (Maya): a month replayed without acting, then Warg is turned on. */
export const shadowCues = [
  { id: "run", at: 0 },
  { id: "r1", at: 300 },
  { id: "r2", at: 500 },
  { id: "r3", at: 700 },
  { id: "r4", at: 900 },
  { id: "r5", at: 1100 },
  { id: "r6", at: 1300 },
  { id: "done", at: 1600 },
  { id: "camera.in", at: 1700 },
  { id: "totals", at: 1900 },
  { id: "camera.out", at: 3200 },
  { id: "pointer.move", at: 3300 },
  { id: "pointer.click", at: 4100, input: true },
  { id: "live", at: 4280 },
  { id: "pointer.leave", at: 4800 },
] as const satisfies readonly Cue[];

/* Feature 8, Month-end, already written (Leah): the report assembles from the checks, Leah signs it. */
export const auditsCues = [
  { id: "head", at: 0 },
  { id: "s1", at: 500 },
  { id: "s2", at: 1100 },
  { id: "s3", at: 1700 },
  { id: "s4", at: 2300 },
  { id: "ready", at: 2700 },
  { id: "camera.in", at: 2900 },
  { id: "pointer.move", at: 3300 },
  { id: "pointer.click", at: 4100, input: true },
  { id: "signed", at: 4280 },
  { id: "pointer.leave", at: 4800 },
  { id: "camera.out", at: 4900 },
] as const satisfies readonly Cue[];

/* Built for how you buy. */
/* Start in shadow (Priya): connect three sources on the Integrations screen, then a 90 day shadow replay. */
export const readOnlyCardCues = [
  { id: "move1", at: 400 },
  { id: "click1", at: 1100, input: true },
  { id: "c1", at: 1280 },
  { id: "move2", at: 1500 },
  { id: "click2", at: 2100, input: true },
  { id: "c2", at: 2280 },
  { id: "move3", at: 2500 },
  { id: "click3", at: 3100, input: true },
  { id: "c3", at: 3280 },
  { id: "pointer.leave", at: 3500 },
  { id: "run", at: 3600 },
  { id: "run.done", at: 5000 },
  { id: "results", at: 5150 },
] as const satisfies readonly Cue[];

export const codeCardCues = [
  { id: "type", at: 0 },
  { id: "result1", at: typingDuration(CODE_CARD_TEXT) },
  { id: "result2", at: typingDuration(CODE_CARD_TEXT) + 80 },
  { id: "result3", at: typingDuration(CODE_CARD_TEXT) + 160 },
  { id: "badge", at: typingDuration(CODE_CARD_TEXT) + 500 },
] as const satisfies readonly Cue[];

export const VENDOR_CYCLE_MS = 2000;
