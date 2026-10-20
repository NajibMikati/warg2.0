import type { ActivityEntry } from "../store";

const d = (iso: string) => new Date(iso).toISOString();

/**
 * Changes people made to Warg itself before this session (ADDENDUM-02 C3). Stored facts, consistent with the record:
 * the Sep 7 refund limit raise, the Oct 2 model change protection, and every policy version on file.
 */
export const seededActivity: ActivityEntry[] = [
  { id: "log_001", at: d("2026-08-20T10:12:00-04:00"), by: "usr_leah", kind: "Policy published", target: "Only confirmed delivery dates", before: "None", after: "Version 1", from: "Web app, New York, NY" },
  { id: "log_002", at: d("2026-08-28T09:02:00-04:00"), by: "usr_jonah", kind: "Agent connected", target: "Procurement agent", after: "Model 2026-08-28", from: "Web app, Brooklyn, NY" },
  { id: "log_003", at: d("2026-09-01T11:10:00-04:00"), by: "usr_jonah", kind: "Policy published", target: "Promises and mass email", before: "Version 2", after: "Version 3", from: "Web app, Brooklyn, NY" },
  { id: "log_004", at: d("2026-09-07T09:00:00-04:00"), by: "usr_priya", kind: "Limit changed", target: "Support agent, refund", before: "$300.00", after: "$500.00", from: "Web app, Brooklyn, NY" },
  { id: "log_005", at: d("2026-09-10T14:30:00-04:00"), by: "usr_leah", kind: "Policy published", target: "Return terms in refund messages", before: "Version 1", after: "Version 2", from: "Web app, New York, NY" },
  { id: "log_006", at: d("2026-09-15T11:10:00-04:00"), by: "usr_priya", kind: "Policy published", target: "Spend over limit", before: "Version 1", after: "Version 2", from: "Web app, Brooklyn, NY" },
  { id: "log_007", at: d("2026-09-22T16:05:00-04:00"), by: "usr_priya", kind: "Member invited", target: "sam.ortiz@fieldstone.com", after: "Auditor", from: "Web app, Brooklyn, NY" },
  { id: "log_008", at: d("2026-09-28T11:10:00-04:00"), by: "usr_tom", kind: "Policy published", target: "Sensitive system access", before: "Version 5", after: "Version 6", from: "Web app, Denver, CO" },
  { id: "log_009", at: d("2026-10-02T06:00:00-04:00"), by: "system", kind: "Limit changed", target: "Support agent, refund", before: "$500.00", after: "$250.00 until 50 clean decisions", from: "Warg, model change protection" },
  { id: "log_010", at: d("2026-10-03T10:12:00-04:00"), by: "usr_priya", kind: "Period signed off", target: "September 2026", before: "Prepared by Leah Novak", after: "Signed off", from: "Web app, Brooklyn, NY" },
  { id: "log_011", at: d("2026-10-07T13:20:00-04:00"), by: "usr_maya", kind: "Role changed", target: "Jonah Weiss", before: "Approver", after: "Approver, operations escalation", from: "Web app, Austin, TX" },
  { id: "log_012", at: d("2026-10-12T15:10:00-04:00"), by: "usr_priya", kind: "Policy published", target: "Refunds over limit", before: "Version 3", after: "Version 4", from: "Web app, Brooklyn, NY" },
];
