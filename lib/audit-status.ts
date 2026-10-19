import { listCommitments, listCustomerChecks, listReconciliations } from "./data";
import type { Resolution } from "./store";

/** Items that block sign-off for the current period. One function, so the banner, chip, and report always agree. */
export function openAuditItems(resolutions: Record<string, Resolution>) {
  const money = listReconciliations().filter((r) => r.status === "exception" && !resolutions[r.id]);
  const flags = listCustomerChecks().filter((c) => c.result === "flagged" && !resolutions[c.id]);
  const overdue = listCommitments().filter((c) => c.status === "overdue" && !resolutions[c.id]);
  return { money, flags, overdue, total: money.length + flags.length + overdue.length };
}
