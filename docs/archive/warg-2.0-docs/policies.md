# Policies

Write a rule as a sentence; Warg turns it into steps, checks them for conflicts and shows what they would have done.

A policy is a list of steps for one kind of action. Each step has conditions and an outcome. Warg checks the steps from top to bottom, and the first one that matches decides.

## Outcomes

| Outcome | What happens |
| --- | --- |
| Approve | The action runs within the agent's limits and is recorded. |
| Send to a person | The action waits for someone with the authority to decide it. |
| Approve a safer version | A version you are comfortable with runs instead, such as store credit in place of cash. |
| Block | The action never runs, and the agent is told why. |

## Write a rule in a sentence

Type a rule, such as `Refunds over $2,000 from customers under a year go to the Controller`, and Warg drafts its steps. A new rule is placed above the first step that would otherwise catch it, so it can run. Anything Warg could not read is listed, so nothing is silently dropped.

## Before you publish

- **Impact on the last 30 days**: how many actions the draft would have decided, sent to people or blocked, against the published version.
- **Test the policy** on a recent action or one you describe.
- **Warnings** for a step that can never run, or two steps that can both match with different outcomes.

Publishing creates a new version. Actions waiting in Approvals are checked again against it. Every version is kept, with who published it and what changed.

## Customer checks

Customer checks are policies about what agents say: every refund message must include your return terms, or an agent may only promise a delivery date the order system confirmed. A check flags a message for review, or stops it.
