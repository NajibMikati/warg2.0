# Tenant isolation

How one workspace is kept from another's data by the database itself, and how test data is kept from live data.

The usual way to separate tenants is a `WHERE workspace_id = ?` in every query, which means one forgotten filter leaks a customer's data. Warg still writes those filters, but they are not what protects you. Postgres row level security does, under a role the application cannot step out of.

## How a request gets its view

server/db/migrations/001_core.sql

```
CREATE FUNCTION warg_workspace() RETURNS text LANGUAGE sql STABLE AS
  $$ SELECT current_setting('warg.workspace_id', true) $$;

ALTER TABLE actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant ON actions TO warg_app
  USING (workspace_id = warg_workspace() AND mode = warg_mode());
```

Each request's work runs inside `asCaller`, which opens a transaction, runs `SET LOCAL ROLE warg_app`, and sets those two values from the authenticated key. The rest follows from how Postgres applies policies:

- **Reads** see only matching rows. A query for someone else's action id finds nothing, and gets a `404`, the same as an id that does not exist.
- **Writes** are checked too. With no separate `WITH CHECK`, Postgres applies the `USING` expression to new rows, so an insert for another workspace fails.
- **A missing setting fails closed.** `current_setting(..., true)` returns null, and `workspace_id = null` is never true.
- **Nothing leaks across a pooled connection.** `SET LOCAL` and a local `set_config` end with the transaction.

## What the request role may do

Grants are column-level where they can be, so even a request that reaches `UPDATE agents` cannot change an agent's `owner_id`.

| Table | Visible rows | Allowed |
| --- | --- | --- |
| `people` | One workspace | Read. Update `delegate_to` and `delegate_until` only. |
| `authority` | One workspace | Read. |
| `agents` | One workspace | Read. Update `status`, `watch_only`, `limits` and `model` only. |
| `policies` | One workspace | Read. |
| `policy_versions` | One workspace | Read. |
| `workspace_settings` | One workspace | Read. |
| `actions` | One workspace and mode | Read, insert. Update lifecycle columns only. |
| `decisions` | One workspace and mode | Read, insert. |
| `decision_undos` | One workspace and mode | Read, insert. |
| `record_events` | One workspace and mode | Read, insert. |
| `questions` | One workspace and mode | Read, insert. Update `answer` and `answered_at` only. |
| `idempotency_keys` | One workspace and mode | Read, insert, update, delete. |
| `replay_runs` | One workspace and mode | Read, insert. |
| `replay_items` | One workspace and mode | Read, insert. |
| `payment_connections` | One workspace and mode | Read every column but the sealed secret. Update `last_event_at` only. Connect and disconnect through a door that checks who asks. |
| `payment_events` | One workspace and mode | Read, insert. |
| `money_explanations` | One workspace and mode | Read, insert. |

It has no privileges at all on `workspaces`, `api_keys`, `sessions`, `rate_buckets`. It cannot list keys or sessions, even hashed, and cannot read another key's rate counters.

## The narrow doors

A few things must happen before a workspace is known, or across workspaces. Each is one `SECURITY DEFINER` function with a pinned `search_path`, doing one narrow thing:

| Function | Does | Returns |
| --- | --- | --- |
| `warg_authenticate(hash)` | Finds a key by its hash, if not revoked or past its overlap. | That key's id, workspace, mode and scopes. |
| `warg_list_keys(hash)` | Lists keys in the calling key's workspace and mode. Needs `keys:write`. | Ids, hints and dates. Never a key or a hash. |
| `warg_rotate_key(hash, ...)` | Replaces a key in the calling key's workspace and mode. Needs `keys:write`. | The new key's details. |
| `warg_revoke_key(hash, id)` | Stops a key in the calling key's workspace and mode. Needs `keys:write`. | Its id, hint and when it stopped. |
| `warg_record_chains()` | Lists each record chain, across workspaces, for the export. | Ids and head positions only. |
| `warg_session(hash)` | Finds a session by its hash, if live. | That session's person and workspace. |
| `warg_end_session(hash)` | Revokes a session, given its token's hash. | Nothing. |
| `warg_rate_hit(key, bucket)` | Counts one request in the current second. | The count. |
| `warg_due_timeouts(batch)` | Lists actions past their timeout, across workspaces. | Ids only. The work runs per workspace. |
| `warg_add_lead(...)` | Saves a contact form. The login can add a lead, never read one. | Nothing. |

## Test and live

Modes share configuration and separate activity. A `wk_test_` key sees the same agents, policies and people, so a test exercises your real setup. Actions, decisions, questions, idempotency keys and the record are filtered by mode too, by the same policies, and each mode has its own hash chain. A test key cannot read a live action, and a test event can never appear in a live chain.

## Two logins, in production

The login the server runs under has no rights beyond `warg_app`, and it can never read or change keys, sessions or leads directly. Row level security is what contains a query that forgets its filter. It would not contain arbitrary injected SQL, which could call `set_config` and name another workspace, so injection is kept out at the source: every query is parameterized. Migrations and administration, such as creating a workspace or a key, use a separate owner login that the API never holds.

The owner role is not subject to these policies, because the tables do not use `FORCE ROW LEVEL SECURITY`. That is what lets administration work, and it is why that login stays out of the request path.
