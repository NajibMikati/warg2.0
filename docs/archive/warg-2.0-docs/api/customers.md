# Customers

A customer's history, promises and data access.

## The customer object

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | No | Unique id, starting `cus_`. |
| `since` | date | No | When they became a customer. |
| `money_to_customer` | integer | No | Lifetime, in cents, after reversals. |
| `open_commitments` | integer | No | Promises not yet kept. |

Response

```json
{
  "id": "cus_7HX2Q",
  "object": "customer",
  "name": "Dana Whitfield",
  "email": "dana.whitfield@gmail.com",
  "since": "2020-05-14",
  "money_to_customer": 200000,
  "open_commitments": 1
}
```

## Retrieve a customer

`GET /v1/customers/{id}`

One customer.

cURL

```bash
curl -X GET https://api.trywarg.com/v1/customers/{id} \
  -H "Authorization: Bearer $WARG_API_KEY"
```

TypeScript

```ts
import { Warg } from "@trywarg/sdk";

const warg = new Warg({ apiKey: process.env.WARG_API_KEY });

const result = await warg.customers.retrieve("cus_7HX2Q");
```

Response

```json
{
  "id": "cus_7HX2Q",
  "object": "customer",
  "name": "Dana Whitfield",
  "email": "dana.whitfield@gmail.com",
  "since": "2020-05-14",
  "money_to_customer": 200000,
  "open_commitments": 1
}
```

## Export history

`POST /v1/customers/{id}/export`

Everything Warg recorded about the customer, for a privacy request.

cURL

```bash
curl -X POST https://api.trywarg.com/v1/customers/{id}/export \
  -H "Authorization: Bearer $WARG_API_KEY"
```

TypeScript

```ts
import { Warg } from "@trywarg/sdk";

const warg = new Warg({ apiKey: process.env.WARG_API_KEY });

const result = await warg.customers.export("id");
```

Response

```json
{
  "object": "export",
  "url": "https://files.trywarg.com/exports/cus_7HX2Q.json",
  "expires_at": "2026-10-25T13:00:00Z"
}
```
