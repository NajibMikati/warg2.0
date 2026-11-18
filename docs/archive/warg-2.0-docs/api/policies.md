# Policies

Policies, their versions and steps.

## The policy object

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | No | Unique id, starting `pol_`. |
| `type` | enum | No | `action` or `customer_check`. |
| `action_types` | array | No | The action types it applies to. |
| `version` | integer | No | The published version. |
| `sentence` | string | No | The policy in one sentence, generated from its steps. |

Response

```json
{
  "id": "pol_refunds",
  "object": "policy",
  "name": "Refunds over limit",
  "type": "action",
  "action_types": [
    "refund",
    "store_credit",
    "goodwill_payment"
  ],
  "version": 4,
  "sentence": "Refunds over $5,000.00 are blocked. Refunds over $500.00 need approval from Support leads.",
  "published_at": "2026-10-12T15:10:00Z"
}
```

## List policies

`GET /v1/policies`

Every policy, published versions only.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `limit` | integer | No | How many to return, 1 to 100. Default 20. |
| `cursor` | string | No | The `next_cursor` from the previous page. |

cURL

```bash
curl -X GET https://api.trywarg.com/v1/policies \
  -H "Authorization: Bearer $WARG_API_KEY"
```

TypeScript

```ts
import { Warg } from "@trywarg/sdk";

const warg = new Warg({ apiKey: process.env.WARG_API_KEY });

const result = await warg.policies.list();
```

Response

```json
{
  "object": "list",
  "data": [
    {
      "id": "pol_refunds",
      "object": "policy",
      "name": "Refunds over limit",
      "type": "action",
      "action_types": [
        "refund",
        "store_credit",
        "goodwill_payment"
      ],
      "version": 4,
      "sentence": "Refunds over $5,000.00 are blocked. Refunds over $500.00 need approval from Support leads.",
      "published_at": "2026-10-12T15:10:00Z"
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

## Retrieve a policy

`GET /v1/policies/{id}`

Add `?version=3` for an earlier version.

cURL

```bash
curl -X GET https://api.trywarg.com/v1/policies/{id} \
  -H "Authorization: Bearer $WARG_API_KEY"
```

TypeScript

```ts
import { Warg } from "@trywarg/sdk";

const warg = new Warg({ apiKey: process.env.WARG_API_KEY });

const result = await warg.policies.retrieve("pol_refunds");
```

Response

```json
{
  "id": "pol_refunds",
  "object": "policy",
  "name": "Refunds over limit",
  "type": "action",
  "action_types": [
    "refund",
    "store_credit",
    "goodwill_payment"
  ],
  "version": 4,
  "sentence": "Refunds over $5,000.00 are blocked. Refunds over $500.00 need approval from Support leads.",
  "published_at": "2026-10-12T15:10:00Z"
}
```
