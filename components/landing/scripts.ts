/**
 * Cue scripts for every landing mockup. Times are milliseconds from the moment the mockup starts.
 * Change timing here, never in components. Camera cues: "camera.*" zooms to that mockup's
 * data-camera-target; "camera.out" returns to the wide shot. Every mockup ends on the wide shot.
 */
import { SDK_CALL } from "@/lib/mock/landing";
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










/** Set it up once: each piece of the product doing what it does, on a loop while it is on screen. */
export const setupStepsCues = [
  { id: "scroll", at: 500 },
  { id: "to.team", at: 1200 },
  { id: "click.team", at: 2100 },
  { id: "team", at: 2250 },
  { id: "to.slack", at: 3000 },
  { id: "click.slack", at: 3900 },
  { id: "slack", at: 4050 },
  { id: "pointer.leave", at: 4500 },
] as const satisfies readonly Cue[];
export const setupHealthCues = [
  { id: "pointer.move", at: 900 },
  { id: "pointer.click", at: 1900 },
  { id: "fixed", at: 2050 },
  { id: "pointer.leave", at: 2500 },
] as const satisfies readonly Cue[];
export const setupPauseCues = [
  { id: "type", at: 600 },
  { id: "scroll", at: 3900 },
  { id: "pointer.move", at: 4500 },
  { id: "pointer.click", at: 5400 },
  { id: "paused", at: 5550 },
  { id: "pointer.leave", at: 6000 },
] as const satisfies readonly Cue[];
export const setupSearchCues = [
  { id: "press", at: 700 },
  { id: "open", at: 950 },
  { id: "type", at: 1700 },
  { id: "typed", at: 2100 },
] as const satisfies readonly Cue[];
