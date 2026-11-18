# Decisions

The answer to every action: who or what decided, why, and under which policy version.

## The decision object

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | No | Unique id, starting `dec_`. |
| `action` | string | No | The action decided. |
| `outcome` | enum | No | `approve`, `reject`, `change`, `safer` or `block`. |
| `decided_by` | object | No | `{ kind, id }`, with `kind` as `policy`, `user` or `timeout`. A delegate's also has `on_behalf_of`. |
| `final_at` | timestamp | No | When it can no longer be undone. Do not act on a person's decision before this. |
| `reason` | string | No | The sentence the agent was given. |
| `why` | array | No | Every fact that led here, in sentences. |
| `instead` | object | No | With `safer`: the version to carry out. |
| `policy` | string or null | No | The policy that decided, if one did. |
| `policy_version` | integer or null | No | The version in force when it was decided. |
| `policy_step` | integer or null | No | The step that matched. Null when no step did. |
| `watch_only` | boolean | No | Whether the agent was in Watch only. |
| `would_have` | object | No | With Watch only: the full answer Warg would have given. |
| `decided_at` | timestamp | No | When it was decided. |
| `hash` | string | No | This decision's hash on the record. A later change shows. |
| `livemode` | boolean | No | False for a test key. |

Response

```json
{
  "id": "dec_01k7xq7b3yfh2m6tq9d4s8",
  "object": "decision",
  "action": "act_01k7xq7b2kd8w5n3rc7g1j",
  "outcome": "approve",
  "decided_by": {
    "kind": "policy",
    "id": "pol_refunds"
  },
  "final_at": "2026-10-18T13:44:02.118Z",
  "reason": "Refunds over limit allows this.",
  "why": [
    "Refunds over limit: No step matches, so the policy approves it on its own."
  ],
  "policy": "pol_refunds",
  "policy_version": 1,
  "policy_step": null,
  "watch_only": false,
  "decided_at": "2026-10-18T13:44:02.118Z",
  "hash": "9f2c1e04b7a35d68c1e0f4a27b96d3058ea14c7f20d6b38e91a5c07f3d2e4b16",
  "livemode": true
}
```

## List decisions

`GET /v1/decisions`

Newest first.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `outcome` | enum | No | Only this outcome. |
| `decided_by` | enum | No | `policy`, `user` or `timeout`. |
| `limit` | integer | No | How many to return, 1 to 100. Default 20. |
| `cursor` | string | No | The `next_cursor` from the previous page. |

cURL

```bash
curl -X GET https://api.trywarg.com/v1/decisions \
  -H "Authorization: Bearer $WARG_API_KEY"
```

TypeScript

```ts
import { Warg } from "@trywarg/sdk";

const warg = new Warg({ apiKey: process.env.WARG_API_KEY });

const result = await warg.decisions.list();
```

Response

```json
{
  "object": "list",
  "data": [
    {
      "id": "dec_01k7xq7b3yfh2m6tq9d4s8",
      "object": "decision",
      "action": "act_01k7xq7b2kd8w5n3rc7g1j",
      "outcome": "approve",
      "decided_by": {
        "kind": "policy",
        "id": "pol_refunds"
      },
      "final_at": "2026-10-18T13:44:02.118Z",
      "reason": "Refunds over limit allows this.",
      "why": [
        "Refunds over limit: No step matches, so the policy approves it on its own."
      ],
      "policy": "pol_refunds",
      "policy_version": 1,
      "policy_step": null,
      "watch_only": false,
      "decided_at": "2026-10-18T13:44:02.118Z",
      "hash": "9f2c1e04b7a35d68c1e0f4a27b96d3058ea14c7f20d6b38e91a5c07f3d2e4b16",
      "livemode": true
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

## Retrieve a decision

`GET /v1/decisions/{id}`

One decision. An action waiting on a person has no decision yet.

cURL

```bash
curl -X GET https://api.trywarg.com/v1/decisions/{id} \
  -H "Authorization: Bearer $WARG_API_KEY"
```

TypeScript

```ts
import { Warg } from "@trywarg/sdk";

const warg = new Warg({ apiKey: process.env.WARG_API_KEY });

const result = await warg.decisions.retrieve("dec_01k7xq7b3yfh2m6tq9d4s8");
```

Response

```json
{
  "id": "dec_01k7xq7b3yfh2m6tq9d4s8",
  "object": "decision",
  "action": "act_01k7xq7b2kd8w5n3rc7g1j",
  "outcome": "approve",
  "decided_by": {
    "kind": "policy",
    "id": "pol_refunds"
  },
  "final_at": "2026-10-18T13:44:02.118Z",
  "reason": "Refunds over limit allows this.",
  "why": [
    "Refunds over limit: No step matches, so the policy approves it on its own."
  ],
  "policy": "pol_refunds",
  "policy_version": 1,
  "policy_step": null,
  "watch_only": false,
  "decided_at": "2026-10-18T13:44:02.118Z",
  "hash": "9f2c1e04b7a35d68c1e0f4a27b96d3058ea14c7f20d6b38e91a5c07f3d2e4b16",
  "livemode": true
}
```
