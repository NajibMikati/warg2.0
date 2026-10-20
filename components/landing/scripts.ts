/**
 * Cue scripts for every landing mockup. Times are milliseconds from the moment the mockup starts.
 * Change timing here, never in components. Camera cues: "camera.*" zooms to that mockup's
 * data-camera-target; "camera.out" returns to the wide shot. Every mockup ends on the wide shot.
 *
 * Each feature has its own person at the pointer, so the page shows a team at work, not one reviewer.
 */
import { CODE_CARD_TEXT, POLICY_RULE, SDK_CALL, SLASH_TYPED } from "@/lib/mock/landing";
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
