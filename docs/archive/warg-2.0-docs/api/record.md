# The record

How Warg's record shows a change, and how to check it without trusting Warg.

Every action, answer, limit change and policy version is an event on the record. Each event's hash covers its content and the hash of the event before it, so changing one event breaks every hash after it. Each workspace has one chain for live and one for test.

## What protects it

- **Append only.** The database refuses to update or delete events, decisions and policy versions, for every role including the owner.
- **One transaction.** An event and the change it describes are saved together or not at all.
- **The chain.** Someone with enough access to switch off that protection and edit a row still leaves a broken chain.
- **Your own copy.** The events are yours to export and verify yourself.

## Verify the record

`GET /v1/record/verify`

Recomputes every hash from the first event on. When a chain is broken, `valid` is false, with `first_invalid_seq` and `problem`. Needs the `records:read` scope.

cURL

```bash
curl -X GET https://api.trywarg.com/v1/record/verify \
  -H "Authorization: Bearer $WARG_API_KEY"
```

TypeScript

```ts
import { Warg } from "@trywarg/sdk";

const warg = new Warg({ apiKey: process.env.WARG_API_KEY });

const result = await warg.record.verify();
```

Response

```json
{
  "object": "record_verification",
  "valid": true,
  "events": 1284,
  "head_hash": "9f2c1e04b7a35d68c1e0f4a27b96d3058ea14c7f20d6b38e91a5c07f3d2e4b16",
  "checked_at": "2026-10-18T14:00:00.000Z",
  "livemode": true
}
```

## List events

`GET /v1/record/events`

The events themselves, oldest first. Needs the `records:read` scope.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `limit` | integer | No | How many to return, 1 to 100. Default 20. |
| `cursor` | string | No | The `next_cursor` from the previous page. |

cURL

```bash
curl -X GET https://api.trywarg.com/v1/record/events \
  -H "Authorization: Bearer $WARG_API_KEY"
```

TypeScript

```ts
import { Warg } from "@trywarg/sdk";

const warg = new Warg({ apiKey: process.env.WARG_API_KEY });

const page = await warg.record.events({ limit: 100 });
```

Response

```json
{
  "object": "list",
  "data": [
    {
      "object": "record_event",
      "workspace_id": "wsp_fieldstone",
      "mode": "live",
      "seq": 1,
      "id": "evt_01k7xq4m9qa2h6pv4n8c3t",
      "type": "action.proposed",
      "subject": "act_01k7xq4m9pzt3h8wvn2c6r",
      "occurred_at": "2026-10-18T13:02:11.204Z",
      "payload": {
        "agent": "agt_support",
        "action": "refund",
        "amount": 86000
      },
      "prev_hash": "0000000000000000000000000000000000000000000000000000000000000000",
      "hash": "9f2c1e04b7a35d68c1e0f4a27b96d3058ea14c7f20d6b38e91a5c07f3d2e4b16"
    }
  ],
  "has_more": true,
  "next_cursor": "cur_MQ"
}
```

## Verify it yourself

You do not have to take Warg's word for it. To check a chain:

1. **Read events from the first** Page through `GET /v1/record/events`. `seq` must count up from 1 with no gap.
2. **Check the link** Each `prev_hash` must equal the `hash` before it. The first event's `prev_hash` is 64 zeros.
3. **Recompute the hash** Remove `object`, `hash` and `prev_hash` from the event, and write what is left as JSON with keys sorted at every level and no added space. The hash is the SHA-256, in hex, of `prev_hash`, a newline, and that text.

verify.js

```
import { createHash } from "node:crypto";

const canon = (v) =>
  Array.isArray(v) ? `[${v.map(canon).join(",")}]`
  : v && typeof v === "object" ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(",")}}`
  : JSON.stringify(v);

let prev = "0".repeat(64);
let seq = 1;
for await (const e of events) {
  const { object, hash, prev_hash, ...content } = e;
  if (e.seq !== seq++ || prev_hash !== prev) throw new Error(`Broken at ${e.seq}`);
  const digest = createHash("sha256").update(`${prev}\n${canon(content)}`).digest("hex");
  if (digest !== hash) throw new Error(`Altered at ${e.seq}`);
  prev = hash;
}
```

## What the chain does not prove

A chain shows that what exists has not been altered. On its own it cannot show that the newest events were not cut off the end, because a shorter chain is still valid. To close that gap, keep `head_hash` and `events` from `GET /v1/record/verify` somewhere outside Warg, on a schedule. If a later chain does not contain the hash you kept at that position, it was rewritten.

The record also shows what your agents told Warg, not that it was true. Comparing what was approved to what the payment system really did is the job of money checks, which are planned.
