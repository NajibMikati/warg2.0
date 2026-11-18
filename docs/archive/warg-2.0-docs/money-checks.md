# Money checks

Every money action is matched against the payment system it ran through, the same day, with five checks.

Warg reads what Stripe, Shopify, NetSuite and your bank recorded for each money action your agents take, and compares it with what was approved. Warg never moves money itself.

| Check | Means |
| --- | --- |
| Matches | Amount, recipient and approval agree with what ran. |
| Amount differs | The system moved a different amount than was approved. |
| Recipient differs | The money went to someone else. |
| No valid approval | Money moved with no decision behind it. |
| Executed twice | One approval, two payments. |

## Closing an exception

Open the exception to see what Warg approved beside what the system did. Assign it to a person, or mark it explained with a reason. Either way it stays on the month's report. **Download evidence pack** gives one PDF with the decision, the approval chain, the policy version, the system record and the resolution.

## What a check can and cannot prove

The record shows what your agent told Warg. A money check compares that to what the payment system says happened, which is the only way to catch an agent that acted without asking.

- **It catches** payments with no approval, wrong amounts, wrong recipients and double payments.
- **It cannot catch** a payment in a system Warg is not connected to. A gap in the data can look like nothing went wrong, so watch [connection health](https://trywarg.com/docs/money/systems).

## How a refund finds its approval

| The refund carries | Warg matches it to | Shown as |
| --- | --- | --- |
| `warg_action` in its metadata | That action, exactly | By reference |
| No `warg_action` | The latest approved refund of the same amount and currency, to the same customer, decided in the 14 days before, not already paid | By amount and customer |
| Neither matches | Nothing | No valid approval |

In Watch only every action goes through, so a refund counts as approved only if Warg would have approved it. An approved refund with nothing paid after three days shows as **Not paid**: worth a look, and not an exception, because the agent may not have acted yet.

## Through the API

| Call | Does |
| --- | --- |
| `GET /v1/money` | Every check from the last 120 days, newest first, and which systems are connected. A key with `records:read` can read it. |
| `POST /v1/money/{id}/explain` | A signed-in person says why an exception is all right, with a `note`. It goes on the record as `money.explained`. |
| `POST /v1/connections` | Connects Stripe, with its signing secret. |
| `GET /v1/connections` | The working connections, with their hints and events address. Never the secret. |
| `DELETE /v1/connections/{id}` | Disconnects. Deliveries to its address stop at once. |
