# Systems of record

Connect Stripe, Shopify, NetSuite and your bank.

## Connecting a system

In **Settings**, **Integrations**, connect each system with read-only access.

## What Warg reads

Payments, refunds and orders: amount, recipient, reference and time. Warg never moves money or changes records.

## Health

Each connection shows when it last reported. A connection that stops reporting is flagged, because missing data looks like matching data.

## Which system checks what

| System | Used to match |
| --- | --- |
| Stripe | Refunds and payments |
| Adyen | Refunds and payouts across regions |
| PayPal | Refunds and disputes |
| Square | In-store refunds and credits |
| Shopify | Orders, credits and discounts |
| NetSuite | Purchase orders and payouts |
| Bank, through Plaid | Payouts against your bank feed |
| Brex, Ramp | Card spend for purchase orders |

## Reading Health

**Settings**, **Health** shows each connection as Healthy, Errors or Not connected, with its events today. Act on Errors quickly: a system that stops reporting means payments in that period cannot be checked at all.

## Connect Stripe

Stripe tells Warg about each refund as it happens, through a webhook endpoint Warg gives you. Warg only listens: it never holds a Stripe API key and cannot move money.

1. **Create the connection** Someone with no limit on at least one kind of action calls `POST /v1/connections` with `system: "stripe"` and the endpoint's signing secret. Warg answers with an `events_url`. Live and test mode are connected separately.
2. **Add the endpoint in Stripe** In Stripe, **Developers**, **Webhooks**, add an endpoint at the `events_url`, and choose `refund.created`, `refund.updated` and `refund.failed`. Copy its signing secret, starting `whsec_`, into the first step.
3. **Name the action on each refund** When your agent refunds, put the Warg check's id in the refund's metadata as `warg_action`, and the customer as `warg_customer`. Warg then ties the refund to its approval exactly. Without them, Warg matches the same amount to the same customer within 14 days, and says so.

A refund that names its approval

```
const check = await warg.check({ agent: "agt_support", action: "refund", amount: 4200, customer: "cus_7HX2Q" });
if (check.outcome === "approve") {
  await stripe.refunds.create({
    charge: order.chargeId,
    amount: 4200,
    metadata: { warg_action: check.id, warg_customer: "cus_7HX2Q" },
  });
}
```

Every delivery's signature is checked against the secret before anything is read, and a delivery older than five minutes is refused. Each event is kept once however often Stripe retries it, and goes on the record as `payment.reported`. The secret is stored sealed, and nobody can read it back, including through the API.

> Stripe refunds are checked today. Shopify, NetSuite, Adyen and bank feeds are in early access.
