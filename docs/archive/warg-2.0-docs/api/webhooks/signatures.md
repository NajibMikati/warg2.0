# Signatures

Verify that an event came from Warg.

Each delivery has a `Warg-Signature` header: a timestamp and an HMAC-SHA256 of the timestamp and body, signed with your endpoint's secret.

Verify a delivery

```
import { verifyWebhook } from "@trywarg/sdk";

const event = verifyWebhook(body, req.headers["warg-signature"], process.env.WARG_WEBHOOK_SECRET);
```

Reject events whose timestamp is more than five minutes old.
