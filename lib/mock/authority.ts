/**
 * Approval authority (ADDENDUM-02 C2): the most each person can approve, and for which action types.
 * `max` is in dollars; null means no amount limit. The record is generated so nobody approved beyond these.
 */
export const defaultAuthority: Record<string, { max: number | null; types: string[] }> = {
  usr_priya: { max: null, types: ["refund", "store_credit", "goodwill_payment", "discount", "purchase_order", "access_grant", "email_send", "customer_promise"] },
  usr_maya: { max: 2000, types: ["refund", "store_credit", "goodwill_payment", "customer_promise"] },
  usr_daniel: { max: 15000, types: ["discount"] },
  usr_tom: { max: null, types: ["access_grant"] },
  usr_jonah: { max: 50000, types: ["purchase_order", "refund", "store_credit", "goodwill_payment", "customer_promise"] },
  usr_leah: { max: 0, types: [] },
};

/** Who an item goes to when it is above someone's authority. */
export const authorityChain = ["usr_maya", "usr_jonah", "usr_priya"];
