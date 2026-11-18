# Python SDK

Check actions from agents written in Python.

Install

```
pip install warg
```

## Check before acting

agent.py

```
import os
from warg import Warg

warg = Warg(api_key=os.environ["WARG_API_KEY"])

result = warg.check(agent="agt_support", action="refund", amount=86000, customer="cus_7HX2Q")

if result.outcome == "approve":
    issue_refund()
elif result.outcome == "send_to_person":
    tell_customer(f"{result.to} is reviewing this.")
else:
    tell_customer(result.reason)
```

## Async

Async

```
from warg import AsyncWarg

warg = AsyncWarg()
result = await warg.check(agent="agt_support", action="refund", amount=86000)
```

## What to do until then

Everything the SDK will do is one HTTP call. Call [`POST /v1/checks`](https://trywarg.com/docs/api/checks) yourself, and carry over the behavior below, which is what the TypeScript SDK does for you.

- **Send an `Idempotency-Key`,** and keep the same one across retries, so a timeout can never create two actions. Derive it from a durable id such as an order, if your process can restart between checking and acting.
- **Set a timeout.** The TypeScript SDK waits 5 seconds.
- **Retry only** on `429`, `500`, `502`, `503`, `504` and network errors, at most twice, with random backoff. Respect `Retry-After`.
- **Decide what an outage means.** After the retries, the safe default is that the action does not happen. See [when Warg is unreachable](https://trywarg.com/docs/api/errors#when-warg-is-unreachable).

With requests, today

```
import os, uuid, requests

res = requests.post(
    "https://api.trywarg.com/v1/checks",
    headers={
        "Authorization": f"Bearer {os.environ['WARG_API_KEY']}",
        "Idempotency-Key": str(uuid.uuid4()),
    },
    json={"agent": "agt_support", "action": "refund", "amount": 86000, "customer": "cus_7HX2Q"},
    timeout=5,
)
res.raise_for_status()
answer = res.json()

if answer["outcome"] == "approve":
    issue_refund()
```
