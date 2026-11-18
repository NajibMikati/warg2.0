# Agents

Agents, their limits and their status.

## The agent object

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | No | Unique id, starting `agt_`. |
| `vendor` | string | No | Where it runs, or `in_house`. |
| `model` | string | No | The model it last reported. |
| `status` | enum | No | `active` or `paused`. |
| `watch_only` | boolean | No | Whether Warg only records. |
| `limits` | object | No | Per action type: cents for money, recipients for `email_send`. |

Response

```json
{
  "id": "agt_support",
  "object": "agent",
  "name": "Support agent",
  "vendor": "decagon",
  "model": "2026-10-02",
  "owner": "usr_maya",
  "status": "active",
  "watch_only": false,
  "limits": {
    "refund": 50000,
    "store_credit": 75000,
    "goodwill_payment": 10000
  }
}
```

## List agents

`GET /v1/agents`

Every agent in the workspace.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `limit` | integer | No | How many to return, 1 to 100. Default 20. |
| `cursor` | string | No | The `next_cursor` from the previous page. |

cURL

```bash
curl -X GET https://api.trywarg.com/v1/agents \
  -H "Authorization: Bearer $WARG_API_KEY"
```

TypeScript

```ts
import { Warg } from "@trywarg/sdk";

const warg = new Warg({ apiKey: process.env.WARG_API_KEY });

const result = await warg.agents.list();
```

Response

```json
{
  "object": "list",
  "data": [
    {
      "id": "agt_support",
      "object": "agent",
      "name": "Support agent",
      "vendor": "decagon",
      "model": "2026-10-02",
      "owner": "usr_maya",
      "status": "active",
      "watch_only": false,
      "limits": {
        "refund": 50000,
        "store_credit": 75000,
        "goodwill_payment": 10000
      }
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

## Connect an agent

`POST /v1/agents`

From now on its checks are decided against these limits. It starts in Watch only unless you say otherwise. Needs the `agents:write` scope, or a signed-in owner or admin, who can set limits only up to their own approval authority. The connection goes on the record.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `name` | string | Yes | How the agent appears in Approvals and the record. |
| `vendor` | enum | Yes | Where it runs: `decagon`, `sierra`, `intercom`, `ada`, `zendesk`, `salesforce`, `kustomer`, `gorgias`, `freshdesk` or `in_house`. |
| `limits` | object | No | Per action type, in cents. Leave one out and every action of that type goes to a person. |
| `watch_only` | boolean | No | Defaults to true: decisions are recorded, nothing is held. |
| `id` | string | No | Your own id for it, like `agt_returns_agent`. Warg makes one from the name otherwise. |

cURL

```bash
curl -X POST https://api.trywarg.com/v1/agents \
  -H "Authorization: Bearer $WARG_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"name":"Returns agent","vendor":"decagon","limits":{"refund":25000}}'
```

TypeScript

```ts
import { Warg } from "@trywarg/sdk";

const warg = new Warg({ apiKey: process.env.WARG_API_KEY });

const result = await warg.agents.create({
  "name": "Returns agent",
  "vendor": "decagon",
  "limits": {
    "refund": 25000
  }
});
```

Response

```json
{
  "id": "agt_returns_agent_3f9a1c",
  "object": "agent",
  "name": "Returns agent",
  "vendor": "decagon",
  "model": "2026-10-02",
  "owner": "usr_maya",
  "status": "active",
  "watch_only": true,
  "limits": {
    "refund": 25000
  }
}
```

## Retrieve an agent

`GET /v1/agents/{id}`

The agent, when it was connected, and its `activity`: its first and latest actions and how many in the last 30 days. `first_action` stays null until the agent's first check arrives, which is how you know it routes through Warg.

cURL

```bash
curl -X GET https://api.trywarg.com/v1/agents/{id} \
  -H "Authorization: Bearer $WARG_API_KEY"
```

TypeScript

```ts
import { Warg } from "@trywarg/sdk";

const warg = new Warg({ apiKey: process.env.WARG_API_KEY });

const result = await warg.agents.retrieve("agt_support");
```

Response

```json
{
  "id": "agt_support",
  "object": "agent",
  "name": "Support agent",
  "vendor": "decagon",
  "model": "2026-10-02",
  "owner": "usr_maya",
  "status": "active",
  "watch_only": false,
  "limits": {
    "refund": 50000,
    "store_credit": 75000,
    "goodwill_payment": 10000
  },
  "connected_at": "2026-10-18T14:02:11.000Z",
  "activity": {
    "first_action_at": "2026-10-18T14:03:40.000Z",
    "last_action_at": "2026-10-18T14:03:40.000Z",
    "actions_30d": 1,
    "first_action": {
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
  }
}
```

## Update an agent

`PATCH /v1/agents/{id}`

Change limits, Watch only or status. Needs the `agents:write` scope. The change goes on the record, before and after, and applies from the next check.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `limits` | object | No | Limits to change. Those you leave out stay as they are. |
| `watch_only` | boolean | No | Turn Watch only on or off. |
| `status` | enum | No | `active` or `paused`. |

cURL

```bash
curl -X PATCH https://api.trywarg.com/v1/agents/{id} \
  -H "Authorization: Bearer $WARG_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"limits":{"refund":75000}}'
```

TypeScript

```ts
import { Warg } from "@trywarg/sdk";

const warg = new Warg({ apiKey: process.env.WARG_API_KEY });

const result = await warg.agents.update("agt_support", {
  "limits": {
    "refund": 75000
  }
});
```

Response

```json
{
  "id": "agt_support",
  "object": "agent",
  "name": "Support agent",
  "vendor": "decagon",
  "model": "2026-10-02",
  "owner": "usr_maya",
  "status": "active",
  "watch_only": false,
  "limits": {
    "refund": 75000,
    "store_credit": 75000,
    "goodwill_payment": 10000
  }
}
```
