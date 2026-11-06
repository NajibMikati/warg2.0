/**
 * Money checks: what a payment system says it paid, matched against what Warg approved. Pure, so the same answer comes
 * from the same facts every time, and nothing about a check is stored that the record and the payment events cannot
 * rebuild.
 */

export type PaymentStatus = "pending" | "succeeded" | "failed" | "canceled" | "requires_action";

/** One refund as the payment system last described it. Several events about one refund collapse to its latest. */
export type Payment = { system: "Stripe"; ref: string; amount: number; currency: string; customer: string | null; action: string | null; status: PaymentStatus; occurredAt: string };

/** An action Warg answered, with the decision that stands. */
export type AnsweredAction = {
  id: string;
  type: string;
  amount: number | null;
  currency: string | null;
  customer: string | null;
  status: string;
  /** What was approved: a person's changed amount where there is one, else the amount asked for. */
  approvedAmount: number | null;
  decisionId: string | null;
  decidedAt: string | null;
  watchOnly: boolean;
  /** In Watch only, what Warg would have answered had it been deciding. */
  wouldHave: string | null;
};

export type MoneyCheckKind = "matched" | "amount_differs" | "recipient_differs" | "no_valid_approval" | "executed_twice" | "not_paid";
export type MoneyCheck = {
  id: string;
  system: "Stripe";
  ref: string | null;
  action: string | null;
  decision: string | null;
  warg_amount: number | null;
  system_amount: number | null;
  currency: string;
  warg_customer: string | null;
  system_customer: string | null;
  check: MoneyCheckKind;
  status: "matched" | "exception" | "pending";
  /** How the payment was tied to its action: the action id it carried, or the same amount and customer. */
  matched_by: "reference" | "amount_and_customer" | null;
  at: string;
};

/** Refunds are what the payment connection reports today. */
export const RECONCILED_TYPES = ["refund"];
/** How far back from a payment an approval may be and still be the one it carried out, when it names none. */
export const INFER_WINDOW_DAYS = 14;
/** How long an approved refund may go unpaid before the check says so. It is not an exception: the agent may not have acted. */
export const NOT_PAID_AFTER_DAYS = 3;

const DAY = 86_400_000;
const time = (s: string) => new Date(s).getTime();

/** The latest word on each refund, by its reference. */
export function latestPayments(events: Payment[]) {
  const by = new Map<string, Payment>();
  for (const e of [...events].sort((a, b) => time(a.occurredAt) - time(b.occurredAt))) by.set(e.ref, e);
  return [...by.values()];
}

function validlyApproved(a: AnsweredAction) {
  if (a.status !== "approved") return false;
  // In Watch only every action goes through. It counts as approved only if Warg would have approved it.
  return !(a.watchOnly && a.wouldHave && a.wouldHave !== "approve");
}

export function reconcile(actions: AnsweredAction[], paymentEvents: Payment[], now = new Date()): MoneyCheck[] {
  const byId = new Map(actions.map((a) => [a.id, a]));
  const reconciled = actions.filter((a) => RECONCILED_TYPES.includes(a.type));
  const paid = new Map<string, number>();
  const out: MoneyCheck[] = [];

  const payments = latestPayments(paymentEvents)
    .filter((p) => p.status !== "failed" && p.status !== "canceled")
    .sort((a, b) => time(a.occurredAt) - time(b.occurredAt) || a.ref.localeCompare(b.ref));

  for (const p of payments) {
    let action = p.action ? byId.get(p.action) : undefined;
    let matchedBy: MoneyCheck["matched_by"] = action ? "reference" : null;
    if (!p.action) {
      // No reference: the closest earlier approval of the same amount, to the same customer, not yet paid.
      const at = time(p.occurredAt);
      action = reconciled
        .filter((a) => validlyApproved(a) && !paid.has(a.id) && a.approvedAmount === p.amount && (a.currency ?? "usd") === p.currency && a.customer && a.customer === p.customer && a.decidedAt && time(a.decidedAt) <= at && at - time(a.decidedAt) <= INFER_WINDOW_DAYS * DAY)
        .sort((x, y) => time(y.decidedAt!) - time(x.decidedAt!))[0];
      if (action) matchedBy = "amount_and_customer";
    }
    const base = {
      id: `${p.system.toLowerCase()}:${p.ref}`,
      system: p.system,
      ref: p.ref,
      action: action?.id ?? p.action,
      decision: action?.decisionId ?? null,
      warg_amount: action?.approvedAmount ?? null,
      system_amount: p.amount,
      currency: p.currency,
      warg_customer: action?.customer ?? null,
      system_customer: p.customer,
      matched_by: matchedBy,
      at: p.occurredAt,
    };
    const pending = p.status !== "succeeded";
    let check: MoneyCheckKind;
    if (!action || !validlyApproved(action)) check = "no_valid_approval";
    else if (!pending && paid.has(action.id)) check = "executed_twice";
    else if (action.approvedAmount !== p.amount || (action.currency ?? "usd") !== p.currency) check = "amount_differs";
    else if (action.customer && p.customer && action.customer !== p.customer) check = "recipient_differs";
    else check = "matched";
    if (action && !pending) paid.set(action.id, (paid.get(action.id) ?? 0) + 1);
    out.push({ ...base, check, status: pending ? "pending" : check === "matched" ? "matched" : "exception" });
  }

  for (const a of reconciled) {
    if (!validlyApproved(a) || paid.has(a.id) || !a.decidedAt || out.some((c) => c.action === a.id)) continue;
    if (now.getTime() - time(a.decidedAt) < NOT_PAID_AFTER_DAYS * DAY) continue;
    out.push({ id: `action:${a.id}`, system: "Stripe", ref: null, action: a.id, decision: a.decisionId, warg_amount: a.approvedAmount, system_amount: null, currency: a.currency ?? "usd", warg_customer: a.customer, system_customer: null, check: "not_paid", status: "pending", matched_by: null, at: a.decidedAt });
  }
  return out.sort((x, y) => time(y.at) - time(x.at) || x.id.localeCompare(y.id));
}
