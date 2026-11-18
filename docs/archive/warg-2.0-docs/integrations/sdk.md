# Your own agents (SDK)

Connect Your own agents (SDK) to Warg: what Warg reads from it, what it can approve or send, and how to set it up.

For the agents you build: ask Warg before acting, and act on its answer.

## What your agent sends

- What the agent wants to do: who it is, the action and the amount.

## What Warg answers

- Go ahead
- Wait for a person, with who it went to
- Stop, with the reason

## Set it up

1. **Step 1** Install the SDK from npm, or call the same HTTP API from any language.
2. **Step 2** Before an action, call warg.check with the agent, the action and the amount.
3. **Step 3** Act on the outcome. Every check lands on the same record as every other agent's actions.

> The TypeScript SDK is built. Other languages are planned. See [what is built](https://trywarg.com/docs/architecture/status).
