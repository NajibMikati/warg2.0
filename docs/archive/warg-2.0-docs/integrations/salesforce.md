# Salesforce

Connect Salesforce to Warg: what Warg reads from it, what it can approve or send, and how to set it up.

Agentforce agents ask Warg before they discount a deal, and a sales manager decides the ones over the line.

## What Warg reads from Salesforce

- Every action the agent proposes: what it is, the amount and the customer.
- The conversation it came from, so the person deciding sees the whole case.
- The model the agent runs on, so a model change tightens its limits until it earns them back.

## What Warg can approve or block

- Discounts, by rate and by order value
- Promises to customers

## Set it up

1. **Step 1** In Warg, open Agents, choose Connect agent, then Salesforce.
2. **Step 2** Authorize Warg in Salesforce, so the agent asks Warg before it acts.
3. **Step 3** Choose which actions Warg decides for it: discounts and promises.
4. **Step 4** Set a limit for each one. Anything above it goes to a person who may approve it.
5. **Step 5** Review and connect. Start in Watch only to see what Warg would decide first.

> This connection runs in the demo today, and is not connected for a real workspace yet. See [what is built](https://trywarg.com/docs/architecture/status). To talk about Salesforce, [contact us](/contact?source=integrations).
