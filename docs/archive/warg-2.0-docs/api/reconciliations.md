# Reconciliations

Money checks and their results.

## The reconciliation object

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | No | Unique id, starting `rec_`. |
| `check` | enum | No | `matched`, `amount_differs`, `recipient_differs`, `no_valid_approval` or `executed_twice`. |
| `status` | enum | No | `matched`, `pending`, `exception` or `explained`. |
| `warg_amount` | integer | No | What Warg approved, in cents. |
| `system_amount` | integer | No | What the system recorded, in cents. |

Response

```json
{
  "id": "rec_8KQ2",
  "object": "reconciliation",
  "decision": "dec_DVD88",
  "system": "stripe",
  "check": "executed_twice",
  "status": "exception",
  "warg_amount": 285580,
  "system_amount": 571160,
  "reference": "re_14561142"
}
```

## List reconciliations

`GET /v1/reconciliations`

Filter by `status=exception` for open items.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `status` | enum | No | Only this status. |
| `limit` | integer | No | How many to return, 1 to 100. Default 20. |
| `cursor` | string | No | The `next_cursor` from the previous page. |

cURL

```bash
curl -X GET https://api.trywarg.com/v1/reconciliations \
  -H "Authorization: Bearer $WARG_API_KEY"
```

TypeScript

```ts
import { Warg } from "@trywarg/sdk";

const warg = new Warg({ apiKey: process.env.WARG_API_KEY });

const result = await warg.reconciliations.list();
```

Response

```json
{
  "object": "list",
  "data": [
    {
      "id": "rec_8KQ2",
      "object": "reconciliation",
      "decision": "dec_DVD88",
      "system": "stripe",
      "check": "executed_twice",
      "status": "exception",
      "warg_amount": 285580,
      "system_amount": 571160,
      "reference": "re_14561142"
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

## Explain an exception

`POST /v1/reconciliations/{id}/explain`

Closes an exception with a reason that stays on the record.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `note` | string | Yes | Why it is acceptable. |

cURL

```bash
curl -X POST https://api.trywarg.com/v1/reconciliations/{id}/explain \
  -H "Authorization: Bearer $WARG_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"note":"Duplicate reversed in Stripe the next day."}'
```

TypeScript

```ts
import { Warg } from "@trywarg/sdk";

const warg = new Warg({ apiKey: process.env.WARG_API_KEY });

const result = await warg.reconciliations.explain("rec_8KQ2", {
  "note": "Duplicate reversed in Stripe the next day."
});
```

Response

```json
{
  "id": "rec_8KQ2",
  "object": "reconciliation",
  "decision": "dec_DVD88",
  "system": "stripe",
  "check": "executed_twice",
  "status": "explained",
  "warg_amount": 285580,
  "system_amount": 571160,
  "reference": "re_14561142"
}
```
