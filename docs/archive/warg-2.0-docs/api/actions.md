# Actions

Every action your agents proposed, with its status.

## The action object

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | No | Unique id, starting `act_`. |
| `type` | enum | No | The kind of action. |
| `agent` | string | No | The agent that proposed it. |
| `amount` | integer | No | In cents, for money actions. |
| `customer` | string | No | The customer, when there is one. |
| `currency` | string or null | No | `usd`, when there is an amount. |
| `summary` | string | No | The action in words. |
| `status` | enum | No | `waiting`, `approved`, `rejected` or `blocked`. `reversed` arrives later. |
| `reason` | string | No | The answer the agent was given. |
| `assigned_to` | string or null | No | The person it went to. |
| `assigned_for` | string or null | No | When they are standing in: who for. |
| `decision` | string or null | No | The decision that stands. |
| `timeout_at` | timestamp or null | No | While waiting: when it moves on. |
| `metadata` | object | No | What the agent sent. |
| `created_at` | timestamp | No | When the agent proposed it. |
| `livemode` | boolean | No | False for a test key. |

Response

```json
{
  "id": "act_01k7xq4m9pzt3h8wvn2c6r",
  "object": "action",
  "type": "refund",
  "agent": "agt_support",
  "amount": 86000,
  "currency": "usd",
  "customer": "cus_7HX2Q",
  "summary": "Refund $860.00 for cus_7HX2Q",
  "status": "waiting",
  "reason": "A person needs to review this.",
  "assigned_to": "usr_maya",
  "assigned_for": null,
  "decision": null,
  "timeout_at": "2026-10-18T17:02:11.204Z",
  "metadata": {
    "order": "1042"
  },
  "created_at": "2026-10-18T13:02:11.204Z",
  "livemode": true
}
```

## List actions

`GET /v1/actions`

Newest first.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `status` | enum | No | Only actions with this status. |
| `agent` | string | No | Only this agent's actions. |
| `limit` | integer | No | How many to return, 1 to 100. Default 20. |
| `cursor` | string | No | The `next_cursor` from the previous page. |

cURL

```bash
curl -X GET https://api.trywarg.com/v1/actions \
  -H "Authorization: Bearer $WARG_API_KEY"
```

TypeScript

```ts
import { Warg } from "@trywarg/sdk";

const warg = new Warg({ apiKey: process.env.WARG_API_KEY });

const result = await warg.actions.list();
```

Response

```json
{
  "object": "list",
  "data": [
    {
      "id": "act_01k7xq4m9pzt3h8wvn2c6r",
      "object": "action",
      "type": "refund",
      "agent": "agt_support",
      "amount": 86000,
      "currency": "usd",
      "customer": "cus_7HX2Q",
      "summary": "Refund $860.00 for cus_7HX2Q",
      "status": "waiting",
      "reason": "A person needs to review this.",
      "assigned_to": "usr_maya",
      "assigned_for": null,
      "decision": null,
      "timeout_at": "2026-10-18T17:02:11.204Z",
      "metadata": {
        "order": "1042"
      },
      "created_at": "2026-10-18T13:02:11.204Z",
      "livemode": true
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

## Retrieve an action

`GET /v1/actions/{id}`

One action by id.

cURL

```bash
curl -X GET https://api.trywarg.com/v1/actions/{id} \
  -H "Authorization: Bearer $WARG_API_KEY"
```

TypeScript

```ts
import { Warg } from "@trywarg/sdk";

const warg = new Warg({ apiKey: process.env.WARG_API_KEY });

const result = await warg.actions.retrieve("act_01k7xq4m9pzt3h8wvn2c6r");
```

Response

```json
{
  "id": "act_01k7xq4m9pzt3h8wvn2c6r",
  "object": "action",
  "type": "refund",
  "agent": "agt_support",
  "amount": 86000,
  "currency": "usd",
  "customer": "cus_7HX2Q",
  "summary": "Refund $860.00 for cus_7HX2Q",
  "status": "waiting",
  "reason": "A person needs to review this.",
  "assigned_to": "usr_maya",
  "assigned_for": null,
  "decision": null,
  "timeout_at": "2026-10-18T17:02:11.204Z",
  "metadata": {
    "order": "1042"
  },
  "created_at": "2026-10-18T13:02:11.204Z",
  "livemode": true
}
```
