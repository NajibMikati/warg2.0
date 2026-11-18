# API reference

Warg's HTTP API: check actions before agents take them, and read the record.

The API accepts and returns JSON over HTTPS, uses standard verbs and status codes, and authenticates with a workspace key. Its center is one call, [`POST /v1/checks`](https://trywarg.com/docs/api/checks): your agent asks before it acts, and acts only on the answer.

> The API is in preview and not yet hosted at the address below. Keys are issued by the Warg team while the dashboard is connected to it. Everything marked **Soon** in this section is planned and not built.

## Base URL

Base URL

```
https://api.trywarg.com
```

## Your first call

cURL

```
curl -X POST https://api.trywarg.com/v1/checks \
  -H "Authorization: Bearer $WARG_API_KEY" \
  -H "Idempotency-Key: $(uuidgen)" \
  -H "Content-Type: application/json" \
  -d '{"agent":"agt_support","action":"refund","amount":86000,"customer":"cus_7HX2Q"}'
```

TypeScript

```
import { Warg } from "@trywarg/sdk";

const warg = new Warg();

const result = await warg.check({ agent: "agt_support", action: "refund", amount: 86000, customer: "cus_7HX2Q" });
```

## What is built

| Area | State |
| --- | --- |
| Checks, actions, decisions | Built |
| Agents: list and update | Built |
| The record: verify and export | Built |
| Keys, scopes, idempotency, rate limits | Built |
| TypeScript SDK | Built, not yet on npm |
| People deciding, undo, delegation, timeouts, questions | Built |
| Every screen but Audits, and most of Settings, on this data | Built |
| Sign-in through WorkOS | Next, needs an account |
| The other screens, on this data | Next |
| Slack | Next |
| Policies, customers, reconciliations, reports, webhooks | Planned |
| Python and Go SDKs, CLI, MCP server | Planned |

## Resources

- [Checks](https://trywarg.com/docs/api/checks): Ask Warg about an action before an agent takes it. The call behind every SDK.
- [Actions](https://trywarg.com/docs/api/actions): Every action your agents proposed, with its status.
- [Decisions](https://trywarg.com/docs/api/decisions): The answer to every action: who or what decided, why, and under which policy version.
- [Agents](https://trywarg.com/docs/api/agents): Agents, their limits and their status.
- [Policies](https://trywarg.com/docs/api/policies): Policies, their versions and steps.
- [Customers](https://trywarg.com/docs/api/customers): A customer's history, promises and data access.
- [Reconciliations](https://trywarg.com/docs/api/reconciliations): Money checks and their results.
- [Reports](https://trywarg.com/docs/api/reports): Monthly reports and sign-off.

## Versioning

The version is part of the path, `/v1`. Additive changes, such as new fields, ship without a new version, so your code should ignore fields it does not recognize. While the API is in preview, breaking changes are possible and will be announced in the [changelog](/changelog).
