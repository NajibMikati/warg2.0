# Checks

Ask Warg about an action before an agent takes it. The call behind every SDK.

A check is the one call an agent must make. It tells Warg what the agent wants to do; Warg answers straight away, and the action, the answer and the reasoning go on the [record](https://trywarg.com/docs/api/record) in the same transaction. If the record cannot be written, you get an error rather than an answer.

## How Warg decides

1. **A paused agent stops here** Anything a paused agent proposes is blocked.
2. **Policies run** Every published action policy for this agent and action runs, top step to bottom, and the first step that matches is that policy's answer. Across policies the strictest answer stands: `block`, then `send_to_person`, then `safer`, then `approve`.
3. **Limits apply** If nothing is stricter than `approve`, the agent's limit for this action is checked. Exactly at the limit goes ahead; one cent over goes to a person.
4. **A person is chosen** If a person must decide, Warg picks the first one in the approval chain whose authority covers this action at this size, starting with the group the policy names.
5. **Watch only is applied last** An agent in Watch only always gets `approve`. What Warg would have said is kept in `would_have` and on the record, and no person is asked.

## When Warg cannot be sure

Warg never approves by default. Each of these goes to a person, or is blocked when no one can decide:

- **No rule covers it.** No policy applies and the agent has no limit for this action.
- **A fact is missing.** A policy step depends on something you did not send, such as `rate` for a discount, and that step cannot be ruled out using the facts you did send.
- **A fact is unusable.** A number field arrives as words.
- **A limit cannot be measured.** The agent has a limit for `email_send` and no `audience` was given.
- **No one has the authority.** Nobody in the chain can approve this kind of action at this size. The outcome is `block`, with the reason `No one here can approve this.`

## Facts for policies

Policies read `amount` from the request, in dollars after converting from cents, and everything else from `metadata`: `rate`, `audience`, `system`, `message`, `customer_tenure_years`, `date_confirmed` and `repeat_contacts`. Your agent is asserting these facts, and Warg keeps them on the record as sent. `metadata` cannot replace `amount`.

## The check result object

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | No | The action's id. Use it to look up the action later. |
| `object` | string | No | Always `check`. |
| `outcome` | enum | No | `approve`, `send_to_person`, `safer` or `block`. Act only on this. |
| `reason` | string | No | Why, in a sentence you can show the customer. |
| `to` | string | No | With `send_to_person`: the name of the person deciding. |
| `to_id` | string | No | With `send_to_person`: that person's id. |
| `instead` | object | No | With `safer`: `{ description }`, the version to carry out. |
| `decision` | string or null | No | The decision's id. Null while a person has yet to decide. |
| `timeout_at` | timestamp | No | With `send_to_person`: when it moves on if nobody decides. |
| `hash` | string | No | This answer's hash on the record. |
| `watch_only` | boolean | No | Present and true when the agent is in Watch only. |
| `would_have` | object | No | With Watch only: `{ outcome, reason, to }`, what Warg would have said. |
| `livemode` | boolean | No | False for a test key. |

Response

```json
{
  "id": "act_01k7xq4m9pzt3h8wvn2c6r",
  "object": "check",
  "outcome": "send_to_person",
  "reason": "A person needs to review this.",
  "to": "Daniel Okafor",
  "to_id": "usr_daniel",
  "decision": null,
  "timeout_at": "2026-10-18T17:02:11.204Z",
  "hash": "9f2c1e04b7a35d68c1e0f4a27b96d3058ea14c7f20d6b38e91a5c07f3d2e4b16",
  "livemode": true
}
```

## Check an action

`POST /v1/checks`

Runs the action through the agent's policies and limits and answers at once. Send an `Idempotency-Key` so a retry cannot create a second action; the SDK does this for you.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `agent` | string | Yes | The agent's id. |
| `action` | enum | Yes | `refund`, `store_credit`, `goodwill_payment`, `discount`, `purchase_order`, `access_grant`, `email_send` or `customer_promise`. |
| `amount` | integer | No | In cents. Required for `refund`, `store_credit`, `goodwill_payment`, `discount` and `purchase_order`. |
| `currency` | string | No | Only `usd` for now, which is also the default. |
| `customer` | string | No | The customer it is for, up to 128 characters. |
| `metadata` | object | No | Up to 20 keys and 8 KB, kept on the record. Policies read their facts from here. |

cURL

```bash
curl -X POST https://api.trywarg.com/v1/checks \
  -H "Authorization: Bearer $WARG_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"agent":"agt_sales","action":"discount","amount":1200000,"customer":"cus_8KQ1M","metadata":{"rate":35}}'
```

TypeScript

```ts
import { Warg } from "@trywarg/sdk";

const warg = new Warg({ apiKey: process.env.WARG_API_KEY });

const result = await warg.check({
  "agent": "agt_sales",
  "action": "discount",
  "amount": 1200000,
  "customer": "cus_8KQ1M",
  "metadata": {
    "rate": 35
  }
});
```

Response

```json
{
  "id": "act_01k7xq4m9pzt3h8wvn2c6r",
  "object": "check",
  "outcome": "send_to_person",
  "reason": "A person needs to review this.",
  "to": "Daniel Okafor",
  "to_id": "usr_daniel",
  "decision": null,
  "timeout_at": "2026-10-18T17:02:11.204Z",
  "hash": "9f2c1e04b7a35d68c1e0f4a27b96d3058ea14c7f20d6b38e91a5c07f3d2e4b16",
  "livemode": true
}
```
