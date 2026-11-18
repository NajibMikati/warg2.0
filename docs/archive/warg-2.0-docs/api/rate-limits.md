# Rate limits

Limits per key and what happens above them.

| Endpoint | Limit |
| --- | --- |
| `POST /v1/checks` | 100 requests per second per key |
| Everything else | 25 requests per second per key |

Each key is counted separately, in one-second windows. Requests refused for a bad key do not count.

## Retry-After

Above the limit, Warg returns `429 rate_limited` with a `Retry-After` header in seconds. The TypeScript SDK waits that long and retries.

## How to stay under them

- **Keep one key per agent.** Each key is counted on its own, so one busy agent cannot use up another's allowance.
- **Page instead of polling lists.** Reading a long list once with [cursors](https://trywarg.com/docs/api/pagination) costs far less than asking again and again.
- **Spread retries out.** If many agents retry at the same moment, they hit the limit together again. The TypeScript SDK waits a random time up to a growing maximum, and honors `Retry-After` when it is sent.

## What a limited check means

A `429` on `POST /v1/checks` means Warg did not answer, so your agent has no permission to act. Retrying with the same `Idempotency-Key` is safe.

> With `onUnreachable: "allow"`, the SDK treats a `429` it could not get past like an outage, and answers `approve` with `unrecorded: true`. An agent over its rate limit would then act unchecked. Use `hold`, the default, unless you have decided otherwise.
