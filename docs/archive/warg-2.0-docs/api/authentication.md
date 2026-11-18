# Authentication

Workspace API keys, scopes and rotation.

Send a workspace key in the `Authorization` header of every request.

Header

```
Authorization: Bearer wk_live_8fK2mQ...
```

A key is shown once, when it is created. Warg keeps only its SHA-256 hash, so a key cannot be recovered, and a copy of Warg's database does not contain usable keys.

## Scopes

Give each key the least it needs. An agent's key should have only `checks:write`, so a leaked key cannot read your record or raise a limit.

| Scope | Allows |
| --- | --- |
| `checks:write` | `POST /v1/checks`, and reading and answering questions. |
| `records:read` | Reading actions, decisions, agents and the record. |
| `agents:write` | Changing limits, Watch only and status. |
| `keys:write` | Listing, rotating and revoking keys in the key's own workspace and mode. |

A key without the scope a call needs gets `403 forbidden`.

## Test and live keys

`wk_test_` keys use your real agents, limits, policies and people, but keep separate actions, decisions and their own record. A test key cannot read live data, and a live key cannot read test data; the database enforces this, not just the API.

## Rotating a key

`POST /v1/keys/{id}/rotate` makes a replacement with the same name, mode and scopes, and returns it once, in `key`. By default the old key stops at once, which is what a leak calls for. For a routine rotation, send `{"overlap_minutes": 60}`, up to a week, so both work while you deploy.

`POST /v1/keys/{id}/revoke` stops a key on its next request, including one still in its overlap. Repeating it is safe. `GET /v1/keys` lists keys by id and hint, and never shows a key or its hash. Each rotation and revocation goes on the record.

These need the `keys:write` scope, which a key holds only if it was created with it. Holding it means being able to replace any key in that workspace and mode, and receive the new one, so keep it out of an agent's key. An owner or admin signed in to Warg can do the same from the dashboard; a member cannot. A rotated key cannot be rotated again: if the response is lost, use another key with the scope, or ask us.

## A key cannot approve

Only a signed-in person can decide an action. No scope lets a key do it, so an agent holding its own key can never approve what it proposed. See [Approvals](https://trywarg.com/docs/api/approvals).

## Separation between workspaces

Every request runs in a database role that can see only its own workspace and mode, through Postgres row level security. A query that forgets a filter still returns only your rows. That role has no access to keys at all.
