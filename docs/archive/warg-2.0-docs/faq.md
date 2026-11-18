# FAQ

Short answers to the questions teams ask first.

### Does Warg move money?

No. Your agents and payment systems move money. Warg approves, checks and records it.

### Does shadow mode change anything?

No. Every action runs exactly as it does today. Warg records what it would have decided.

### Do I need to write code?

No, for agents from Decagon, Sierra, Intercom, Zendesk or Salesforce. For agents you build, it is one call before each action.

### Can a signed report change?

No. Any later change is recorded as an amendment.

## Why did Warg answer this?

### Why did this go to a person when no rule says it should?

Because nothing said it could go ahead. An action with no policy and no limit goes to a person. So does one whose policy step needs a fact your agent did not send, because that step might have been the one that blocks it.

### Two policies disagree. Which wins?

The strictest. Block beats sending to a person, which beats a safer version, which beats approve.

### The action is under the limit. Why was it blocked?

Limits apply only to what policies would let through. A policy that blocks or sends to a person stands, whatever the limit is.

### Why was it blocked with no policy involved?

Either the agent is paused, or nobody's approval authority covers that action at that size, so there is no one to ask.

### What happens if nobody decides?

It goes once to the next person able to decide it. If they do not decide either, it is rejected. Silence never approves. See [when nobody decides](https://trywarg.com/docs/api/approvals#when-nobody-decides).

## Trust and safety

### Can an agent approve its own action?

No. Only a signed-in person can decide. No API key can, whatever its scopes. See [a key cannot approve](https://trywarg.com/docs/api/authentication#a-key-cannot-approve).

### Can someone raise their own approval authority?

No, not even someone with no limit. You can give or take away only what you could approve yourself. See [who may change it](https://trywarg.com/docs/approval-authority#who-may-change-it).

### What if Warg goes down?

With the SDK's default, the action does not happen. You can choose otherwise, and then nothing reaches the record for those actions. See [when Warg is unreachable](https://trywarg.com/docs/api/errors#when-warg-is-unreachable).

### How do I know the record was not changed?

Each event's hash covers the one before it, so you can [check it yourself](https://trywarg.com/docs/api/record#verify-it-yourself), with your own code and your own copy.

## Getting started

### What is built today?

[This page](https://trywarg.com/docs/architecture/status) is kept up to date. Pages about something that only runs in the demo say so at the top.

### Can I try it without touching production?

Yes, in three ways. [Replay](https://trywarg.com/docs/shadow-mode#replay-your-history) shows what your rules would have done over past actions, and nothing runs. Watch only lets every action run and records what Warg would have decided. A `wk_test_` key uses your real agents and rules, and keeps its own actions and record.
