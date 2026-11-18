# Versions

Every version of a policy, and what changed.

## Publishing

Publishing turns the draft into a new version. New actions use it immediately.

## Re-checking waiting actions

A new version applies to new actions right away. Re-checking the actions already waiting when you publish is planned, so today they keep the answer they were given.

## Comparing versions

The **Versions** tab lists every version with who published it, when, and a summary. Open two to see the sentence change word by word.

## What a version guarantees

- **Versions are append-only.** The database refuses to change or delete one, so version 3 means the same thing forever.
- **The highest version is in force,** and is read inside each check's transaction.
- **Every decision names its version and step,** in `policy`, `policy_version` and `policy_step`. A question about why something was allowed in March has an exact answer, even if the policy has since changed.
- **Publishing is an event** on the record, `policy.published`.

## Who may publish

Publishing decides what agents may do alone, so it needs your approval authority to cover every kind of action in the policy. The database checks this, and a key can never publish. Each version goes on the record with who published it.

> Unpublished changes stay in your browser tab until you publish. Saved drafts and customer checks are not connected yet.
