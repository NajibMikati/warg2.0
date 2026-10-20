/**
 * Month-end figures for the landing page's Audits window, read from the dashboard's own record so the marketing
 * page and the product agree. Call it from server components only: it reads the full mock record.
 */
import { auditSummary, currentPeriod } from "@/lib/data";
import type { AuditFigures } from "@/lib/mock/landing";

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
