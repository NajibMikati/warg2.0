# Pause and incident mode

Stop one agent or every agent at once, and resume safely.

## Pause one agent

On the agent page, switch **Active** off. New actions from that agent wait in Approvals instead of running.

## Pause every agent

In an incident, **Pause agents** stops every agent, or every action of one type, at once. A banner shows across the app until you resume.

## What happens to waiting actions

They stay in Approvals and are held: no one can approve or change them until someone resumes.

## Resuming

Switch the agent back on, or choose **Resume** on the banner and say why it is safe. Waiting actions keep their place, and can be decided again.

## What to pause

**Pause agents** offers two scopes. Choose every agent for an incident you do not understand yet, or one action type when you know where the problem is, such as refunds while a payment provider misbehaves. Other action types keep running.

## What a pause requires

| Step | You must give | Where it goes |
| --- | --- | --- |
| Pause | What to pause, and a reason | A banner on every screen, and the activity log |
| Resume | Why it is safe to resume | The activity log, beside the pause |

Both reasons are required, so the log answers the two questions a reviewer asks later: why did you stop, and why did you start again.

## What people can do while paused

- New actions of the paused scope wait in **Approvals**. Nothing runs until someone resumes.
- Approving or changing a held action is refused, with the message `Held while agents are paused`.
- Everything else keeps working: reading the case, asking questions and reading the record.

## Choosing between the two switches

| Use | When | Effect |
| --- | --- | --- |
| **Active** on one agent | One agent is behaving oddly | Only that agent's actions wait |
| **Pause agents** | You do not know how far a problem reaches | Every agent, or every action of one type, waits |
| [Watch only](https://trywarg.com/docs/shadow-mode) | You are evaluating, not stopping | Everything runs, and Warg records what it would have decided |

> Watch only is the opposite of a pause. Turning it on during an incident lets every action through.
