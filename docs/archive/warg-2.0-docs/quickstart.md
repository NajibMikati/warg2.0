# Quickstart

Connect your first agent, run Warg in shadow, read what it would have decided, then turn it on.

This takes about ten minutes. Nothing about your agents changes until the last step.

1. **Create your workspace** Sign up with your work email and name your workspace. Warg opens with an empty record and a short guided setup.
2. **Connect an agent** Open **Agents**, choose **Connect agent**, and pick where it runs: Decagon, Sierra, Intercom, Zendesk, Salesforce, or **Custom API** for an agent you built. Authorize Warg, choose which actions Warg decides, and set a limit for each.
3. **Leave Watch only on** New agents start in Watch only. Warg records what it would decide and lets every action through.
4. **Read the shadow report** Open **Agents**, then **Shadow report**. It shows, for the period you pick, how many actions Warg would have decided on its own, sent to a person or blocked, and how much money would have waited for review.
5. **Turn it on** On the agent's **Settings** tab, switch off Watch only and save. From the next action on, the agent waits for Warg's answer.

> Running Warg in shadow on your own data is free. Nothing is held and no agent waits.

## If you are building the agent

The steps above connect an agent from a vendor. An agent you build calls the API directly, and the whole integration is one call in front of each side effect. Use a `wk_test_` key while you do this: it runs your real agents, limits, policies and people, and writes to a separate record.

### 1. Ask, from the command line

A first check

```
curl -i https://api.trywarg.com/v1/checks \
  -H "Authorization: Bearer $WARG_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: quickstart-1" \
  -d '{"agent":"agt_support","action":"refund","amount":86000,"customer":"cus_7HX2Q"}'
```

Send it twice. The second response is identical and carries `Idempotent-Replayed: true`, and there is still one action. Send it again with a different `amount` and the same key, and you get `409 idempotency_conflict`.

### 2. Handle all four answers

The whole integration

```
const check = await warg.check({ agent: "agt_support", action: "refund", amount: 86000, customer: "cus_7HX2Q" });

switch (check.outcome) {
  case "approve":
    return issueRefund(86000);
  case "safer":
    return tellCustomer(check.instead!.description);
  case "send_to_person": {
    const wait = await warg.waitForDecision(check.id!, { timeoutMs: 15 * 60_000 });
    if (wait.status === "waiting") return tellCustomer("Someone is reviewing this.");
    if (wait.status !== "approved") return tellCustomer(wait.decision.reason);
    return issueRefund(wait.decision.instead?.amount ?? 86000);
  }
  default:
    return tellCustomer(check.reason); // block, and anything added later
}
```

The `default` branch matters. An outcome your code does not recognize must not be treated as permission.

### 3. Read it back

Check the record

```
const { valid, events, head_hash } = await warg.record.verify();
console.log(valid, events, head_hash);
```

Then read [how to wrap an action properly](https://trywarg.com/docs/architecture/failure-modes#how-to-wrap-an-action), and [what your code should do when Warg is down](https://trywarg.com/docs/architecture/failure-modes#warg-is-unreachable).
