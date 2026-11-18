# TypeScript SDK

Ask Warg before your own agent acts, and act on its answer.

Agents you build call Warg before each action. The answer tells the agent whether to go ahead, wait for a person or stop. The SDK has no dependencies, and runs anywhere with `fetch` and Web Crypto: Node 20 and later, Bun, Deno and edge runtimes.

> The SDK is built and tested, and is not on npm yet. Until it is, the Warg team will share it with you directly.

Install

```
npm install @trywarg/sdk
```

Check before acting

```
import { Warg } from "@trywarg/sdk";

// Reads WARG_API_KEY from the environment. Give an agent a key with only the checks:write scope.
const warg = new Warg();

const result = await warg.check({
  agent: "agt_support",
  action: "refund",
  amount: 86000, // in cents
  customer: "cus_7HX2Q",
  metadata: { order: "1042" },
});

switch (result.outcome) {
  case "approve":
    await issueRefund();
    break;
  case "safer":
    await offer(result.instead.description);
    break;
  case "send_to_person":
    await tellCustomer(`${result.to} is reviewing this.`);
    break;
  case "block":
    await tellCustomer(result.reason);
    break;
}
```

## Outcomes

| outcome | What to do |
| --- | --- |
| `approve` | Go ahead. |
| `send_to_person` | Do not act yet. `to` is the person deciding. Wait for the answer. |
| `safer` | Go ahead only with the version in `instead`. |
| `block` | Do not act. `reason` says why, in a sentence you can show the customer. |

Treat anything else as `block`, so a future outcome cannot make your agent act by accident. [How Warg decides](https://trywarg.com/docs/api/checks) explains each step, and what happens when Warg cannot be sure.

## When a person decides

After `send_to_person`, wait for the answer. See [Approvals](https://trywarg.com/docs/api/approvals).

Needs a key with records:read

```
const answer = await warg.waitForDecision(result.id, { timeoutMs: 5 * 60_000 });

if (answer.status === "approved") await carryOut(answer.decision.instead ?? params);
else if (answer.status !== "waiting") await tellCustomer(answer.decision.reason);
```

It returns only once the decision can no longer be undone. If your own time runs out first, `status` is `waiting`: the action is undecided, so do not carry it out.

## Options

| Option | Default | Meaning |
| --- | --- | --- |
| `apiKey` | `WARG_API_KEY` | The key. The constructor throws if neither is set. |
| `baseUrl` | `https://api.trywarg.com` | Where to send requests. |
| `timeoutMs` | `5000` | How long one attempt may take. |
| `maxRetries` | `2` | Retries after the first attempt. |
| `onUnreachable` | `"hold"` | `"hold"` throws, so the action does not happen. `"allow"` answers `approve`, with `unrecorded: true`. |
| `onUnrecorded` | None | Called with the params when `"allow"` lets an action through unchecked. Write it down: it is not on the record. |
| `fetch` | Global `fetch` | Your own, for tests or a proxy. |

## Methods

| Method | Scope | Returns |
| --- | --- | --- |
| `check(params, { idempotencyKey? })` | `checks:write` | `CheckResult` |
| `waitForDecision(actionId, { timeoutMs?, intervalMs? })` | `records:read` | `WaitResult` |
| `questions.open({ agent?, action? })` | `checks:write` | A page of open `Question`s |
| `questions.answer(id, answer)` | `checks:write` | `Question` |
| `actions.list(params)`, `.retrieve(id)`, `.iterate(params)` | `records:read` | `Action`s |
| `decisions.list(params)`, `.retrieve(id)`, `.iterate(params)` | `records:read` | `Decision`s |
| `agents.list(params)` | `records:read` | `Agent`s |
| `agents.create(agent)` | `agents:write` | `Agent` |
| `agents.retrieve(id)` | `records:read` | `AgentDetail` |
| `agents.update(id, changes)` | `agents:write` | `Agent` |
| `record.verify()` | `records:read` | `RecordVerification` |
| `record.events(params)` | `records:read` | A page of events, oldest first |

## Retries

Every call retries on a network error, a timeout, and `429`, `500`, `502`, `503` and `504`. Between attempts it waits a random time up to `min(2000, 200 * 2^attempt)` milliseconds, or the server's `Retry-After` if it sent one. Anything else is thrown at once.

`check` sends one idempotency key across all its attempts, so a lost response cannot create a second action. It makes a new key per call, so pass your own if your process can restart between the check and the action:

A key that survives a restart

```
await warg.check(params, { idempotencyKey: `refund:${order.id}` });
```

## Errors

| Class | When | Has |
| --- | --- | --- |
| `WargError` | The API answered with an error, and retrying could not help, or retries ran out on a call other than `check`. | `status`, `code`, `param`, `requestId` |
| `WargUnreachableError` | `check` ran out of retries with `onUnreachable: "hold"`. Do not take the action. | `cause` |

Telling them apart

```
try {
  const check = await warg.check(params);
} catch (e) {
  if (e instanceof WargUnreachableError) return holdAndAlert(e.cause);
  if (e instanceof WargError) return logAndStop(e.code, e.requestId); // a bug, or a revoked key
  throw e;
}
```

## Waiting for a person

`waitForDecision` polls, every 2 seconds by default, holds no state, and survives a restart: call it again with the same action id. It returns only once a decision can no longer be undone.

| `status` | Meaning | What to do |
| --- | --- | --- |
| `approved` | A person approved or changed it. | Go ahead. If `decision.instead` is set, carry out that and not the original. |
| `rejected` | A person rejected it, or nobody decided in time. | Do not act. `decision.reason` says why. |
| `blocked` | Blocked. | Do not act. |
| `waiting` | Your own `timeoutMs` ran out first. The action is still undecided. | Do not act. Come back to it later. |

## Reading everything

Pages are fetched as you go

```
for await (const action of warg.actions.iterate({ status: "waiting", agent: "agt_support" })) {
  console.log(action.id, action.summary);
}
```

## Testing your integration

Use a `wk_test_` key to run against your real configuration without touching the live record. To test how your code handles an outage, pass a `fetch` that fails:

An outage in a unit test

```
const warg = new Warg({ apiKey: "wk_test_...", maxRetries: 0, fetch: () => Promise.reject(new Error("down")) });

await expect(myTool(input)).rejects.toThrow(WargUnreachableError);
```

## Runtime

No dependencies. It needs `fetch`, `AbortSignal.timeout` and Web Crypto, so it runs on Node 20 and later, Bun, Deno and edge runtimes.

For how to place the check in an agent's tools, see [how to wrap an action](https://trywarg.com/docs/architecture/failure-modes#how-to-wrap-an-action).
