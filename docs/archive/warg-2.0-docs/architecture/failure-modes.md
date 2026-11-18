# Failure modes

What happens when the network, the database, the agent's process or Warg itself fails, and what your agent should do in each case.

Warg is in the path of actions, so its outage is your decision to make in advance. This page is the list of what can fail and what happens when it does.

## Warg is unreachable

The SDK makes three attempts by default, each with a 5-second timeout, using the same idempotency key. After that:

| `onUnreachable` | Behaviour | Choose it when |
| --- | --- | --- |
| `"hold"` (default) | Throws `WargUnreachableError`. The action does not happen. | An unchecked action costs more than a stalled agent. This is right for money. |
| `"allow"` | Answers `approve`, with `unrecorded: true`, `id: null` and `hash: null`. Calls `onUnrecorded` with the params. | A stopped agent costs more than an unchecked action, such as low-value replies. Nothing reaches the record, so log it yourself in `onUnrecorded`. |

### Retry timing

Between attempts

```
wait = random() * min(2000, 200 * 2^attempt)   // milliseconds, full jitter
```

Full jitter means many agents failing together do not all return at the same instant. A `Retry-After` header overrides this. `429`, `500`, `502`, `503`, `504` and network errors are retried. Every other status is thrown as a `WargError` immediately, because retrying a `400` cannot help.

> A `WargError` for a `400`, `401` or `403` is not an outage, and `onUnreachable: "allow"` does not swallow it. A revoked key must stop your agent, not wave it through.

## The table

| Failure | What happens | What you see |
| --- | --- | --- |
| Network drops the request | Nothing reached Warg. The retry is a first attempt. | A normal answer, a little late. |
| Network drops the response | The check committed. The retry replays it. | The same answer, and `Idempotent-Replayed: true` at the HTTP level. |
| Warg's process dies mid-request | Postgres rolls the transaction back. No action, no event, no key. | A retry starts clean. |
| The database is down | The request fails before anything is promised. | `500` or `503`, retried, then `onUnreachable`. |
| Warg's database is not configured | Every endpoint refuses. | `503 service_unavailable`. |
| An unexpected error in a handler | Logged with the request id. The caller learns nothing internal. | `500 server_error`, safe to retry with the same key. |
| Your process dies after an approval, before acting | Warg has `approved`, but nothing was carried out. | Use your own id as the key, so the restarted process gets the same answer. Compare against what really ran with [money checks](https://trywarg.com/docs/money-checks). |
| Your process dies while waiting for a person | The decision still happens. | Call `waitForDecision` again with the same action id. It holds no state. |
| Nobody decides | It escalates once, then rejects. | `rejected`, decided by `timeout`. Silence never approves. |
| The timeout sweep stops running | Waiting actions stay waiting past `timeout_at`. Nothing gets approved. | They settle when it resumes. A failure here delays a rejection and cannot cause an approval. |
| A rate limit is hit | `429`, and the request does no work. | The SDK waits for `Retry-After` and retries. |

## How to wrap an action

The check belongs right next to the side effect, in the tool the model calls, not in the prompt. A model can be argued out of an instruction. It cannot be argued out of a function that throws.

A tool, guarded

```
import { Warg, WargUnreachableError } from "@trywarg/sdk";

const warg = new Warg();

export async function refundTool(input: { orderId: string; cents: number; customer: string; reasoning: string }) {
  const check = await warg.check(
    { agent: "agt_support", action: "refund", amount: input.cents, customer: input.customer, metadata: { order: input.orderId, reasoning: input.reasoning } },
    { idempotencyKey: `refund:${input.orderId}` },
  );

  let cents = input.cents;
  if (check.outcome === "send_to_person") {
    const wait = await warg.waitForDecision(check.id!, { timeoutMs: 15 * 60_000 });
    if (wait.status === "waiting") return { done: false, tell: "This needs a person, and they have not decided yet." };
    if (wait.status !== "approved") return { done: false, tell: wait.decision.reason };
    if (wait.decision.instead?.amount) cents = wait.decision.instead.amount;
  } else if (check.outcome === "block") {
    return { done: false, tell: check.reason };
  } else if (check.outcome === "safer") {
    return { done: false, tell: check.instead!.description };
  }

  await payments.refund(input.orderId, cents, { idempotencyKey: check.id! });
  return { done: true, tell: "Refund sent." };
}
```

- **Pass Warg's action id to your payment system** as its idempotency key, so a retried tool cannot pay twice either.
- **Change the amount if a person did.** With a change, `decision.instead` is what was approved. The original request was not.
- **Let `WargUnreachableError` propagate,** so your framework reports a failed tool. The model should not decide what an outage means.
