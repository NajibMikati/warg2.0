/**
 * Camera cues: "camera.in" zooms to the element marked data-camera-target for that mockup,
 * "camera.out" returns to the wide shot. Every mockup ends on the wide shot so the final state reads.
 *
 * Cue scripts for every landing mockup. Mirrors the tables in 05-PAGE-SPEC.md.
 * Times are milliseconds from the moment the mockup starts. Change timing here, never in components.
 */
import { HOLD_MS, offset, typingDuration, type Cue } from "../motion/timing";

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
  { id: "a.pointer.click", at: 4300 },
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
const B_START = 5400 + HERO_HOLD_MS; // 7900
const C_START = B_START + 1700 + HERO_HOLD_MS; // 12100

export const heroCues = [...heroA, ...offset(B_START, heroB), ...offset(C_START, heroC)] as const;

/** Which scenario is on screen: the latest "x.arrive" that has fired. */
export function heroScenario(has: (id: (typeof heroCues)[number]["id"]) => boolean): "a" | "b" | "c" {
  if (has("c.arrive")) return "c";
  if (has("b.arrive")) return "b";
  return "a";
}

/* Feature 1: Approvals that learn. */
export const approvalsCues = [
  { id: "arrive", at: 0 },
  { id: "camera.in", at: 500 },
  { id: "pointer.move", at: 900 },
  { id: "pointer.click", at: 1700 },
  { id: "policy.diff", at: 1880 },
  { id: "camera.out", at: 2400 },
  { id: "impact", at: 2600 },
  { id: "pointer.leave", at: 3000 },
] as const satisfies readonly Cue[];

/* Feature 2: Every agent, one place. */
export const agentsCues = [
  { id: "row1", at: 0 },
  { id: "row2", at: 200 },
  { id: "row3", at: 400 },
  { id: "row4", at: 600 },
  { id: "feed1", at: 1100 },
  { id: "feed2", at: 1800 },
  { id: "feed3", at: 2500 },
  { id: "feed4", at: 3200 },
  { id: "feed5", at: 3900 },
] as const satisfies readonly Cue[];

/* Feature 3: Money that matches. */
export const moneyCues = [
  { id: "start", at: 0 },
  { id: "r1", at: 600 },
  { id: "r2", at: 800 },
  { id: "r3", at: 1000 },
  { id: "camera.in", at: 1100 },
  { id: "r4", at: 1200 },
  { id: "r5", at: 1400 },
  { id: "r6", at: 1600 },
  { id: "done", at: 1800 },
  { id: "camera.out", at: 2100 },
  { id: "alert", at: 2200 },
] as const satisfies readonly Cue[];

/* Feature 4: Every customer, every promise. */
export const customerCues = [
  { id: "t1", at: 0 },
  { id: "t2", at: 200 },
  { id: "t3", at: 400 },
  { id: "t4", at: 600 },
  { id: "ledger", at: 1200 },
  { id: "camera.in", at: 1700 },
  { id: "overdue", at: 2000 },
  { id: "checked", at: 2700 },
  { id: "camera.out", at: 2950 },
  { id: "routed", at: 3100 },
] as const satisfies readonly Cue[];

/* Feature 5: In Slack and in your code. The result cue is computed from the typed text. */
export const SDK_CALL = 'await warg.check({ agent: "returns", action: "refund", amount: 620_00 })';
export const SDK_RESULT_LINES = [
  "{ outcome: \"send_to_person\",",
  "  policy: \"refund-limit-v3\",",
  "  reason: \"Over the $300 limit\",",
  "  decision_id: \"dec_8KfQ2\" }",
] as const;
const TYPE_AT = 2600;
const RESULT_AT = TYPE_AT + typingDuration(SDK_CALL);

export const slackApiCues = [
  { id: "msg", at: 0 },
  { id: "camera.slack", at: 400 },
  { id: "pointer.move", at: 800 },
  { id: "pointer.click", at: 1600 },
  { id: "approved", at: 1780 },
  { id: "pointer.leave", at: 2300 },
  { id: "camera.terminal", at: 2350 },
  { id: "type", at: TYPE_AT },
  { id: "result1", at: RESULT_AT },
  { id: "result2", at: RESULT_AT + 80 },
  { id: "result3", at: RESULT_AT + 160 },
  { id: "result4", at: RESULT_AT + 240 },
  { id: "camera.out", at: RESULT_AT + 900 },
] as const satisfies readonly Cue[];

/* Feature 6: Audits that write themselves. */
export const auditsCues = [
  { id: "head", at: 0 },
  { id: "s1", at: 500 },
  { id: "s2", at: 1100 },
  { id: "s3", at: 1700 },
  { id: "s4", at: 2300 },
  { id: "ready", at: 2700 },
  { id: "camera.in", at: 2900 },
  { id: "pointer.move", at: 3300 },
  { id: "pointer.click", at: 4100 },
  { id: "signed", at: 4280 },
  { id: "pointer.leave", at: 4800 },
  { id: "camera.out", at: 4900 },
] as const satisfies readonly Cue[];

/* Built for how you buy, card 1 and card 3. Card 2 cycles every 2000ms (see VENDOR_CYCLE_MS). */
export const readOnlyCardCues = [
  { id: "intercom", at: 0 },
  { id: "stripe.run", at: 100 },
  { id: "stripe.done", at: 700 },
  { id: "read.run", at: 800 },
  { id: "read.done", at: 1600 },
  { id: "ready", at: 2000 },
] as const satisfies readonly Cue[];

export const CODE_CARD_TEXT = "warg.check(action)";
export const codeCardCues = [
  { id: "type", at: 0 },
  { id: "result", at: typingDuration(CODE_CARD_TEXT) },
] as const satisfies readonly Cue[];

export const VENDOR_CYCLE_MS = 2000;
export const VENDORS = ["Decagon", "Sierra", "Intercom Fin", "Zendesk AI", "Your own agent (SDK)"] as const;
