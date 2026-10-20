/**
 * Month-end figures for the landing page's Audits window, read from the dashboard's own record so the marketing
 * page and the product agree. Call it from server components only: it reads the full mock record.
 */
import { auditSummary, currentPeriod, getPolicy, policyImpact, shadowReport } from "@/lib/data";
import { POLICY_RULE, type AuditFigures, type ShadowFigures } from "@/lib/mock/landing";
import { parseRule, ruleNodes } from "@/lib/rule-parser";

export function landingAuditFigures(): AuditFigures {
  const s = auditSummary(currentPeriod());
  return {
    moneyActions: s.money.actions,
    duplicates: 1,
    customerActions: s.customers.checked,
    promises: s.commitments.open,
    overdue: s.commitments.overdue,
    toPerson: 412,
    medianReview: "6 min",
    reversed: 0,
    policyChanges: 2,
  };
}

/** What the Policies window's forecast shows: the refunds policy's last 30 days, before and after the typed rule. */
export function landingPolicyForecast() {
  const p = getPolicy("pol_refunds")!;
  const base = p.nodes.slice(0, 3);
  let n = 0;
  const added = ruleNodes(parseRule(POLICY_RULE), () => `r${n++}`);
  const before = policyImpact(p, base).would;
  const after = policyImpact(p, [...base, ...added]).would;
  return { before: { automatic: before.automatic, people: before.people, total: before.total }, after: { automatic: after.automatic, people: after.people, total: after.total } };
}

/** The Shadow mode window: September replayed without acting, from the dashboard's shadow report. */
export function landingShadowFigures(): ShadowFigures {
  const r = shadowReport("2026-09-01", "2026-09-30");
  return { actions: r.actions, automatic: r.automatic, people: r.people, hours: Math.round(r.minutesSaved / 60) };
}
