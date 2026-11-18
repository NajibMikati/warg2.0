# The record

The record's format byte for byte, how it is written, how to verify it without trusting Warg, and exactly what it can and cannot prove.

The record is an append-only sequence of events, one chain per workspace and mode. Each event's hash covers its own content and the previous event's hash, so a change to any event breaks every hash after it. This page specifies the format completely enough to reimplement.

## An event

| Field | Type | Meaning |
| --- | --- | --- |
| `workspace_id` | string | The workspace. Part of the hash, so an event cannot be moved to another chain. |
| `mode` | `live` or `test` | Each mode has its own chain. |
| `seq` | integer | Position in the chain, from 1, with no gaps. |
| `id` | string | `evt_` and a time-sorted id. |
| `type` | string | What happened. See the catalogue below. |
| `subject` | string | The id of the thing it happened to. |
| `occurred_at` | string | ISO 8601 in UTC, milliseconds, stored as text so that it reads back byte for byte. |
| `payload` | object | Everything else, as JSON. |
| `prev_hash` | hex string | The previous event's `hash`. Not hashed as content: it is hashed as the prefix. |
| `hash` | hex string | This event's hash. |

## The hash

The whole rule

```
hash = hex(SHA-256(prev_hash + "\n" + canonical(content)))
```

`content` is the event without `prev_hash` and `hash`. The first event's `prev_hash` is 64 zeros.

### Canonical form

Postgres does not keep key order in `jsonb`, so a value read back may not be the bytes that were written. Canonical form makes the bytes a function of the content alone.

- Object keys are sorted at every level, by UTF-16 code unit, which is the order of JavaScript's default sort.
- No whitespace outside strings.
- Strings and finite numbers are encoded as `JSON.stringify` encodes them. A non-finite number is refused.
- A key whose value is `undefined` is dropped. An `undefined` in an array becomes `null`.
- Payloads go through a JSON round trip before hashing, so what is hashed is exactly what `jsonb` will hold and return.

### A worked example

Use this to check another implementation.

Content, with a prev_hash of 64 zeros

```
{
  "workspace_id": "wsp_fieldstone",
  "mode": "live",
  "seq": 1,
  "id": "evt_01k7xq4m9qa2h6pv4n8c3t",
  "type": "action.proposed",
  "subject": "act_01k7xq4m9pzt3h8wvn2c6r",
  "occurred_at": "2026-10-18T14:00:00.000Z",
  "payload": {
    "agent": "agt_support",
    "action": "refund",
    "amount": 86000
  }
}
```

Its canonical form

```
{"id":"evt_01k7xq4m9qa2h6pv4n8c3t","mode":"live","occurred_at":"2026-10-18T14:00:00.000Z","payload":{"action":"refund","agent":"agt_support","amount":86000},"seq":1,"subject":"act_01k7xq4m9pzt3h8wvn2c6r","type":"action.proposed","workspace_id":"wsp_fieldstone"}
```

Its hash

```
43ef6e0a85b41dc582f58b08df472257e89b3ebcf0a256018fc8479bb278871a
```

## Verify it without trusting Warg

`GET /v1/record/verify` recomputes the chain on Warg's side, which is convenient and proves little, because you are trusting the thing being checked. To check it properly, read the events and compute it yourself. A test runs this exact code against a real chain, and against tampered ones.

verify.mjs

```
import { createHash } from "node:crypto";

const canonical = (v) => {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map((x) => canonical(x ?? null)).join(",")}]`;
  const keys = Object.keys(v).filter((k) => v[k] !== undefined).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(",")}}`;
};
const sha256 = (s) => createHash("sha256").update(s).digest("hex");

/** Feed it every event from the first. Returns the head hash to keep, or where the chain broke. */
function verifyChain(events) {
  let prev = "0".repeat(64);
  let expected = 1;
  for (const { object, prev_hash, hash, ...content } of events) {
    if (content.seq !== expected) return { valid: false, seq: expected, problem: "missing event" };
    if (prev_hash !== prev) return { valid: false, seq: content.seq, problem: "broken link" };
    if (sha256(`${prev_hash}\n${canonical(content)}`) !== hash) return { valid: false, seq: content.seq, problem: "content changed" };
    prev = hash;
    expected++;
  }
  return { valid: true, events: expected - 1, head_hash: prev };
}
```

Run it over your whole record

```
import { Warg } from "@trywarg/sdk";

const warg = new Warg();
const events = [];
let cursor;
do {
  const page = await warg.record.events({ limit: 100, cursor });
  events.push(...page.data);
  cursor = page.next_cursor ?? undefined;
} while (cursor);

console.log(verifyChain(events));
```

## What it proves, and what it does not

