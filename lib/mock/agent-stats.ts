import type { LimitSuggestion } from "../types";

/** Standing limit suggestions. Their evidence is counted from the record in lib/data.ts, never typed here. */
export const limitSuggestions: LimitSuggestion[] = [
  {
    id: "sug_1",
    agentId: "agt_support",
    actionTypeId: "refund",
    from: { actionTypeId: "refund", kind: "amount", value: 500, currency: "USD", period: "action" },
    to: { actionTypeId: "refund", kind: "amount", value: 1000, currency: "USD", period: "action" },
    policyId: "pol_refunds",
    evidence: { approved: 0, total: 0, badOutcomes: 0, days: 60 },
  },
];
