/**
 * Cue scripts for every landing mockup. Times are milliseconds from the moment the mockup starts.
 * Change timing here, never in components. Camera cues: "camera.*" zooms to that mockup's
 * data-camera-target; "camera.out" returns to the wide shot. Every mockup ends on the wide shot.
 *
 * Each feature has its own person at the pointer, so the page shows a team at work, not one reviewer.
 */
import { CODE_CARD_TEXT, SDK_CALL } from "@/lib/mock/landing";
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