| If someone | Is it detected? | How |
| --- | --- | --- |
| Edits an event's content | Yes | Its hash no longer matches. |
| Edits an event and recomputes its hash | Yes | The next event's `prev_hash` no longer matches. |
| Removes an event from the middle | Yes | `seq` has a gap, and the link breaks. |
| Swaps two events | Yes | `seq` and the links both break. |
| Moves an event to another workspace | Yes | `workspace_id` is part of the hash. |
| Cuts the newest events off the end | Only with a head hash kept elsewhere | What remains is still a valid chain. |
| Rewrites the whole chain from some point, with owner access | Only with a head hash kept elsewhere | SHA-256 has no secret, so anyone can recompute it. |
| Had an agent lie in `metadata` | No | The record shows what was said, not that it was true. |

The last three matter. The first two of them have the same remedy: **keep the head hash somewhere Warg cannot write**. `verifyChain` returns it. Store it on a schedule, in your own system, and any later rewrite must either disagree with it or fail to contain it. Warg does not yet publish its head hashes anywhere outside itself, so today this step is yours.

The third is outside what any log can do. Comparing what was approved with what the payment system really did is a separate check against a separate source: [money checks](https://trywarg.com/docs/money-checks).

## What guards it inside the database

- **Append only.** Triggers refuse `UPDATE`, `DELETE` and `TRUNCATE` on `record_events`, `decisions` and `policy_versions`, and refuse `UPDATE` and `DELETE` on `decision_undos`. Triggers fire for the table's owner too.
- **Least privilege.** The request role has only `SELECT` and `INSERT` on the record.
- **One transaction.** An event commits with the change it describes, or neither does.

These stop mistakes and application-level attackers. An owner of the database can disable a trigger. That is why the chain exists as well, and why the head hash should leave the building.

## One writer at a time

server/api/ledger.ts

```
SELECT pg_advisory_xact_lock(hashtextextended('record:' || workspace || ':' || mode, 0));
SELECT seq, hash FROM record_events WHERE ... ORDER BY seq DESC LIMIT 1;
-- compute seq + 1 and the hash, then insert
```

Two transactions must not claim the same `seq`, and each hash depends on the one before it, so writes to one chain are serial by nature. The lock is held until commit, because releasing it earlier would let another writer build on an event that might still roll back.

The cost is that throughput per chain is bounded by how fast one transaction commits. Writers in other workspaces never wait, because each chain has its own lock, and the test and live chains are separate. The primary key on `(workspace_id, mode, seq)` backs this up: if the lock were ever bypassed, the second insert would fail rather than fork the chain.

## Event catalogue

| Type | `subject` | Meaning |
| --- | --- | --- |
| `action.proposed` | The action's id | An agent asked. Holds the agent, action type, amount, customer and metadata exactly as sent. |
| `action.waiting` | The action's id | It needs a person. Holds who, why, and the policy version that sent it there. |
| `action.escalated` | The action's id | Its person did not decide in time, so it moved to the next one. |
| `decision.made` | The decision's id | A policy, a person or a timeout answered it. |
| `decision.undone` | The decision's id | The person who decided took it back within the undo window. |
| `question.asked` | The question's id | A person asked the agent something from the case. |
| `question.answered` | The question's id | The agent answered, once. The answer joins the case. |
| `delegation.set` | The person's id | Someone handed their approvals to someone else, until a date. |
| `delegation.ended` | The person's id | The delegation was ended early. |
| `key.rotated` | The old key's id | A key was replaced. Holds which key did it, and both hints. Never a key or a hash. |
| `key.revoked` | The key's id | A key was stopped. Holds which key did it, and the hint. |
| `agent.connected` | The agent's id | An agent was connected. Holds who connected it, where it runs, its limits and whether it started in Watch only. |
| `agent.updated` | The agent's id | A limit, Watch only or the agent's status changed. Holds what changed. |
| `policy.published` | The policy's id | A new policy version went live. |
| `replay.run` | The replay's id | Someone asked what today's rules would have done. Holds who, how many actions and which policy versions. Nothing else changed. |
| `connection.created` | The connection's id | A payment system was connected. Holds which, who connected it, and the secret's hint. Never the secret. |
| `connection.revoked` | The connection's id | A payment system was disconnected. Deliveries to its address stop at once. |
| `payment.reported` | The payment system's refund id | The payment system said what it paid. Holds the amount, currency, status, and the action and customer it named. |
| `money.explained` | The money check's id | A person said why an exception is all right. Holds the check, the note and who. |
| `authority.changed` | The person's id | What someone may approve changed. Holds who changed it, before and after. |
| `workspace.updated` | The workspace's id | The approval timeout changed. Holds who changed it, before and after. |
| `workspace.set_up` | The workspace's id | Its owner finished onboarding. Holds who, the workspace's name and how many people they added. |
