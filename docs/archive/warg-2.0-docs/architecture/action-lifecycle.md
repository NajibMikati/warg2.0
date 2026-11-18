# Action states

The state machine of an action: every status, every transition, the event each one writes, and the undo window.

An action has one `status`, and moves between them only through the transitions below. Each transition happens in one transaction, together with the event that records it.

| From | To | Trigger | Event written |
| --- | --- | --- | --- |
| (new) | `approved` | `decide()` answered `approve` or `safer` | `action.proposed`, `decision.made` |
| (new) | `blocked` | `decide()` answered `block` | `action.proposed`, `decision.made` |
| (new) | `waiting` | `decide()` answered `send_to_person` | `action.proposed`, `action.waiting` |
| `waiting` | `approved` | A person approved or changed it | `decision.made` |
| `waiting` | `rejected` | A person rejected it | `decision.made` |
| `waiting` | `waiting` | Timeout, first time, with someone left in the chain | `action.escalated` |
| `waiting` | `rejected` | Timeout, second time, or with no one left | `decision.made`, decided by `timeout` |
| `approved` or `rejected` | `waiting` | Undo within 10 seconds, by the person who decided | `decision.undone` |

`blocked` is final, and so is `approved` or `rejected` once its undo window has passed. An action a policy decided has no undo window at all. The schema also has a `reversed` status, reserved for reversing a payment after the fact. No code path sets it yet.

## Decisions are never changed

The `decisions` table is append-only, enforced by a trigger. So an undo does not edit or delete anything. It adds a row to `decision_undos`, and clears `actions.decision_id`. If the action is decided again, it gets a second row in `decisions`. `actions.decision_id` always says which one stands, and the record holds the whole story.

## The undo window

A person's decision carries `final_at`, ten seconds after `decided_at`. Until then the person who made it can take it back. That creates one obligation for anything acting on a decision:

> Do not act on a person's decision until `final_at` has passed. `waitForDecision` in the SDK does this for you, and it reads the action again after waiting, because the decision may have been undone in those seconds.

packages/sdk/src/index.ts

```
for (;;) {
  const action = await this.actions.retrieve(actionId);
  if (action.status !== "waiting" && action.decision) {
    const decision = await this.decisions.retrieve(action.decision);
    const left = new Date(decision.final_at).getTime() - Date.now();
    if (left <= 0) return { status: action.status, decision };
    if (Date.now() + left > deadline) return { status: "waiting" };
    await sleep(left + 50);
    continue; // It may have been undone in those seconds, so read it again.
  }
  if (Date.now() + every > deadline) return { status: "waiting" };
  await sleep(every);
}
```

A deadline reached returns `{ status: "waiting" }`, not an error and not an answer. The action is still undecided, and your agent must not act on it.

## Who may decide

- **To approve:** your authority for this action type must cover the amount. For a change, it must cover the changed amount, not the original.
- **To reject:** any authority over this action type is enough, whatever the amount. Saying no to something large should not need the power to say yes to it.
- **Not only the assignee.** Anyone with the authority can decide. The assignee is who is asked, not the only one allowed.
- **Every decision has a reason.** The API refuses one without it.

## Timeouts

Each waiting action has a `timeout_at`, set from the workspace's `approval_timeout_minutes`: 240 by default, between 60 and 1,440. Silence never approves.

1. **First expiry** If an able person remains after the current one in the chain, the action moves to them, the clock restarts, and `escalated` is set. It escalates only once.
2. **Second expiry, or no one left** A `decision.made` event with outcome `reject` and `decided_by` of `timeout`. The agent hears a rejection.

A sweep does this work: `warg_due_timeouts` lists what is due across workspaces, returning only ids, and each action is then settled in its own transaction, as that workspace, so one bad row cannot hold up the rest. Each one takes `FOR UPDATE SKIP LOCKED` and re-checks that it is still due, which makes the sweep safe to run on any schedule, and from two places at once. A person deciding at the same moment simply wins or loses the row lock.

## Two people at once

Deciding takes `SELECT ... FOR UPDATE` on the action. The second person blocks for an instant, then sees a status that is no longer `waiting`, and gets `409 already_decided`. There is no moment when both succeed.
