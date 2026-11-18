# Approvals

How people decide what agents cannot, and how an agent hears the answer.

A check that returns `send_to_person` creates a waiting action. From there a person decides it, it times out, or the agent is asked a question first. The agent must not act until it has an answer.

## How an agent hears the answer

Waiting for a person

```
const result = await warg.check(params);

if (result.outcome === "send_to_person") {
  const answer = await warg.waitForDecision(result.id, { timeoutMs: 5 * 60_000 });

  if (answer.status === "approved") {
    await carryOut(answer.decision.instead ?? params); // A change says what to do instead.
  } else if (answer.status === "waiting") {
    await tellCustomer("We are still reviewing this.");
  } else {
    await tellCustomer(answer.decision.reason);
  }
}
```

`waitForDecision` needs a key with `records:read`, and it returns only once a decision can no longer be undone. If you read the API yourself, do not act on a person's decision before its `final_at`. Webhooks, so you need not poll, are planned.

## Signing in

Everything below needs a person. It takes a session, from the dashboard's cookie or an `Authorization: Bearer ws_...` header, and an API key is refused whatever its scopes. A cookie is accepted only from Warg's own pages. Sign-in through WorkOS is not connected yet.

## What the agent can put on the case

A person decides from what your agent sends in `metadata`. A string in `reasoning` shows as the agent's reasoning. An `evidence` array of `{ label, system, ref, kind }`, with `kind` as `order`, `photo`, `conversation`, `account`, `document` or `record`, shows as the evidence. Other strings and numbers show as details.

A check with a full case

```
{
  "agent": "agt_support",
  "action": "refund",
  "amount": 86000,
  "customer": "cus_7HX2Q",
  "metadata": {
    "order": "1042",
    "reasoning": "The order arrived damaged, and the customer sent photos.",
    "evidence": [
      { "label": "Order 1042", "system": "Shopify", "ref": "1042", "kind": "order" }
    ]
  }
}
```

## Who may decide

- Anyone whose approval authority covers the kind of action at this size. It does not have to be the person it was assigned to.
- For a change, the check applies to the new amount, so no one can approve a version beyond their authority.
- Rejecting needs authority for the kind of action, at any size.
- Two people deciding at once get one decision. The second gets `409 already_decided`.
- Every decision needs a reason.

## Decide an action

`POST /v1/actions/{id}/decide`

Approve, reject or change. Warg checks that your authority covers the action at this size, the changed size for a change. If someone decided first, you get `409 already_decided`.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `outcome` | enum | Yes | `approve`, `reject` or `change`. |
| `reason` | string | Yes | Why, up to 500 characters. It stays on the record. |
| `amount` | integer | No | With `change`: the new amount, in cents. |
| `description` | string | No | With `change`: the new version, in words. |

cURL

```bash
curl -X POST https://api.trywarg.com/v1/actions/{id}/decide \
  -H "Authorization: Bearer $WARG_SESSION" \
  -H "Content-Type: application/json" \
  -d '{"outcome":"change","reason":"A smaller credit covers the damage.","amount":60000}'
```

Response

```json
{
  "id": "dec_01k7xq7b3yfh2m6tq9d4s8",
  "object": "decision",
  "action": "act_01k7xq7b2kd8w5n3rc7g1j",
  "outcome": "change",
  "decided_by": {
    "kind": "user",
    "id": "usr_maya"
  },
  "final_at": "2026-10-18T13:44:02.118Z",
  "reason": "A smaller credit covers the damage.",
  "why": [],
  "policy": null,
  "policy_version": null,
  "policy_step": null,
  "watch_only": false,
  "decided_at": "2026-10-18T13:44:02.118Z",
  "hash": "9f2c1e04b7a35d68c1e0f4a27b96d3058ea14c7f20d6b38e91a5c07f3d2e4b16",
  "livemode": true,
  "instead": {
    "amount": 60000
  }
}
```

