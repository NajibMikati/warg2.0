# Go SDK

Check actions from agents written in Go.

Install

```
go get github.com/warg/warg-go
```

## Check before acting

main.go

```
client := warg.New(os.Getenv("WARG_API_KEY"))

res, err := client.Check(ctx, warg.CheckParams{
	Agent:  "agt_support",
	Action: warg.Refund,
	Amount: 86000,
})
if err != nil {
	return err
}
if res.Outcome == warg.Approve {
	issueRefund()
}
```

## What to do until then

Everything the SDK will do is one HTTP call. Call [`POST /v1/checks`](https://trywarg.com/docs/api/checks) yourself, and carry over the behavior below, which is what the TypeScript SDK does for you.

- **Send an `Idempotency-Key`,** and keep the same one across retries, so a timeout can never create two actions. Derive it from a durable id such as an order, if your process can restart between checking and acting.
- **Set a timeout.** The TypeScript SDK waits 5 seconds.
- **Retry only** on `429`, `500`, `502`, `503`, `504` and network errors, at most twice, with random backoff. Respect `Retry-After`.
- **Decide what an outage means.** After the retries, the safe default is that the action does not happen. See [when Warg is unreachable](https://trywarg.com/docs/api/errors#when-warg-is-unreachable).
