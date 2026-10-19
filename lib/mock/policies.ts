import type { Policy } from "../types";

/** Policy headers. The editor content (nodes, drafts, versions) is filled out in build step 6. */
export const policies: Pick<Policy, "id" | "name" | "type" | "actionTypeIds" | "publishedVersion" | "hasDraft" | "waitingAffected">[] = [
  { id: "pol_refunds", name: "Refunds over limit", type: "action", actionTypeIds: ["refund", "store_credit", "goodwill_payment"], publishedVersion: 4, hasDraft: true, waitingAffected: 3 },
  { id: "pol_spend", name: "Spend over limit", type: "action", actionTypeIds: ["discount", "purchase_order"], publishedVersion: 2, hasDraft: false, waitingAffected: 0 },
  { id: "pol_access", name: "Sensitive system access", type: "action", actionTypeIds: ["access_grant"], publishedVersion: 6, hasDraft: false, waitingAffected: 0 },
  { id: "pol_comms", name: "Promises and mass email", type: "action", actionTypeIds: ["customer_promise", "email_send"], publishedVersion: 3, hasDraft: false, waitingAffected: 0 },
  { id: "pol_return_terms", name: "Return terms in refund messages", type: "customer_check", actionTypeIds: ["refund"], publishedVersion: 2, hasDraft: false, waitingAffected: 0 },
  { id: "pol_delivery_dates", name: "Only confirmed delivery dates", type: "customer_check", actionTypeIds: ["customer_promise"], publishedVersion: 1, hasDraft: false, waitingAffected: 0 },
];

export const policyById = Object.fromEntries(policies.map((p) => [p.id, p]));
