# Data model

The tables behind Warg, how they relate, and the indexes that keep the hot paths fast.

Every tenant table's primary key starts with `workspace_id`, and foreign keys include it. A row cannot reference a row in another workspace, by construction, whatever row level security is doing.

## Configuration

| Table | Holds | Notes |
| --- | --- | --- |
| `workspaces` | Name and id | Not visible to the request role. |
| `people` | Name, email, groups, chain position, delegation | A null `chain_position` means not in the chain. |
| `authority` | The most one person may approve, per action type | A null `max_amount` means no limit. No row means no authority. |
| `agents` | Vendor, model, status, Watch only, limits | `limits` is `jsonb`, keyed by action type, in the action's measure. |
| `policies` | Name, type, action types, agents | Empty `agent_ids` means every agent. |
| `policy_versions` | The steps, the sentence, who published it | Append only. The latest version is the one in force. |
| `workspace_settings` | `approval_timeout_minutes` | Constrained to 60 through 1,440. |

## Activity

| Table | Holds | Notes |
| --- | --- | --- |
| `actions` | What was proposed, its status, who it is with, when it times out | `amount` is `bigint` cents, with a `CHECK` that it is positive. `decision_id` says which decision stands. |
| `decisions` | Outcome, who decided, why, policy version, `final_at`, the event hash | Append only. An action can have several if decisions were undone. |
| `decision_undos` | Who took back which decision, and when | Append only. |
| `questions` | A person's question and the agent's answer | The answer is set once. |
| `record_events` | The chain | Append only. Primary key `(workspace_id, mode, seq)`. |
| `idempotency_keys` | The key, the request's hash, the stored response | Rows older than 24 hours are replaced on next use. |

## Credentials and counters

| Table | Holds | Notes |
| --- | --- | --- |
| `api_keys` | Hash, hint, scopes, mode, revocation | The hint is the last four characters, for telling keys apart. |
| `sessions` | Hash, person, mode, expiry, revocation | Reached only through narrow functions. |
| `rate_buckets` | Count per credential, bucket and second | Cleared as it goes. |

## Indexes

| Index | Serves |
| --- | --- |
| `actions_list (workspace_id, mode, id DESC)` | Listing actions, newest first. Ids sort by time, so this is the time order. |
| `actions_due (timeout_at) WHERE status = 'waiting'` | The sweep. Partial, so it stays as small as the number of waiting actions, however long the history grows. |
| `decisions_list (workspace_id, mode, id DESC)` | Listing decisions. |
| `decisions_by_action (workspace_id, action_id)` | An action's decisions. |
| `record_events_by_subject (workspace_id, mode, subject)` | Everything the record holds about one thing. |
| `questions_open (workspace_id, mode, id) WHERE answer IS NULL` | An agent polling for open questions. |

## Money

Amounts are integers of cents in the API and `bigint` in the database, never floating point. Policies state money in dollars because people write them, and the engine converts at the boundary, in one place.

## Migrations

Each file in `server/db/migrations` runs once, in name order, in its own transaction, and `schema_migrations` notes that it ran. A migration that fails leaves nothing behind.
