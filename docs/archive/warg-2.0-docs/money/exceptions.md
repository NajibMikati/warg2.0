# Exceptions

Assign, explain and close a payment that did not match.

An exception is a money action whose check failed. Open it from **Audits** to see what Warg approved beside what the system did.

## Assigning

Choose a person under **Assign**. They are notified and the exception shows as theirs until closed.

## Explaining

**Mark as explained** asks for a reason, such as a fee kept by the carrier. The reason is kept with the exception.

## On the report

Open exceptions block the month's sign-off. Explained ones are listed with their reasons.

## What each check finds

| Check | Control | What it means | Where to start |
| --- | --- | --- | --- |
| Matched | FIN-02 | The payment reconciles to what was approved. | Nothing to do. |
| No valid approval | FIN-01 | Money moved over a limit with no approval behind it. | Treat as serious. Find out how the agent acted without asking. |
| Amount differs | FIN-04 | The payment does not match the approved amount. | Often a fee or a partial shipment. Confirm before explaining. |
| Recipient differs | FIN-05 | The money reached someone other than the approved recipient. | Treat as serious until you can name the recipient. |
| Executed twice | FIN-06 | One approval, two payments. | Reverse one, then check the agent's retry behavior. |

## Closing one

Only an explanation closes an exception. The reason is required, and it stays with the exception, the month's report and the evidence pack, with who wrote it and when. Write it for an auditor who has never seen the case.

| Weak | Strong |
| --- | --- |
| Checked, fine. | Carrier kept a $33.14 shipping fee on order 1042. Confirmed with Stripe; customer told. |
| Duplicate. | Provider retried after a timeout. Second charge reversed the next day. Agent now sends an idempotency key. |

## How exceptions affect the month

Audits counts what is left before sign-off, and each explanation brings it down. A month cannot be signed off with anything open. See [Reports and sign-off](https://trywarg.com/docs/reports).
