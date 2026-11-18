# Stripe

Connect Stripe to Warg: what Warg reads from it, what it checks, and how to set it up.

Every refund and goodwill payment your agents issue is matched against what Stripe really paid. Warg never moves money.

## What Warg reads from Stripe

- What really happened to each refund and goodwill payment: the amount, the recipient and the reference.
- When it ran, and whether it ran more than once.

## What Warg checks

- The amount matches what was approved.
- The money went to the approved recipient.
- A valid approval stands behind it.
- It ran once, not twice.

## Set it up

1. **Step 1** In Warg, open Settings, then Integrations, and connect Stripe with read access.
2. **Step 2** From then on, every money action your agents take is matched against what Stripe recorded.
3. **Step 3** Exceptions show up the same day, on the month's report, with someone to close each one.

> This connection runs in the demo today, and is not connected for a real workspace yet. See [what is built](https://trywarg.com/docs/architecture/status). To talk about Stripe, [contact us](/contact?source=integrations).
