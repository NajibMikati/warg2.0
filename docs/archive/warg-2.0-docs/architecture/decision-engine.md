# The decision engine

The exact semantics of decide(): the order of evaluation, how policies combine, how limits apply, how missing facts are handled, and who gets chosen.

`decide()` is a pure function in `server/core/decide.ts`. The same inputs always give the same answer, with no database and no clock. Rules about what the answer should be live here and nowhere else.

The whole input

```
type DecideInput = {
  action: ActionType;
  amount?: number;                   // cents, for money actions
  metadata?: Record<string, unknown>; // can add facts, cannot replace the amount
  agent: { status: "active" | "paused"; watch_only: boolean; limits: Record<string, number> };
  policies: DecidePolicy[];           // those that apply, at their latest versions
  chain: DecidePerson[];              // first asked first
};
```

## Order of evaluation

1. **Paused** A paused agent's action is blocked. Nothing else is looked at.
2. **Facts** Metadata becomes facts: strings and numbers as they are, booleans as `yes` or `no`, anything else ignored. Then `amount` is set from the request, in dollars, overwriting whatever metadata said.
3. **Policies** Every applicable policy runs on its own. The strictest result stands: `block`, then `send_to_person`, then `safer`, then `approve`. On a tie, the first by policy id.
4. **Limits** Only if the policies produced nothing, or `approve`. If the action cannot be measured against its limit, it goes to a person. If it is over, it goes to a person. If it is within the limit and no policy spoke, the limit approves it.
5. **The default** Neither a policy nor a limit spoke. It goes to a person.
6. **Who decides** If the answer is `send_to_person`, Warg picks someone. If nobody can decide, the answer becomes `block`.
7. **Watch only** Last of all. If the agent is in Watch only, the answer sent back is `approve`, and the real one is kept in `would_have`.

> A `safer` answer is not checked against the limit: the limit step applies only to `approve`. A policy that offers a safer version is itself the statement of what is acceptable.

## One policy's answer

A policy is an ordered list of steps. Each step is some conditions, all of which must hold, and an outcome. The first step whose conditions all hold decides. If no step matches, the policy approves.

### Missing facts

This is the one place the engine deliberately departs from the policy preview in the editor. The preview treats a missing fact as "no match", which is the right way to preview. For a real decision, that would be dangerous: the step not matched might be the one that blocks.

server/core/decide.ts, simplified

```
for (const rule of rulesOf(policy.nodes)) {
  const missing = rule.conditions.filter((c) => unusable(c.field, facts));
  const known = rule.conditions.filter((c) => !unusable(c.field, facts));

  if (!known.every((c) => holds(c, facts))) continue;  // ruled out by what we do know
  if (missing.length) return sendToPerson(missing);    // cannot rule it out
  break;                                               // this step matches
}
```

So a step is skipped only if a fact Warg does have rules it out. A fact is unusable if it is absent, or if the field is numeric and the value is not a finite number.

### Conditions

| Field | Kind | Comes from |
| --- | --- | --- |
| `amount` | Money, in dollars | The request. Cents are converted. Never from metadata. |
| `rate` | Percent | `metadata.rate` |
| `audience` | Number | `metadata.audience` |
| `customer_tenure_years` | Years | `metadata.customer_tenure_years` |
| `repeat_contacts` | Number | `metadata.repeat_contacts` |
| `date_confirmed` | Yes or no | `metadata.date_confirmed`, a boolean |
| `system` | Text | `metadata.system` |
| `message` | Text | `metadata.message` |

Numeric fields take `gt`, `gte`, `lt`, `lte`, `eq` and `neq`. Text fields compare case-insensitively, with `eq`, `neq`, `contains` and `not_contains`.

## The table

These rows are the specification. `tests/docs-engineering.test.ts` reads this exact list and runs each row through `decide()`, so if the behaviour changes, this page has to change with it.

| Case | Answer | Why |
| --- | --- | --- |
| Agent paused | `block` | Checked before anything else. A paused agent is never asked about. |
| Within the limit, no policy | `approve` | The limit alone allows it. |
| Exactly at the limit | `approve` | The comparison is strictly over. The limit is the most an agent may do. |
| One cent over | `send_to_person` | Over the limit, a person decides. |
| No limit and no policy | `send_to_person` | Nobody has said it may go ahead, so it does not. |
| Policy approves, limit does not | `send_to_person` | Limits apply to whatever policies would let through on its own. |
| Policy routes, limit allows | `send_to_person` | A limit cannot overrule a stricter policy. |
| Two policies disagree | `block` | The strictest answer across policies stands. |
| Safer version offered | `safer` | The agent carries out the version in `instead`. |
| A step needs a fact not sent | `send_to_person` | `rate` is missing, and that step might have blocked. |
| The same step, fact sent, not matching | `approve` | The step is ruled out, then the limit allows it. |
| A fact in words where a number belongs | `send_to_person` | An unusable fact counts as missing. |
| Metadata tries to shrink the amount | `send_to_person` | The request's `amount` always wins over metadata. |
| Limit that cannot be measured | `send_to_person` | The limit counts recipients, and `audience` was not sent. |
| Above everyone's authority | `block` | Nobody could approve it, so waiting would only end in a timeout. |
| Nobody in the chain | `block` | As above. |
| Watch only, would have blocked | `approve` | It goes ahead. `would_have` records the block. |

## What a limit measures

| Action | Measured by |
| --- | --- |
| `refund`, `store_credit`, `goodwill_payment`, `discount`, `purchase_order` | `amount`, in cents |
| `email_send` | `metadata.audience`, a count of recipients |
| `access_grant`, `customer_promise` | Nothing. A limit set on these cannot be measured, so each goes to a person. |

## Who decides

The chain is everyone with a `chain_position`, lowest first. A person is eligible if their authority for this action type covers the amount: their maximum is at least the amount, or null for no maximum. Having no entry for an action type means no authority over it.

- **A policy can name a target:** a person's id or name, or a group. The first eligible match gets it. If nobody matching is eligible, it goes to the first eligible person in the chain.
- **Delegation replaces a person in place.** If they have delegated, the delegate stands in their spot, for up to the lower of the two authorities. Above that, the slot is skipped and the action climbs. Both names go on the record.
- **Nobody eligible means block,** with the reason `No one here can approve this.` Sending it to a queue nobody could ever clear would only delay the same answer by a timeout.

## Why it is pure

- **Testing.** Each rule above is one assertion, with no database. The test suite covers the combinations far more cheaply than end-to-end tests could.
- **Replay.** The [shadow report](https://trywarg.com/docs/shadow-mode) asks what Warg would have done. An engine with no hidden inputs can answer that honestly.
- **Review.** Everything that can affect an answer is visible in the input type above.
