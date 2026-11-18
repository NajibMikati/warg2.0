# Reports

Monthly reports and sign-off.

## The report object

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `period` | string | No | The month, as `YYYY-MM`. |
| `items_open` | integer | No | Items blocking sign-off. |
| `signed_off` | object | No | Who prepared and signed it, or null. |

Response

```json
{
  "id": "rpt_2026_10",
  "object": "report",
  "period": "2026-10",
  "items_open": 7,
  "signed_off": null,
  "url": "https://trywarg.com/audits/reports/2026-10"
}
```

## Retrieve a report

`GET /v1/reports/{period}`

Add `Accept: application/pdf` for the branded PDF.

cURL

```bash
curl -X GET https://api.trywarg.com/v1/reports/{period} \
  -H "Authorization: Bearer $WARG_API_KEY"
```

TypeScript

```ts
import { Warg } from "@trywarg/sdk";

const warg = new Warg({ apiKey: process.env.WARG_API_KEY });

const result = await warg.reports.retrieve("rpt_2026_10");
```

Response

```json
{
  "id": "rpt_2026_10",
  "object": "report",
  "period": "2026-10",
  "items_open": 7,
  "signed_off": null,
  "url": "https://trywarg.com/audits/reports/2026-10"
}
```
