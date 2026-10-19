import type { LimitSuggestion } from "../types";

/** 30-day stats per agent, used by the Agents list and detail metric strip. */
export const agentStats: Record<string, { actions: number; byPolicy: number; byPeople: number; approvedUnchanged: number; decided: number; bad: number; reversed: number }> = {
  agt_support: { actions: 1284, byPolicy: 1072, byPeople: 212, approvedUnchanged: 205, decided: 212, bad: 0, reversed: 3 },
  agt_phone: { actions: 642, byPolicy: 451, byPeople: 191, approvedUnchanged: 172, decided: 191, bad: 2, reversed: 1 },
  agt_sales: { actions: 96, byPolicy: 55, byPeople: 41, approvedUnchanged: 29, decided: 41, bad: 1, reversed: 0 },
  agt_procurement: { actions: 58, byPolicy: 32, byPeople: 26, approvedUnchanged: 24, decided: 26, bad: 0, reversed: 0 },
  agt_it: { actions: 211, byPolicy: 147, byPeople: 64, approvedUnchanged: 58, decided: 64, bad: 0, reversed: 1 },
  agt_marketing: { actions: 14, byPolicy: 5, byPeople: 9, approvedUnchanged: 7, decided: 9, bad: 0, reversed: 0 },
};

/** Per agent and action type, 30 days: the Limits tab rows. */
export const limitRows: Record<string, Record<string, { decided: number; approved: number; changed: number; rejected: number; bad: number }>> = {
  agt_support: {
    refund: { decided: 812, approved: 796, changed: 11, rejected: 5, bad: 0 },
    store_credit: { decided: 318, approved: 309, changed: 6, rejected: 3, bad: 0 },
    goodwill_payment: { decided: 96, approved: 88, changed: 6, rejected: 2, bad: 0 },
    customer_promise: { decided: 58, approved: 55, changed: 3, rejected: 0, bad: 0 },
  },
  agt_phone: {
    store_credit: { decided: 509, approved: 496, changed: 10, rejected: 3, bad: 0 },
    customer_promise: { decided: 133, approved: 121, changed: 10, rejected: 2, bad: 2 },
  },
  agt_sales: { discount: { decided: 96, approved: 84, changed: 9, rejected: 3, bad: 1 } },
  agt_procurement: { purchase_order: { decided: 58, approved: 56, changed: 2, rejected: 0, bad: 0 } },
  agt_it: { access_grant: { decided: 211, approved: 205, changed: 5, rejected: 1, bad: 0 } },
  agt_marketing: { email_send: { decided: 14, approved: 12, changed: 2, rejected: 0, bad: 0 } },
};

export const limitSuggestions: LimitSuggestion[] = [
  {
    id: "sug_1",
    agentId: "agt_support",
    actionTypeId: "refund",
    from: { actionTypeId: "refund", kind: "amount", value: 500, currency: "USD", period: "action" },
    to: { actionTypeId: "refund", kind: "amount", value: 1000, currency: "USD", period: "action" },
    policyId: "pol_refunds",
    evidence: { approved: 94, total: 96, badOutcomes: 0, days: 60 },
  },
];
