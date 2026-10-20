import { currentPeriod, listCommitments, listCustomerChecks, listDataAccess, listReconciliations, type Scope } from "./data";
import type { Resolution } from "./store";
import { summarizeAudit } from "./metrics";

/** Items that block sign-off for the current period. One function, so the banner, chip, and report always agree. */
export function openAuditItems(resolutions: Record<string, Resolution>) {
  const period = currentPeriod();
  const money = listReconciliations({ period }).filter((r) => r.status === "exception" && !resolutions[r.id]);
  const flags = listCustomerChecks({ period }).filter((c) => c.result === "flagged" && !resolutions[c.id]);
  const overdue = listCommitments({ period }).filter((c) => c.status === "overdue" && !resolutions[c.id]);
  return { money, flags, overdue, total: money.length + flags.length + overdue.length };
}

/** A period's records with this viewer's explanations applied, and the numbers counted from them. */
export function periodRecords(scope: string | Scope, resolutions: Record<string, Resolution>) {
  const sc: Scope = typeof scope === "string" ? { period: scope } : scope;
  const period = sc.period ?? `${sc.from} to ${sc.to}`;
  const recs = listReconciliations(sc).map((r) => (resolutions[r.id] ? { ...r, status: "explained" as const, explanation: { note: resolutions[r.id]!.note, by: resolutions[r.id]!.by, at: resolutions[r.id]!.at } } : r));
  const checks = listCustomerChecks(sc).map((c) => (resolutions[c.id] ? { ...c, result: "explained" as const, explanation: { note: resolutions[c.id]!.note, by: resolutions[c.id]!.by, at: resolutions[c.id]!.at } } : c));
  const commitments = listCommitments(sc).map((c) => (resolutions[c.id] ? { ...c, status: "kept" as const } : c));
  const access = listDataAccess(sc);
  return { recs, checks, commitments, access, sum: summarizeAudit(period, recs, checks, commitments, access) };
}
