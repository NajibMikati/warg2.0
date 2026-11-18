# Webhooks

Hear about decisions and exceptions as they happen.

Add an endpoint in **Settings**, **Webhooks**. Warg sends a `POST` with a JSON event for each event type you choose.

An event

```
{
  "id": "evt_1QK8",
  "type": "decision.made",
  "created_at": "2026-10-18T13:44:02Z",
  "data": { "object": { "id": "dec_DVD88", "outcome": "approve", "action": "act_40H9C" } }
}
```

## Retries

Respond with any 2xx within 10 seconds. Otherwise Warg retries with backoff for up to three days.

## Testing

**Send test event** on an endpoint delivers a sample of each type.

## Until then

To hear a person's answer today, use [`waitForDecision`](https://trywarg.com/docs/api/approvals#how-an-agent-hears-the-answer), which polls for you, and acts only once a decision can no longer be undone.
