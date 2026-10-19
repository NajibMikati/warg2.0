import { daysAgo, minutesAgo } from "../clock";
import type { ActorRef } from "../types";

/** What a reviewer needs about the customer, right in the review card (ADDENDUM-01 C). */
export type CustomerContext = {
  customerId: string;
  money90: number;
  openCommitments: number;
  overdueCommitments: number;
  flags: number;
  recent: { at: string; actor: ActorRef; text: string }[];
};

export const customerContexts: Record<string, CustomerContext> = {
  cus_7HX2Q: {
    customerId: "cus_7HX2Q",
    money90: 2000,
    openCommitments: 1,
    overdueCommitments: 1,
    flags: 1,
    recent: [
      { at: minutesAgo(255), actor: { kind: "system", name: "Warg" }, text: "Audit flag: contacted support again within 7 days about the same order." },
      { at: minutesAgo(328), actor: { kind: "agent", agentId: "agt_phone" }, text: "Phone agent (Sierra) read Dana Whitfield's order history." },
      { at: daysAgo(1, 0, 0), actor: { kind: "system", name: "Warg" }, text: "Commitment overdue: replacement cushion cover has not shipped." },
    ],
  },
  cus_BRT01: {
    customerId: "cus_BRT01",
    money90: 6400,
    openCommitments: 0,
    overdueCommitments: 0,
    flags: 0,
    recent: [
      { at: minutesAgo(42), actor: { kind: "agent", agentId: "agt_sales" }, text: "Sales agent proposed a 35% discount on a $48,000.00 order." },
      { at: daysAgo(21), actor: { kind: "user", userId: "usr_daniel" }, text: "Daniel Okafor approved a 12% discount on a $53,300.00 order." },
      { at: daysAgo(62), actor: { kind: "agent", agentId: "agt_sales" }, text: "Sales agent opened the Brightline lobby refit opportunity." },
    ],
  },
  cus_3GL5Q: {
    customerId: "cus_3GL5Q",
    money90: 0,
    openCommitments: 0,
    overdueCommitments: 0,
    flags: 0,
    recent: [
      { at: minutesAgo(9), actor: { kind: "agent", agentId: "agt_support" }, text: "Support agent (Decagon) received four damage photos from Grace Liu." },
      { at: daysAgo(3), actor: { kind: "system", name: "Shopify" }, text: "Shopify confirmed delivery of order #48390." },
      { at: daysAgo(380), actor: { kind: "system", name: "Shopify" }, text: "Grace Liu placed her 9th order." },
    ],
  },
  cus_2AR6K: {
    customerId: "cus_2AR6K",
    money90: 0,
    openCommitments: 0,
    overdueCommitments: 0,
    flags: 0,
    recent: [
      { at: minutesAgo(4), actor: { kind: "agent", agentId: "agt_phone" }, text: "Phone agent (Sierra) answered a call from Ana Ruiz." },
      { at: daysAgo(2), actor: { kind: "system", name: "Shopify" }, text: "Shopify confirmed delivery of order #48807." },
    ],
  },
  cus_9LF2R: {
    customerId: "cus_9LF2R",
    money90: 0,
    openCommitments: 0,
    overdueCommitments: 0,
    flags: 0,
    recent: [
      { at: minutesAgo(27), actor: { kind: "agent", agentId: "agt_phone" }, text: "Phone agent (Sierra) answered a call from Lena Ford." },
      { at: daysAgo(6), actor: { kind: "system", name: "Shopify" }, text: "Shopify confirmed delivery of order #48120." },
    ],
  },
  cus_6OH1D: {
    customerId: "cus_6OH1D",
    money90: 120,
    openCommitments: 0,
    overdueCommitments: 0,
    flags: 0,
    recent: [
      { at: daysAgo(3), actor: { kind: "system", name: "NetSuite" }, text: "NetSuite received the returned side tables, marked resellable." },
      { at: daysAgo(12), actor: { kind: "agent", agentId: "agt_support" }, text: "Support agent (Decagon) opened return RMA-47915." },
      { at: daysAgo(70), actor: { kind: "agent", agentId: "agt_support" }, text: "Support agent issued $120.00 store credit for a late delivery." },
    ],
  },
};

/** Per agent and action type, last 30 days. Feeds "Track record" and bulk approval rules. */
export const trackRecords: Record<string, { proposed: number; unchanged: number; changed: number; rejected: number; bad: number }> = {
  "agt_phone:goodwill_payment": { proposed: 18, unchanged: 15, changed: 3, rejected: 0, bad: 0 },
  "agt_sales:discount": { proposed: 41, unchanged: 29, changed: 9, rejected: 3, bad: 1 },
  "agt_procurement:purchase_order": { proposed: 26, unchanged: 24, changed: 2, rejected: 0, bad: 0 },
  "agt_it:access_grant": { proposed: 64, unchanged: 58, changed: 5, rejected: 1, bad: 0 },
  "agt_marketing:email_send": { proposed: 9, unchanged: 7, changed: 2, rejected: 0, bad: 0 },
  "agt_support:refund": { proposed: 212, unchanged: 205, changed: 6, rejected: 1, bad: 0 },
  "agt_phone:customer_promise": { proposed: 133, unchanged: 121, changed: 10, rejected: 2, bad: 2 },
  "agt_phone:store_credit": { proposed: 57, unchanged: 54, changed: 3, rejected: 0, bad: 0 },
};
