/**
 * Cue scripts for every landing mockup. Times are milliseconds from the moment the mockup starts.
 * Change timing here, never in components. Camera cues: "camera.*" zooms to that mockup's
 * data-camera-target; "camera.out" returns to the wide shot. Every mockup ends on the wide shot.
 *
 * Each feature has its own person at the pointer, so the page shows a team at work, not one reviewer.
 */
import { CODE_CARD_TEXT, POLICY_RULE, SDK_CALL, SLASH_TYPED } from "@/lib/mock/landing";
import { ruleCard } from "@/lib/mock/landing";
const RULE_TYPED = ruleCard.typed;
import { typingDuration, type Cue } from "./motion/timing";





/* Feature 5, In Slack and in your code (Maya): approved in the thread, then an in-house agent asks Warg first. */
const TYPE_AT = 4300;
const RESULT_AT = TYPE_AT + typingDuration(SDK_CALL);
export const slackApiCues = [
  { id: "msg", at: 600 },
  { id: "camera.slack", at: 1000 },
  { id: "pointer.move", at: 1500 },
  { id: "pointer.click", at: 2300, input: true },
  { id: "approved", at: 2480 },
  { id: "reply", at: 3100 },
  { id: "pointer.leave", at: 3500 },
  { id: "camera.terminal", at: 3800 },
  { id: "type", at: TYPE_AT },
  { id: "result1", at: RESULT_AT },
  { id: "result2", at: RESULT_AT + 80 },
  { id: "result3", at: RESULT_AT + 160 },
  { id: "result4", at: RESULT_AT + 240 },
  { id: "camera.out", at: RESULT_AT + 1100 },
] as const satisfies readonly Cue[];




/* Built for how you buy. */
/* Start in shadow: three sources connect, Warg replays 90 days without acting, the results land one by one. */
export const readOnlyCardCues = [
  { id: "c1", at: 300 },
  { id: "c2", at: 650 },
  { id: "c3", at: 1000 },
  { id: "run", at: 1400 },
  { id: "run.done", at: 3200 },
  { id: "r1", at: 3300 },
  { id: "r2", at: 3500 },
  { id: "r3", at: 3700 },
] as const satisfies readonly Cue[];

export const codeCardCues = [
  { id: "type", at: 0 },
  { id: "result1", at: typingDuration(CODE_CARD_TEXT) },
  { id: "result2", at: typingDuration(CODE_CARD_TEXT) + 80 },
  { id: "result3", at: typingDuration(CODE_CARD_TEXT) + 160 },
  { id: "badge", at: typingDuration(CODE_CARD_TEXT) + 500 },
] as const satisfies readonly Cue[];

export const VENDOR_CYCLE_MS = 2000;

/* Set it up once: the six small cards. Each plays when it comes into view and again when you come back. */
export const ruleCardCues = [
  { id: "type", at: 300 },
  { id: "s1", at: 300 + typingDuration(POLICY_RULE) + 100 },
  { id: "s2", at: 300 + typingDuration(POLICY_RULE) + 300 },
  { id: "s3", at: 300 + typingDuration(POLICY_RULE) + 500 },
] as const satisfies readonly Cue[];

export const reportCardCues = [
  { id: "r1", at: 300 },
  { id: "r2", at: 650 },
  { id: "r3", at: 1000 },
  { id: "r4", at: 1350 },
  { id: "ready", at: 1800 },
  { id: "signed", at: 2700 },
] as const satisfies readonly Cue[];

export const authorityCardCues = [
  { id: "p1", at: 200 },
  { id: "p2", at: 400 },
  { id: "p3", at: 600 },
  { id: "p4", at: 800 },
  { id: "req", at: 1500 },
  { id: "route", at: 2400 },
] as const satisfies readonly Cue[];

export const slashCardCues = [
  { id: "type", at: 300 },
  { id: "pick", at: 300 + typingDuration(SLASH_TYPED) + 200 },
  { id: "done", at: 300 + typingDuration(SLASH_TYPED) + 1000 },
] as const satisfies readonly Cue[];

/** The small cards play at this pace relative to their scripts, so each click and its result can be seen. */
const CARD_PACE = 1.6;
const paced = <const C extends readonly Cue[]>(cues: C): C => cues.map((c) => ({ ...c, at: Math.round(c.at * CARD_PACE) })) as unknown as C;

export const agentsCardCues = paced([
  { id: "a1", at: 150 },
  { id: "a2", at: 350 },
  { id: "a3", at: 550 },
  { id: "a4", at: 750 },
  { id: "suggest", at: 1700 },
  { id: "pointer.move", at: 2300 },
  { id: "pointer.click", at: 3100 },
  { id: "star", at: 3220 },
  { id: "pointer.leave", at: 3700 },
] as const satisfies readonly Cue[]);

export const ruleCard2Cues = paced([
  { id: "type", at: 300 },
  { id: "r1", at: 300 + typingDuration(RULE_TYPED) },
  { id: "r2", at: 300 + typingDuration(RULE_TYPED) + 180 },
  { id: "r3", at: 300 + typingDuration(RULE_TYPED) + 360 },
  { id: "pointer.move", at: 300 + typingDuration(RULE_TYPED) + 600 },
  { id: "pointer.click", at: 300 + typingDuration(RULE_TYPED) + 1400 },
  { id: "added", at: 300 + typingDuration(RULE_TYPED) + 1560 },
  { id: "pointer.leave", at: 300 + typingDuration(RULE_TYPED) + 2000 },
] as const satisfies readonly Cue[]);

export const authority2Cues = paced([
  { id: "pointer.move", at: 500 },
  { id: "pointer.click", at: 1300 },
  { id: "tick", at: 1420 },
  { id: "pointer.move2", at: 1800 },
  { id: "pointer.click2", at: 2600 },
  { id: "type", at: 2700 },
  { id: "saved", at: 2700 + typingDuration("5000") + 200 },
  { id: "pointer.leave", at: 2700 + typingDuration("5000") + 400 },
] as const satisfies readonly Cue[]);

export const report2Cues = paced([
  { id: "r1", at: 200 },
  { id: "r2", at: 400 },
  { id: "r3", at: 600 },
  { id: "count", at: 1100 },
  { id: "zero", at: 2300 },
  { id: "pointer.move", at: 2500 },
  { id: "pointer.click", at: 3300 },
  { id: "signed", at: 3460 },
  { id: "pointer.leave", at: 3900 },
] as const satisfies readonly Cue[]);

export const activityCardCues = paced([
  { id: "arrive", at: 900 },
] as const satisfies readonly Cue[]);

export const notifyCardCues = paced([
  { id: "arrive", at: 800 },
  { id: "pointer.move", at: 1700 },
  { id: "pointer.click", at: 2500 },
  { id: "read", at: 2620 },
  { id: "pointer.leave", at: 3100 },
] as const satisfies readonly Cue[]);
