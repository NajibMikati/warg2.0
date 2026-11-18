# Errors

Error codes and what to do about each.

Errors return a status code and a JSON body with a machine-readable `code`, and a sentence you can log. When a specific field is at fault, `param` names it.

Error body

```
{
  "error": {
    "code": "invalid_request",
    "message": "amount must be a positive integer, in cents.",
    "param": "amount"
  }
}
```

## Codes

| Status | Code | Meaning |
| --- | --- | --- |
| 400 | `invalid_request` | A parameter is missing or malformed. `param` names it. |
| 401 | `unauthorized` | The API key is missing, revoked or wrong. |
| 403 | `forbidden` | The key's scope does not allow this call. |
| 404 | `not_found` | No object with that id in this workspace. |
| 409 | `idempotency_conflict` | The same key was sent with a different body. |
| 409 | `already_decided` | Someone decided this first, or the question is already answered. |
| 409 | `undo_expired` | The seconds in which this decision could be undone have passed. |
| 409 | `key_ended` | This key was already revoked or replaced, so it cannot be rotated. |
| 409 | `agent_exists` | An agent with this id is already connected in this workspace. |
| 429 | `rate_limited` | Too many requests. Wait for `Retry-After` seconds. |
| 500 | `server_error` | Something failed on Warg's side, and nothing was saved. Safe to retry with the same idempotency key. |
| 503 | `service_unavailable` | The API is not available on this deployment. Hold the action and retry. |

## Request ids

Every response, success or failure, has a `Warg-Request-Id` header. Include it when you contact us.

## Unknown fields

A request with a field Warg does not recognize is refused with `invalid_request`, rather than ignored. A misspelled `ammount` must not look like an action with no amount.

## When Warg is unreachable

Your agent has to decide what an outage means. With the SDK, `onUnreachable: "hold"`, the default, throws `WargUnreachableError` after its retries, so the action does not happen. `"allow"` answers `approve` with `unrecorded: true` and calls your `onUnrecorded`. Nothing reaches the record in that case, so choose it only where a stopped agent costs more than an unchecked action.
