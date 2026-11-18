# The life of a check

Every step of POST /v1/checks in order: what each one does, what it can refuse, and where the transaction starts and ends.

`POST /v1/checks` is the only call an agent must make. This is what happens inside it, in the order it happens.

A check that needs a person. Nothing is visible to any other transaction until the commit.

1. Agent to API: POST /v1/checks, Idempotency-Key
2. API to Postgres: warg_authenticate(sha256(key))
3. API to Postgres: warg_rate_hit(key, bucket)
4. API to Postgres: BEGIN; SET LOCAL ROLE warg_app
5. API to Postgres: claim idempotency key
6. API to Postgres: load agent, policies, chain
7. API: decide(): pure
8. API to Postgres: insert action; append events
9. API to Postgres: store response; COMMIT
10. API to Agent: send_to_person, timeout_at, hash
11. API to Person: appears in the queue on next read

## Before the transaction

These steps touch no tenant data. Anything refused here costs almost nothing and reveals nothing.

| Step | Checks | Refuses with |
| --- | --- | --- |
| Key shape | `wk_live_` or `wk_test_`, then exactly 32 alphanumerics, before the database is touched. | `401 unauthorized` |
| Key lookup | `warg_authenticate` finds the SHA-256 of the key among keys not revoked. It is `SECURITY DEFINER`, because the request role cannot read `api_keys`. | `401 unauthorized` |
| Scope | The key must hold `checks:write`. | `403 forbidden` |
| Rate limit | One counter per key, bucket and second, incremented atomically. A hundred per second for checks. | `429 rate_limited`, `Retry-After` |
| Body | At most 64 KB of valid JSON, with no NUL and no lone surrogate, since `jsonb` cannot store those and a later failure would be worse. | `400 invalid_request` |
| Schema | A strict object: an unknown field is refused, not ignored, so a misspelled `ammount` can never look like an action with no amount. `amount` is a positive integer of cents, and is required for money actions. `metadata` is at most 20 keys and 8 KB. | `400 invalid_request`, with `param` |

## Inside the transaction

### 1. Become the caller

server/api/auth.ts

```
SET LOCAL ROLE warg_app;
SELECT set_config('warg.workspace_id', $1, true),
       set_config('warg.mode', $2, true);
```

Both are local to the transaction, so a pooled connection carries nothing to the next request. From here on, row level security decides what exists. If either setting were somehow missing, the policies compare against null and every table is empty: it fails closed.

### 2. Claim the idempotency key

If the request has an `Idempotency-Key`, Warg clears any expired row for it, then inserts. `INSERT ... ON CONFLICT DO NOTHING` is what makes this correct under a race: if another transaction holds the same key uncommitted, Postgres blocks this insert until that transaction ends. [Idempotency and races](https://trywarg.com/docs/architecture/concurrency) walks through each outcome.

### 3. Load what the decision needs

The agent, by id. Then the action policies that apply: type `action`, this action type in `action_types`, and `agent_ids` either empty or containing this agent, each at its highest published version. Then the approval chain, with each person's authority and any delegation currently running.

### 4. Decide

`decide()` takes those as plain values and returns the answer. It does no I/O and reads no clock, which is why [its behaviour can be stated as a table](https://trywarg.com/docs/architecture/decision-engine).

### 5. Write

- **Always:** a row in `actions`, and an `action.proposed` event holding the request as sent.
- **If a person must decide:** an `action.waiting` event, and `timeout_at` on the action, from the workspace's setting.
- **Otherwise:** a `decision.made` event, a row in `decisions` carrying that event's hash, and the action pointed at its decision.
- **If there was a key:** the exact response body, stored against it for replay.

Each event takes the chain's advisory lock, so a check holds its workspace's chain from its first event to its commit. [The record](https://trywarg.com/docs/architecture/record#one-writer-at-a-time) explains why that is the right trade.

### 6. Commit, then answer

The response is sent only after the commit returns. So a response in an agent's hands means the record has it. The reverse can happen: a commit succeeds and the response is lost on the way back. That is what the idempotency key is for, and it is why the SDK always sends one.

## The response

Response

```
{
  "id": "act_01k7xq4m9pzt3h8wvn2c6r",
  "object": "check",
  "outcome": "send_to_person",
  "reason": "A person needs to review this.",
  "to": "Daniel Okafor",
  "to_id": "usr_daniel",
  "decision": null,
  "timeout_at": "2026-10-18T18:00:00.000Z",
  "hash": "9f2c1e04b7a35d68...",
  "livemode": true
}
```

| Field | What to do with it |
| --- | --- |
| `outcome` | Act only on this. `approve`: go ahead. `safer`: carry out `instead`. `block`: do not. `send_to_person`: wait. |
| `reason` | Written to be shown to a customer. Never contains anything from `metadata`. |
| `hash` | The hash of the last event this check wrote. Log it next to your own record of the action to tie the two together. |
| `would_have` | Only in Watch only: what Warg would have said if it were on. |