## Undo a decision

`POST /v1/decisions/{id}/undo`

Within 10 seconds, by the person who made it. The action waits again with a fresh timeout, and both the decision and the undo stay on the record.

cURL

```bash
curl -X POST https://api.trywarg.com/v1/decisions/{id}/undo \
  -H "Authorization: Bearer $WARG_SESSION"
```

Response

```json
{
  "id": "act_01k7xq4m9pzt3h8wvn2c6r",
  "object": "action",
  "type": "refund",
  "agent": "agt_support",
  "amount": 86000,
  "currency": "usd",
  "customer": "cus_7HX2Q",
  "summary": "Refund $860.00 for cus_7HX2Q",
  "status": "waiting",
  "reason": "A person needs to review this.",
  "assigned_to": "usr_maya",
  "assigned_for": null,
  "decision": null,
  "timeout_at": "2026-10-18T17:02:11.204Z",
  "metadata": {
    "order": "1042"
  },
  "created_at": "2026-10-18T13:02:11.204Z",
  "livemode": true
}
```

## Ask the agent

`POST /v1/actions/{id}/questions`

Adds a question to the case. It does not stop the clock, so you can still decide without an answer.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `question` | string | Yes | Up to 1,000 characters. |

cURL

```bash
curl -X POST https://api.trywarg.com/v1/actions/{id}/questions \
  -H "Authorization: Bearer $WARG_SESSION" \
  -H "Content-Type: application/json" \
  -d '{"question":"Can the supplier split this into two orders?"}'
```

Response

```json
{
  "id": "qst_01k7xs2a8mvq4h7tn3b6p9",
  "object": "question",
  "action": "act_01k7xq4m9pzt3h8wvn2c6r",
  "agent": "agt_procurement",
  "question": "Can the supplier split this into two orders?",
  "asked_by": "usr_priya",
  "asked_at": "2026-10-18T13:10:00.000Z",
  "answer": null,
  "answered_at": null,
  "livemode": true
}
```

## Read the queue

`GET /v1/queue`

What the Approvals screen reads: you, the people and agents in your workspace, and every waiting action with its case, in one consistent read. Each action also has `why`, `policy`, `policy_version`, `questions`, and `next`: who it goes to if nobody decides, or null if it is then rejected.

cURL

```bash
curl -X GET https://api.trywarg.com/v1/queue \
  -H "Authorization: Bearer $WARG_SESSION"
```

Response

```json
{
  "object": "queue",
  "workspace": {
    "name": "Fieldstone"
  },
  "me": {
    "id": "usr_maya",
    "name": "Maya Chen",
    "email": "maya@fieldstone.com",
    "title": "Support lead",
    "team": "Support",
    "authority": {
      "refund": 200000
    },
    "delegation": null
  },
  "people": [],
  "agents": [],
  "policies": [],
  "actions": [],
  "track": {},
  "truncated": false,
  "livemode": true
}
```

## Read the history

`GET /v1/history`

What the Decisions screen reads: the newest 1,000 actions, each with the decision that stands and its events from the record. `truncated` says when there are more.

cURL

```bash
curl -X GET https://api.trywarg.com/v1/history \
  -H "Authorization: Bearer $WARG_SESSION"
```

Response

```json
{
  "object": "history",
  "rows": [],
  "truncated": false,
  "livemode": true
}
```

## Who you are

`GET /v1/me`

Your name, your approval authority and your delegation.

cURL

```bash
curl -X GET https://api.trywarg.com/v1/me \
  -H "Authorization: Bearer $WARG_SESSION"
```

Response

```json
{
  "object": "person",
  "id": "usr_maya",
  "name": "Maya Chen",
  "email": "maya@fieldstone.com",
  "authority": {
    "refund": 200000,
    "store_credit": 200000
  },
  "delegation": null,
  "livemode": true
}
```

## Delegate your approvals

`PUT /v1/me/delegation`

