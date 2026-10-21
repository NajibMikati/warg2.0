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
