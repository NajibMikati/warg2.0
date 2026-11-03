# DRAFT: what happens when Warg is unreachable

**Draft for your approval. Needs legal review. Not decided, and not published.**

## What the code and docs say today

The TypeScript SDK defaults to `onUnreachable: "hold"` (`packages/sdk/src/index.ts`). After three attempts, it throws
`WargUnreachableError` and returns no approval. The docs state this plainly in four places: the SDK guide ("The default: no
answer means no action"), its options table, the API reference's "When Warg is unreachable", and the Failure modes page,
which marks `"hold"` as the default and says "The action does not happen."

So the docs do not need changing for this. Three limits should shape what you promise:

1. **The SDK runs in the customer's process.** It raises an error. Warg cannot stop a customer's code that catches the
   error and goes ahead, or that never asks.
2. **Calling the HTTP API directly has no default.** The reference only advises "Hold the action and retry" for a `503`.
3. **`"allow"` also applies to a rate limit, and not only to an outage.** `429` is in the SDK's retry list, so a key that
   stays over its limit with `onUnreachable: "allow"` gets `approve` with `unrecorded: true`. The docs say `allow` "applies
   only to outages", so either the code or the sentence is wrong. An agent that can flood its own key could get past its
   policies this way. I recommend `429` always throwing, and I left it for you because it changes behaviour. The default
   `"hold"` is not affected.

The MCP proxy is not built, so nothing here covers it.

## Proposed sentence

> If the Warg service cannot be reached, or answers with a server error, after the SDK's retries, the Warg SDK in its default configuration does not return an approval and raises an error, so that the action is not approved by Warg ("fail closed"). Customer may configure an agent to proceed in that event (`onUnreachable: "allow"`); actions so taken are not checked against Customer's policies and are not entered in the record, and Customer is responsible for them. Warg's obligations in this paragraph apply only to use through the Warg SDK.

## Questions for you and your lawyer

- Is it acceptable to name a configuration option in a contract, or should it live in the documentation the contract refers to?
- Should an outage count against an uptime commitment, given that holding may stall the customer's agents? There is no uptime commitment in the code or docs today.
- Does `allow` stay available on every plan, or does it need sign-off from the customer?