Sends what would reach you to someone else, until a date.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `to` | string | Yes | The person's id. |
| `until` | timestamp | Yes | When it ends, in ISO 8601. |

cURL

```bash
curl -X PUT https://api.trywarg.com/v1/me/delegation \
  -H "Authorization: Bearer $WARG_SESSION" \
  -H "Content-Type: application/json" \
  -d '{"to":"usr_jonah","until":"2026-11-02T09:00:00Z"}'
```

Response

```json
{
  "object": "delegation",
  "to": "usr_jonah",
  "until": "2026-11-02T09:00:00.000Z"
}
```

## End a delegation

`DELETE /v1/me/delegation`

Takes effect on the next action.

cURL

```bash
curl -X DELETE https://api.trywarg.com/v1/me/delegation \
  -H "Authorization: Bearer $WARG_SESSION"
```

Response

```json
{
  "object": "delegation",
  "to": null,
  "until": null
}
```

## When nobody decides

Each waiting action has a `timeout_at`, four hours by default, and from one hour to a day per workspace. When it passes, the action goes once to the next person in the chain able to decide it, with a fresh timeout. If that person does not decide either, or there is no one else, it is rejected with `decided_by.kind` of `timeout`, and the reason `No one decided in time.` Silence never approves.

## Delegation

While a delegation runs, actions that would reach you reach your delegate, up to the lower of your authority and theirs. Above that it climbs the chain past them. Decisions they make record both names, with yours in `decided_by.on_behalf_of`.

## Questions from a person

A person can ask your agent something before deciding. Check for open questions and answer them with the agent's own key.

## Read questions

`GET /v1/questions`

An agent's key with `checks:write` can read these. Add `status=open`, and `agent` or `action` to narrow it.

cURL

```bash
curl -X GET https://api.trywarg.com/v1/questions \
  -H "Authorization: Bearer $WARG_API_KEY"
```

TypeScript

```ts
import { Warg } from "@trywarg/sdk";

const warg = new Warg({ apiKey: process.env.WARG_API_KEY });

const { data } = await warg.questions.open({ agent: "agt_procurement" });
```

Response

```json
{
  "object": "list",
  "data": [
    {
      "id": "qst_01k7xs2a8mvq4h7tn3b6p9",
      "object": "question",
      "action": "act_01k7xq4m9pzt3h8wvn2c6r",
      "agent": "agt_procurement",
      "question": "Can the supplier split this into two orders?",
      "asked_by": "usr_priya",
      "asked_at": "2026-10-18T13:10:00.000Z",
      "answer": null,
      "answered_at": null,
      "livemode": true
    }
  ],
  "has_more": false,
  "next_cursor": null
}
```

## Answer a question

`POST /v1/questions/{id}/answer`

Once. The answer joins the case and stays on the record.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `answer` | string | Yes | Up to 4,000 characters. |

cURL

```bash
curl -X POST https://api.trywarg.com/v1/questions/{id}/answer \
  -H "Authorization: Bearer $WARG_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"answer":"Yes. Arden can ship half in November."}'
```

TypeScript

```ts
import { Warg } from "@trywarg/sdk";

const warg = new Warg({ apiKey: process.env.WARG_API_KEY });

await warg.questions.answer("qst_01k7xs2a8mvq4h7tn3b6p9", "Yes. Arden can ship half in November.");
```

Response

```json
{
  "id": "qst_01k7xs2a8mvq4h7tn3b6p9",
  "object": "question",
  "action": "act_01k7xq4m9pzt3h8wvn2c6r",
  "agent": "agt_procurement",
  "question": "Can the supplier split this into two orders?",
  "asked_by": "usr_priya",
  "asked_at": "2026-10-18T13:10:00.000Z",
  "answer": "Yes. Arden can ship half in November.",
  "answered_at": "2026-10-18T13:12:00.000Z",
  "livemode": true
}
```
