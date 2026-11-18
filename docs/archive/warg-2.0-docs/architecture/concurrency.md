# Idempotency and races

What each retry and race does, walked through step by step: duplicate requests, lost responses, concurrent deciders and concurrent writers.

Agents retry. Networks lose responses. Two people look at one queue. Every transaction here runs at Postgres's default isolation level, read committed, and correctness comes from explicit locks at the specific places below, not from a stronger isolation level that would retry whole transactions.

## The locks

| Lock | Held on | Taken for | Until |
| --- | --- | --- | --- |
| Unique index wait | `idempotency_keys` | A retry racing its original | The other transaction ends |
| `pg_advisory_xact_lock` | One chain | Assigning `seq` and hashing | Commit |
| `SELECT ... FOR UPDATE` | One action or question | Deciding, undoing, asking, answering | Commit |
| `FOR UPDATE SKIP LOCKED` | One action | The timeout sweep | Commit |

Locks are always taken in the same order within a request: the action row first, then the chain. A transaction waiting on the chain never holds what another chain-holder needs next, because none of them take a row lock after it.

## Idempotency

claimKey, in the same transaction as the work

```
DELETE FROM idempotency_keys WHERE ... AND created_at < now() - interval '24 hours';
INSERT INTO idempotency_keys (workspace_id, mode, key, request_hash)
VALUES (...) ON CONFLICT DO NOTHING RETURNING key;
-- no row returned: someone holds it. Read theirs, and compare request_hash.
```

The key and the work share a transaction, so neither can exist without the other. The cases:

| Situation | What happens | Result |
| --- | --- | --- |
| First time | The insert succeeds. The work runs. The response is stored. Commit. | `200` |
| Retry after the first committed | The insert conflicts. The stored response is read and returned. | `200`, `Idempotent-Replayed: true` |
| Retry while the first is still running | The insert **blocks**, until the first ends. If it committed, as above. | `200`, replayed, never a second action |
| Retry after the first rolled back | The blocked insert proceeds, since the row is gone. The work runs fresh. | `200` |
| First crashed before commit | Nothing it did exists, so the retry is a first time. | `200` |
| Same key, different body | `request_hash` differs. Hashing the canonical body means reordered keys still count as the same body. | `409 idempotency_conflict` |
| Same key after 24 hours | The old row is cleared, so it is a new request. | `200`, a new action |

### Surviving your own crash

`warg.check()` makes one key per call and keeps it across that call's retries. That covers a lost response. It cannot cover your process dying between the check and the action, because the next process makes a new key. If your agent can restart mid-action, derive the key from your own durable id:

A key that survives a restart

```
const result = await warg.check(params, { idempotencyKey: `refund:${order.id}` });
```

## A worked race

An agent times out and retries while its first attempt is still running. One action, two identical answers.

1. Agent to Attempt 1: check, key K
2. Attempt 1 to Postgres: INSERT key K
3. Agent to Attempt 2: timeout; retry, key K
4. Attempt 2 to Postgres: INSERT key K: blocks
5. Attempt 1 to Postgres: action, events, response; COMMIT
6. Postgres to Attempt 2: conflict; read stored response
7. Attempt 2 to Agent: same answer, Idempotent-Replayed

## Pagination under writes

A cursor is the id of the last row returned, not an offset. Ids sort by creation time, so new rows arriving cannot shift the page and make you read one twice. Since ids carry only millisecond precision followed by random characters, rows created in the same millisecond have an arbitrary but stable order.
