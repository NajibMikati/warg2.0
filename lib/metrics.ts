/**
 * Every headline number in Warg, counted from the records. Nothing here is typed in (ADDENDUM-02 A1.2).
 * scripts/check-numbers.ts recounts each one independently and fails the build if any differs.
 */
import { NOW } from "./clock";
import type { Commitment, CustomerCheck, DataAccess, Reconciliation } from "./types";
import type { DecisionRow } from "./mock/decisions";

const DAY = 86_400_000;
export const withinDays = (iso: string | undefined, days: number) => !!iso && NOW.getTime() - new Date(iso).getTime() < days * DAY && iso <= NOW.toISOString();

/** The month a timestamp belongs to, in the workspace time zone (UTC-4 for every period on record). */
export function periodOf(iso: string) {
  return new Date(new Date(iso).getTime() - 4 * 3_600_000).toISOString().slice(0, 7);
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export type AuditSummary = {
  period: string;
  money: { actions: number; moved: number; matched: number; pending: number; exceptions: number; explained: number };
  customers: { checked: number; passed: number; flagged: number; pending: number; explained: number };
  commitments: { open: number; kept: number; overdue: number; broken: number };
  data: { reads: number; changes: number; unlinked: number };
  openItems: number;
  resolvedItems: number;
};

/** One period's audit numbers from its records. Pending is never counted as matched, and explained is never an exception. */
export function summarizeAudit(period: string, recs: Reconciliation[], checks: CustomerCheck[], commitments: Commitment[], access: DataAccess[] = []): AuditSummary {
  const count = <T,>(list: T[], f: (x: T) => boolean) => list.reduce((n, x) => n + (f(x) ? 1 : 0), 0);
  const money = {
    actions: recs.length,
    moved: round2(recs.reduce((s, r) => s + r.wargAmount, 0)),
    matched: count(recs, (r) => r.status === "matched"),
    pending: count(recs, (r) => r.status === "pending"),
    exceptions: count(recs, (r) => r.status === "exception"),
    explained: count(recs, (r) => r.status === "explained"),
  };
  const customers = {
    checked: checks.length,
    passed: count(checks, (c) => c.result === "passed"),
    flagged: count(checks, (c) => c.result === "flagged"),
    pending: count(checks, (c) => c.result === "pending"),
    explained: count(checks, (c) => c.result === "explained"),
  };
  const cm = {
    open: count(commitments, (c) => c.status === "open" || c.status === "overdue"),
    kept: count(commitments, (c) => c.status === "kept"),
    overdue: count(commitments, (c) => c.status === "overdue"),
    broken: count(commitments, (c) => c.status === "broken"),
  };
  const data = { reads: count(access, (a) => a.access === "read"), changes: count(access, (a) => a.access === "changed"), unlinked: count(access, (a) => !a.linkedDecisionId) };
  return { period, money, customers, commitments: cm, data, openItems: money.exceptions + customers.flagged + cm.overdue, resolvedItems: money.explained + customers.explained };
}

export type AgentStats = { actions: number; byPolicy: number; byPeople: number; approvedUnchanged: number; decided: number; bad: number; reversed: number };

/** An agent's decided actions over the last `days` days (30 by default). */
export function agentStatsFrom(rows: DecisionRow[], agentId: string, days = 30): AgentStats {
  const s: AgentStats = { actions: 0, byPolicy: 0, byPeople: 0, approvedUnchanged: 0, decided: 0, bad: 0, reversed: 0 };
  for (const x of rows) {
    if (x.action.agentId !== agentId || x.status === "waiting" || !withinDays(x.decidedAt, days)) continue;
    s.actions++;
    if (x.decidedBy?.kind === "policy") s.byPolicy++;
    if (x.decidedBy?.kind === "user") {
      s.byPeople++;
      if (x.status === "approved") s.approvedUnchanged++;
    }
    if (x.outcome?.status === "bad") s.bad++;
    if (x.status === "reversed") s.reversed++;
  }
  s.decided = s.byPeople;
  return s;
}

export type TypeRecord = { decided: number; approved: number; changed: number; rejected: number; bad: number };

/** Per action type, 30 days: the Limits tab and the review card's track record. */
export function typeRecordsFrom(rows: DecisionRow[], agentId: string, days = 30) {
  const out: Record<string, TypeRecord> = {};
  for (const x of rows) {
    if (x.action.agentId !== agentId || x.status === "waiting" || !withinDays(x.decidedAt, days)) continue;
    const r = (out[x.action.type] ??= { decided: 0, approved: 0, changed: 0, rejected: 0, bad: 0 });
    r.decided++;
    if (x.status === "approved" || x.status === "reversed") r.approved++;
    if (x.status === "approved_with_changes") r.changed++;
    if (x.status === "rejected" || x.status === "blocked") r.rejected++;
    if (x.outcome?.status === "bad") r.bad++;
  }
  return out;
}

/** Evidence for raising a limit: how people decided actions between the current and proposed limit. "Approved" means approved without changes. */
export function limitEvidenceFrom(rows: DecisionRow[], agentId: string, type: string, from: number, to: number, days = 60) {
  let approved = 0;
  let total = 0;
  let badOutcomes = 0;
  for (const x of rows) {
    if (x.action.agentId !== agentId || x.action.type !== type || x.decidedBy?.kind !== "user" || !withinDays(x.decidedAt, days)) continue;
    const a = x.action.amount ?? 0;
    if (a <= from || a > to) continue;
    total++;
    if (x.status === "approved" || x.status === "reversed") approved++;
    if (x.outcome?.status === "bad") badOutcomes++;
  }
  return { approved, total, badOutcomes, days };
}

export type PolicyStats = { decidedAutomatically: number; sentToPeople: number; blocked: number };

/** 30 days of a policy's work. For customer checks, "automatic" is the share of messages that passed on their own. */
export function policyStatsFrom(rows: DecisionRow[], checks: CustomerCheck[], policy: { id: string; type: string }, rule?: CustomerCheck["rule"]): PolicyStats {
  if (policy.type === "customer_check") {
    const mine = checks.filter((c) => c.rule === rule && withinDays(c.at, 30));
    const people = mine.filter((c) => c.result === "flagged" || c.result === "explained").length;
    return { decidedAutomatically: mine.length ? (mine.length - people) / mine.length : 0, sentToPeople: people, blocked: 0 };
  }
  let auto = 0;
  let people = 0;
  let blocked = 0;
  for (const x of rows) {
    if (x.policyId !== policy.id || x.status === "waiting" || !withinDays(x.decidedAt, 30)) continue;
    if (x.status === "blocked") blocked++;
    else if (x.decidedBy?.kind === "policy") auto++;
    else people++;
  }
  const total = auto + people + blocked;
  return { decidedAutomatically: total ? (auto + blocked) / total : 0, sentToPeople: people, blocked };
}
