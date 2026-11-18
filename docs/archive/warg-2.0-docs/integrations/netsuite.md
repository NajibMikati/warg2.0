# NetSuite

Connect NetSuite to Warg: what Warg reads from it, what it checks, and how to set it up.

Purchase orders your agents raise are matched against NetSuite. Warg never moves money.

## What Warg reads from NetSuite

- What really happened to each purchase order: the amount, the recipient and the reference.
- When it ran, and whether it ran more than once.

## What Warg checks

- The amount matches what was approved.
- The money went to the approved recipient.
- A valid approval stands behind it.
- It ran once, not twice.

## Set it up

1. **Step 1** In Warg, open Settings, then Integrations, and connect NetSuite with read access.
2. **Step 2** From then on, every money action your agents take is matched against what NetSuite recorded.
3. **Step 3** Exceptions show up the same day, on the month's report, with someone to close each one.

> This connection runs in the demo today, and is not connected for a real workspace yet. See [what is built](https://trywarg.com/docs/architecture/status). To talk about NetSuite, [contact us](/contact?source=integrations).
