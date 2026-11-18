# Keys and sessions

The two kinds of caller, how each credential is made and stored, and the separation that keeps an agent from approving its own actions.

Warg has two kinds of caller, and they can do different things by design. An agent uses an API key. A person uses a session. There is no key that can do what a person does.

|  | API key | Session |
| --- | --- | --- |
| Form | `wk_live_` or `wk_test_`, then 32 alphanumerics | `ws_`, then 32 alphanumerics |
| Randomness | About 190 bits | About 190 bits |
| Stored as | SHA-256 only | SHA-256 only |
| Sent as | `Authorization: Bearer` | `HttpOnly` cookie, or `Authorization: Bearer` |
| Lifetime | Until revoked | 12 hours, or until signed out |
| Can propose actions | With `checks:write` | No |
| Can decide actions | Never | Within that person's authority |

## How a credential is made

Characters come from `crypto.randomBytes` by rejection sampling: bytes of 248 and above are discarded before taking the remainder modulo 62, so every character is exactly equally likely. A plain modulo would favour the first few letters of the alphabet.

## Why SHA-256, and not a password hash

Password hashes such as bcrypt or Argon2 are slow on purpose, because passwords have little entropy and an attacker with the hash can guess them. These credentials have about 190 bits of randomness, which no amount of guessing covers, so a slow hash would add latency to every check and no safety. A fast hash still means a copy of Warg's database does not contain a single working key.

It also removes timing as a concern: lookup is by hash, so a timing difference in the comparison could reveal only something about a hash the attacker can compute anyway.

## Scopes

| Scope | Allows | Held by |
| --- | --- | --- |
| `checks:write` | Create checks. Read and answer questions. | Keys |
| `records:read` | Read actions, decisions, agents and the record. | Keys, sessions |
| `agents:write` | Change limits, Watch only and status. | Keys |
| `keys:write` | List, rotate and revoke keys in its own workspace and mode. | Keys created with it |
| `people:decide` | Decide, undo, ask, delegate. | Sessions only |

An agent's key should hold only `checks:write`, plus `records:read` if it uses `waitForDecision`. A key holding only `checks:write` that leaks can propose actions, each of which still goes through every policy and limit. It cannot read your record or raise a limit.

## Sessions in the browser

- **The session cookie is `HttpOnly`,** so a script on the page cannot read it, and `SameSite=Lax` and `Secure`. A second, non-secret cookie tells the page to expect one.
- **Cross-site requests are refused.** A browser attaches cookies to requests other sites trigger, so anything that changes data with a cookie must carry an `Origin` matching the host.
- **Signing out ends the session on the server,** so a copied cookie stops working too.

## Rate limits

Counted in Postgres, per credential, bucket and second, using an atomic upsert, so the limit holds across any number of server instances. Requests refused for a bad key do not count, and so cannot be used to lock out a real key. Old counters are cleared probabilistically as requests arrive, so no scheduled job is needed.
