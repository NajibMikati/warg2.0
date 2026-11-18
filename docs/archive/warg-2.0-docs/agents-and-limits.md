# Agents and limits

Connect agents from any vendor, set what each may do alone, and let limits follow the record.

Every agent Warg watches has a page: its vendor, owner and model, how much of its work runs without a person, and its limits.

## Limits

A limit is set per kind of action, such as $500.00 per refund. Under it, an approved action runs. Over it, a person decides. Set a limit to 0 to send every one to a person.

## Limit suggestions

When people have approved the same kind of action, unchanged, many times, Warg suggests a higher limit and shows the evidence. A person accepts it; Warg never raises a limit on its own.

## Model changes

When a vendor changes the model behind an agent, Warg tightens its limits the same minute, so more of its actions go to a person. After enough clean decisions on the new model, the limits return.

## Pause

Pause an agent from its page, or pause every agent at once in an incident. While paused, its actions wait in Approvals.

## Exactly how a limit applies

- **The comparison is strictly over.** A limit of $500.00 lets $500.00 through, and sends $500.01 to a person.
- **Limits come after policies.** A limit can stop what a policy allows. It can never allow what a policy stopped.
- **A limit applies only to an `approve`.** A policy's `send_to_person`, `block` or `safer` stands, whatever the limit.
- **Within the limit with no policy, the limit approves.** With no limit and no policy, a person decides.

| Action | A limit measures | If it cannot be measured |
| --- | --- | --- |
| `refund`, `store_credit`, `goodwill_payment`, `discount`, `purchase_order` | `amount`, in cents | `amount` is required for these, so the request is refused. |
| `email_send` | `metadata.audience`, the number of recipients | It goes to a person. |
| `access_grant`, `customer_promise` | Nothing | It goes to a person, every time, if a limit is set. |

## Changing a limit in code

Needs a key with agents:write

```
await warg.agents.update("agt_support", { limits: { refund: 100000 } }); // $1,000.00, in cents
```

The change takes effect on the next check, and is an `agent.updated` event on the record, holding what changed. Keep `agents:write` out of the agent's own key: an agent should not be able to raise its own limit.

The full order of evaluation is in [the decision engine](https://trywarg.com/docs/architecture/decision-engine).

## Who may change a limit

You may loosen only what you could approve yourself. Stopping must never wait for the right person, so tightening is open to anyone signed in.

| Change | Who may make it |
| --- | --- |
| Lower a limit, or pause an agent | Anyone signed in |
| Raise a limit | Someone whose approval authority reaches the new amount, for that action type |
| Resume an agent, or turn on Watch only | Someone whose authority covers every limit the agent holds |

Each change goes on the record with who made it, and the values before and after.
