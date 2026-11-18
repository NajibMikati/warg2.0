/**
 * ADDENDUM-02 A1.3: fails the build if any headline number differs from the count or sum of the records it describes.
 *
 * Every check recounts straight from the raw records in lib/mock, independently of lib/metrics.ts, and compares the
 * result with what lib/data.ts hands the screens. It also scans the screens for numbers typed into the copy.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { NOW } from "../lib/clock";
import * as data from "../lib/data";
import { decisionRows, RECORD_MONTHS } from "../lib/mock/decisions";
import { commitments, conversations, customerChecks, customers, dataAccess, reconciliations } from "../lib/mock/customers";
import { agents } from "../lib/mock/agents";
import { policies } from "../lib/mock/policies";
import { defaultAuthority } from "../lib/mock/authority";
import { demoCases } from "../lib/mock/tasks";
import { listDemoTasks } from "../lib/tasks";

const failures: string[] = [];
let passed = 0;
function expect(label: string, shown: number, counted: number) {
  if (Math.abs(shown - counted) > 0.005) failures.push(`${label}: screen shows ${shown}, records count ${counted}`);
  else passed++;
}
function ensure(label: string, ok: boolean, detail = "") {
  if (!ok) failures.push(`${label}${detail ? `: ${detail}` : ""}`);
  else passed++;
}

const DAY = 86_400_000;
const nowIso = NOW.toISOString();
const month = (iso: string) => new Date(new Date(iso).getTime() - 4 * 3_600_000).toISOString().slice(0, 7);
const within = (iso: string | undefined, days: number) => !!iso && iso <= nowIso && NOW.getTime() - new Date(iso).getTime() < days * DAY;
const executed = (x: (typeof decisionRows)[number]) =>
  x.action.amount != null && ["refund", "store_credit", "goodwill_payment", "discount", "purchase_order"].includes(x.action.type) && ["approved", "approved_with_changes", "reversed"].includes(x.status);
const sum = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) * 100) / 100;

// ---------------------------------------------------------------- The record itself (A1.1)
const oct = RECORD_MONTHS[RECORD_MONTHS.length - 1]!.period;
const octMoney = decisionRows.filter((x) => executed(x) && month(x.decidedAt!) === oct);
expect("October money actions on the record", 1280, octMoney.length);
expect("October money checks, one per money action", reconciliations.filter((r) => month(r.at) === oct).length, octMoney.length);
ensure("October checked customer actions", customerChecks.filter((c) => month(c.at) === oct).length >= 3000, `${customerChecks.filter((c) => month(c.at) === oct).length} is under 3,000`);
const kinds = new Set(commitments.map((c) => c.kind));
ensure("Commitment types", ["replacement", "refund_timing", "callback", "credit", "delivery_window", "account_fix"].every((k) => kinds.has(k as never)), [...kinds].join(", "));
ensure("Commitments link to real decisions", commitments.every((c) => !c.linkedDecisionId || decisionRows.some((x) => x.id === c.linkedDecisionId)));
const octDays = new Set(commitments.filter((c) => month(c.madeAt) === oct).map((c) => c.madeAt.slice(0, 10)));
ensure("Commitments spread across October", octDays.size >= 15, `${octDays.size} days`);
ensure("Decision ids are unique", new Set(decisionRows.map((x) => x.id)).size === decisionRows.length);

// ---------------------------------------------------------------- Audits, every period (A1.2, A1.4)
for (const p of data.listAuditPeriods()) {
  const recs = reconciliations.filter((r) => month(r.at) === p.period);
  const checks = customerChecks.filter((c) => month(c.at) === p.period);
  const cms = commitments.filter((c) => month(c.madeAt) === p.period);
  const s = data.auditSummary(p.period);
  const L = (x: string) => `${p.period} ${x}`;
  expect(L("money actions"), p.moneyActions, recs.length);
  expect(L("money moved"), p.moneyMoved, sum(recs.map((r) => r.wargAmount)));
  expect(L("matched"), s.money.matched, recs.filter((r) => r.status === "matched").length);
  expect(L("pending"), s.money.pending, recs.filter((r) => r.status === "pending").length);
  expect(L("exceptions, explained excluded"), s.money.exceptions, recs.filter((r) => r.status === "exception" && !r.explanation).length);
  expect(L("explained"), s.money.explained, recs.filter((r) => r.status === "explained").length);
  expect(L("money groups add up"), s.money.matched + s.money.pending + s.money.exceptions + s.money.explained, recs.length);
  ensure(L("no pending item is matched"), recs.every((r) => r.status !== "matched" || r.systemAmount != null));
  expect(L("customer actions checked"), p.customerActionsChecked, checks.length);
  expect(L("passed"), s.customers.passed, checks.filter((c) => c.result === "passed").length);
  expect(L("flagged"), s.customers.flagged, checks.filter((c) => c.result === "flagged").length);
  expect(L("check groups add up"), s.customers.passed + s.customers.flagged + s.customers.pending + s.customers.explained, checks.length);
  expect(L("open commitments"), s.commitments.open, cms.filter((c) => c.status === "open" || c.status === "overdue").length);
  expect(L("kept"), s.commitments.kept, cms.filter((c) => c.status === "kept").length);
  expect(L("overdue"), s.commitments.overdue, cms.filter((c) => c.status === "overdue").length);
  const blocking = recs.filter((r) => r.status === "exception").length + checks.filter((c) => c.result === "flagged").length + cms.filter((c) => c.status === "overdue").length;
  expect(L("items blocking sign-off"), p.openItems, blocking);
  if (p.signedOff) expect(L("signed-off period has nothing open"), p.openItems, 0);
}
expect("Sidebar Audits count matches the banner", data.getNavCounts().audits, data.auditSummary(oct).openItems);

// ---------------------------------------------------------------- Agents, policies, limits
for (const a of agents) {
  const mine = decisionRows.filter((x) => x.action.agentId === a.id && x.status !== "waiting" && within(x.decidedAt, 30));
  const s = data.getAgentStats(a.id);
  expect(`${a.name} actions, 30 days`, s.actions, mine.length);
  expect(`${a.name} decided by policy`, s.byPolicy, mine.filter((x) => x.decidedBy?.kind === "policy").length);
  expect(`${a.name} decided by people`, s.byPeople, mine.filter((x) => x.decidedBy?.kind === "user").length);
  expect(`${a.name} bad outcomes`, s.bad, mine.filter((x) => x.outcome?.status === "bad").length);
  for (const [type, r] of Object.entries(data.getLimitRows(a.id))) {
    const t = mine.filter((x) => x.action.type === type);
    expect(`${a.name} ${type} decided`, r.decided, t.length);
    expect(`${a.name} ${type} rejected`, r.rejected, t.filter((x) => x.status === "rejected" || x.status === "blocked").length);
  }
  const sug = data.getLimitSuggestion(a.id);
  if (sug) {
    const band = decisionRows.filter((x) => x.action.agentId === a.id && x.action.type === sug.actionTypeId && x.decidedBy?.kind === "user" && within(x.decidedAt, sug.evidence.days) && (x.action.amount ?? 0) > sug.from.value && (x.action.amount ?? 0) <= sug.to.value);
    expect(`${a.name} suggestion evidence, total`, sug.evidence.total, band.length);
    expect(`${a.name} suggestion evidence, approved`, sug.evidence.approved, band.filter((x) => ["approved", "reversed"].includes(x.status)).length);
    expect(`${a.name} suggestion evidence, bad outcomes`, sug.evidence.badOutcomes, band.filter((x) => x.outcome?.status === "bad").length);
  }
}
for (const p of policies.filter((x) => x.type === "action")) {
  const mine = decisionRows.filter((x) => x.policyId === p.id && x.status !== "waiting" && within(x.decidedAt, 30));
  const s = data.getPolicy(p.id)!.stats;
  expect(`${p.name} sent to people`, s.sentToPeople, mine.filter((x) => x.decidedBy?.kind === "user" && x.status !== "blocked").length);
  expect(`${p.name} blocked`, s.blocked, mine.filter((x) => x.status === "blocked").length);
}

// ---------------------------------------------------------------- Approval authority (C2)
const overAuthority = decisionRows.filter((x) => {
  if (x.decidedBy?.kind !== "user" || x.status === "rejected") return false;
  const a = defaultAuthority[x.decidedBy.userId];
  return !a || !a.types.includes(x.action.type) || (a.max != null && x.action.amount != null && x.action.amount > a.max);
});
ensure("Nobody approved beyond their authority", overAuthority.length === 0, overAuthority.slice(0, 3).map((x) => `${x.id} ${x.action.summary} by ${x.decidedBy?.kind === "user" ? x.decidedBy.userId : ""}`).join("; "));

// ---------------------------------------------------------------- The learning loop (B2)
for (const a of agents) {
  const weeks = data.getWeeklyAutonomy(a.id);
  const last = weeks[weeks.length - 1]!;
  const end = NOW.getTime();
  const wk = decisionRows.filter((x) => x.action.agentId === a.id && x.status !== "waiting" && x.decidedAt && new Date(x.decidedAt).getTime() >= end - 7 * DAY && new Date(x.decidedAt).getTime() < end);
  expect(`${a.name} this week's decided actions`, last.decided, wk.length);
  expect(`${a.name} this week's autonomy`, Math.round(last.value * 1000), Math.round((wk.length ? wk.filter((x) => x.decidedBy?.kind === "policy").length / wk.length : 0) * 1000));
}
const model = data.getModelChange("agt_support");
ensure("Model change: limit restored after 50 clean decisions", !!model?.recoveredAt && model.clean === 50, JSON.stringify(model));
if (model?.recoveredAt) {
  const cleanBefore = decisionRows.filter((x) => x.action.agentId === "agt_support" && x.action.type === "refund" && x.decidedBy?.kind === "user" && x.status === "approved" && x.outcome?.status !== "bad" && x.action.requestedAt >= new Date(model.at).toISOString() && (x.decidedAt ?? "") <= model.recoveredAt!).length;
  expect("Clean decisions before the limit was restored", 50, cleanBefore);
  const autoAfter = decisionRows.filter((x) => x.action.agentId === "agt_support" && x.action.type === "refund" && x.action.requestedAt > model.recoveredAt! && (x.action.amount ?? 0) <= 500 && x.decidedBy?.kind === "user").length;
  expect("No refund within the restored limit went to a person", 0, autoAfter);
}
const saved = data.timeSavedThisWeek();
expect("Time saved this week, actions decided by policy", saved.actions, decisionRows.filter((x) => x.decidedBy?.kind === "policy" && x.status !== "blocked" && within(x.decidedAt, 7)).length);

// ---------------------------------------------------------------- Customers (A1.2, A1.5)
expect("Customer count", data.customerTotal(), new Set([...decisionRows.filter((x) => x.customerId && x.action.subject.kind === "customer").map((x) => x.customerId), ...conversations.map((c) => c.customerId)]).size);
for (const c of customers) {
  const moved = decisionRows.filter((x) => x.customerId === c.id && executed(x) && x.status !== "reversed");
  expect(`${c.name} lifetime money`, c.moneyToCustomer.lifetime, sum(moved.map((x) => x.action.amount!)));
  expect(`${c.name} money parts add up`, Math.round((c.moneyToCustomer.refunds + c.moneyToCustomer.credits + c.moneyToCustomer.goodwill) * 100), Math.round(c.moneyToCustomer.lifetime * 100));
  expect(`${c.name} open commitments`, c.openCommitments, commitments.filter((k) => k.customerId === c.id && (k.status === "open" || k.status === "overdue")).length);
  expect(`${c.name} flags`, c.flags, customerChecks.filter((k) => k.customerId === c.id && k.result === "flagged").length);
}
for (const a of data.listWaitingActions()) {
  const ctx = data.getCustomerContext(a.customerId);
  if (!ctx) continue;
  expect(`Review card money in 90 days for ${a.subject.name}`, ctx.money90, sum(decisionRows.filter((x) => x.customerId === a.customerId && executed(x) && x.status !== "reversed" && within(x.decidedAt, 90)).map((x) => x.action.amount!)));
}
const rich = customers.filter((c) => {
  const rows = decisionRows.filter((x) => x.customerId === c.id).length;
  return rows >= 4 && c.agentIds.length >= 2 && conversations.some((v) => v.customerId === c.id) && commitments.some((k) => k.customerId === c.id);
});
ensure("About 10% of customers have rich, varied histories", rich.length / customers.length >= 0.1, `${rich.length} of ${customers.length}`);

// ---------------------------------------------------------------- Warg 3.0: tasks, cases and verdicts
// Recounted straight from the raw cases, without the engine: the last value each track set for a field, compared with
// the outcome by hand. The screens' figures come from server/core/grade.ts through lib/tasks, so a mistake in either shows.
{
  const tasks3 = listDemoTasks();
  for (const t of tasks3) {
    const mine = demoCases.filter((c) => c.taskId === t.id);
    const closed = mine.filter((c) => c.outcome);
    const last = (steps: { fields: Record<string, unknown> }[], f: string) => steps.reduce<unknown>((v, st) => (f in st.fields ? st.fields[f] : v), undefined);
    const right = (steps: { fields: Record<string, unknown> }[], outcome: Record<string, unknown>) =>
      t.fields.every((f) => {
        const got = last(steps, f.name);
        const want = outcome[f.name];
        if (want === undefined) return got === undefined;
        return f.kind === "amount" ? typeof got === "number" && typeof want === "number" && Math.abs(got - want) <= f.tolerance : got === want;
      });
    expect(`${t.name}: cases graded`, t.verdict.graded, closed.length);
    expect(`${t.name}: cases open`, t.verdict.open, mine.length - closed.length);
    expect(`${t.name}: AI right`, t.verdict.aiRight, closed.filter((c) => right(c.ai, c.outcome!.fields)).length);
    expect(`${t.name}: team right`, t.verdict.teamRight, closed.filter((c) => right(c.team, c.outcome!.fields)).length);
    expect(`${t.name}: team mistakes the AI got right`, t.verdict.aiCaughtTeam, closed.filter((c) => right(c.ai, c.outcome!.fields) && !right(c.team, c.outcome!.fields)).length);
    expect(`${t.name}: failures add up to the AI's mistakes`, t.verdict.failures.reduce((n, f) => n + f.cases, 0), t.verdict.graded - t.verdict.aiRight);
    ensure(`${t.name}: go only when the lowest supported rate clears the bar`, (t.verdict.verdict === "go") === (t.verdict.lower >= t.bar));
    ensure(`${t.name}: the lowest supported rate is below the rate seen`, t.verdict.lower <= t.verdict.rate);
  }
}

// ---------------------------------------------------------------- Screens never type numbers into their copy (A1.2)
const typed = /(?:\$\d[\d,]*(?:\.\d+)?|\b\d{1,3}(?:,\d{3})+\b)/;
const allowed = /placeholder=|name: "|\/\/|\/\*|^\s*\*|aria-|value: "|label: "Refund \$|description:|className=/;
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? (f === "dev" ? [] : walk(p)) : /\.tsx?$/.test(f) ? [p] : [];
  });
}
// Example sentences a person might type into the rule writer: inputs, not figures from the record.
const SCREEN_EXCEPTIONS = new Set(["components/policies/rule-writer.tsx"]);
for (const file of [...walk("components"), ...walk("app")]) {
  if (SCREEN_EXCEPTIONS.has(file)) continue;
  readFileSync(file, "utf8")
    .split("\n")
    .forEach((line, i) => {
      if (typed.test(line) && !allowed.test(line)) failures.push(`${file}:${i + 1} types a number into the copy: ${line.trim().slice(0, 120)}`);
    });
}

// ---------------------------------------------------------------- Report
const octSum = data.auditSummary(oct);
console.log(`Number check: ${passed} checks passed against ${decisionRows.length.toLocaleString("en-US")} decisions, ${reconciliations.length.toLocaleString("en-US")} money checks, ${customerChecks.length.toLocaleString("en-US")} customer checks, ${commitments.length.toLocaleString("en-US")} commitments, ${dataAccess.length.toLocaleString("en-US")} data access events, and ${customers.length.toLocaleString("en-US")} customers.`);
console.log(`October 2026: ${octSum.money.actions.toLocaleString("en-US")} money actions, ${octSum.money.moved.toLocaleString("en-US", { style: "currency", currency: "USD" })} moved, ${octSum.money.matched} matched, ${octSum.money.pending} pending, ${octSum.money.exceptions} exceptions, ${octSum.money.explained} explained. ${octSum.customers.checked.toLocaleString("en-US")} customer actions checked. ${octSum.openItems} items block sign-off. ${rich.length} customers (${Math.round((rich.length / customers.length) * 100)}%) have rich histories.`);
if (failures.length) {
  console.error(`\n${failures.length} number ${failures.length === 1 ? "check failed" : "checks failed"}:`);
  for (const f of failures.slice(0, 60)) console.error(`  ${f}`);
  process.exit(1);
}
