# Approvals

How actions reach a person, what the person sees, and how to decide quickly and safely.

**Approvals** is the queue of actions waiting for a person. Each item shows the action, the agent, how far over its limit it is and when it times out.

## What you see

- **Why this needs you**: the limit or policy step that sent it to you.
- **If approved**: whether it can be reversed, through which system, and what happens if nobody decides.
- **Details**: the fields of the action, and the agent's reasoning.
- **Similar past decisions**, so the same case gets the same answer.

## Deciding

Approve, reject or change an action. Changing approves a different version, such as a smaller amount, and records both. You can also **Ask** the agent a question before deciding; its answer is added to the case.

| Key | Does |
| --- | --- |
| `J` / `K` | Next and previous item |
| `A` | Approve |
| `R` | Reject |
| `E` | Change |
| `X` | Tick an item to decide several at once |

## Timeouts

If nobody decides in time, the action goes once to the next person in the chain able to decide it. If they do not decide either, it is rejected and the agent is told. Silence never approves. You set the timeout for the workspace, from one hour to a day. Items close to timing out are marked in the queue and can reach you in Slack.

> A decision can be undone for 10 seconds after it is made, and an agent is told not to act until then. After that, reversing it is its own action, with its own approval and record.
