import { minutesAgo } from "../clock";
import type { Notification } from "../types";
import { getDemoCase, getDemoTask, SHOWCASE } from "../tasks";

/**
 * What Warg 3.0 tells a person: verdicts that changed, imports that finished, and cases whose outcome changed after
 * closing. Every figure comes from the demo's own verdicts, so the bell never disagrees with the Tasks page.
 */
const refunds = getDemoTask("tsk_refunds")!.verdict;
const access = getDemoTask("tsk_access")!.verdict;
const claims = getDemoTask("tsk_claims")!.verdict;
const reversed = getDemoCase(SHOWCASE.reversed)!;
const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const n = (x: number) => x.toLocaleString("en-US");

export const notifications: Notification[] = [
  { id: "ntf_1", at: minutesAgo(6), actor: { kind: "system", name: "Warg" }, text: `Refund requests reached go: the evidence supports at least ${pct(refunds.lower)} against a ${pct(refunds.bar)} bar.`, href: "/tasks/tsk_refunds", read: false },
  { id: "ntf_2", at: minutesAgo(48), actor: { kind: "system", name: "Warg" }, text: `${reversed.ref} changed after closing, so the team's answer is now graded wrong and the AI's right.`, href: `/cases/${reversed.id}`, read: false },
  { id: "ntf_3", at: minutesAgo(130), actor: { kind: "system", name: "Warg" }, text: `IT access requests needs about ${n(access.needed ?? 0)} more cases to clear its ${pct(access.bar)} bar.`, href: "/tasks/tsk_access", read: false },
  { id: "ntf_4", at: minutesAgo(600), actor: { kind: "system", name: "Warg" }, text: `Damage claims is below its bar. The AI fails most at setting the reserve, on ${n(claims.failures[0]?.cases ?? 0)} cases.`, href: "/cases?task=tsk_claims&where=set_reserve", read: true },
  { id: "ntf_5", at: minutesAgo(1440), actor: { kind: "user", userId: "usr_priya" }, text: "Priya Raman imported September's closed cases for four tasks.", href: "/past-cases", read: true },
];
