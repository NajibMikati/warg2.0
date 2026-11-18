# Idempotency

Retry safely with an idempotency key.

A timeout does not tell you whether the server finished. Send an `Idempotency-Key` header with `POST /v1/checks`, and retrying with the same key returns the first answer instead of creating a second action. The TypeScript SDK sends one for every check and keeps it the same across its retries.

Header

```
Idempotency-Key: 6f1c2e4a-9b07-4d1e-8a35-2f7c1b9e0d44
```

## How it behaves

| Situation | Result |
| --- | --- |
| Same key, same body | The first answer, with the header `Idempotent-Replayed: true`. |
| Same key, same body in a different key order | Treated as the same request. |
| Same key, different body | `409 idempotency_conflict`. |
| Same key, while the first is still running | Waits for the first, then returns its answer. |
| The first attempt failed | Nothing was saved, so the retry runs as new. |
| More than 24 hours later | The key is free again, and the request runs as new. |

The key and the action are saved in one transaction, so there is no moment when one exists without the other. Keys are 1 to 255 characters, and belong to one workspace and mode.

## Choosing a key

A random key per attempt protects you from nothing: the retry looks new. Make one per intent, and keep it for every retry of that intent.

| Your process | Use |
| --- | --- |
| Retries in memory, and cannot restart mid-action | A random id made once before the first attempt. The SDK does this. |
| Can restart between checking and acting | An id from something durable, such as `refund-order-1042`, so the restart gets the same answer. |
| Runs the same action again on purpose | A new key. Otherwise it gets the first answer back. |

A key that survives a restart

```
await warg.check(params, { idempotencyKey: `refund-${order.id}` });
```

## After 24 hours

The key is free again, so the same key runs as a new request. If a job can resume more than a day later, check the action's status before you ask again.
