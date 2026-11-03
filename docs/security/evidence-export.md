# Scheduled export of the record to S3 Object Lock

A design. No cloud resources exist, and nothing calls this on a schedule yet. The code behind the interface is
`server/evidence-export.ts`, tested in `tests/evidence-export.test.ts` with an archive in memory.

## Why

The hash chain shows that history was changed, but only to someone holding an earlier hash. Triggers stop the app and the
owner in normal use, but the owner can disable a trigger and rewrite a chain from the changed event on, and the chain would
verify. A copy the database's owner cannot reach is what makes that visible.

## The one interface

```ts
export interface EvidenceArchive {
  head(chain: Chain): Promise<ArchivedHead | null>;
  put(batch: EvidenceBatch): Promise<"written" | "exists">;
}
```

The export knows nothing else about S3, so another store, or a customer's own bucket, is another implementation.

## What a run does

For each chain from `warg_record_chains()`, on its own:

1. Ask the archive for its head: read from the archive and not from Warg's database, so the database cannot talk the
   export out of noticing.
2. Check that the database's event at that position has the same hash. If not, or if it is gone, stop this chain and report
   a mismatch. This is the alarm the whole design exists for.
3. Read up to 1,000 newer events as `warg_app`, inside `asCaller`, and check they follow from the head. If not, report a
   mismatch and archive nothing.
4. Write them as one object, one event per line, in the shape the docs' verifier reads.

A mismatch in one chain does not stop the others.

## The S3 implementation still to write

- **Object:** `record/v1/<workspace>/<mode>/<first seq>-<last seq>.ndjson`, zero padded so names sort.
- **`put`:** `PutObject` with `If-None-Match: *`, `ChecksumSHA256`, `ObjectLockMode`, `ObjectLockRetainUntilDate` and the
  head hash as `x-amz-meta-warg-head-hash`. A `412` is `"exists"`.
- **`head`:** `ListObjectsV2` on the chain's prefix, take the last key, read the sequence from its name and the hash from
  its metadata. Two runs can overlap and write overlapping objects; that is harmless, and the highest last sequence wins.
- **Bucket:** Object Lock can only be turned on when a bucket is created, and needs versioning. Put it in a separate AWS
  account, so a compromise of Warg's own account is not enough to reach it.
- **The writer's rights:** `s3:PutObject`, `s3:PutObjectRetention`, `s3:ListBucket`, `s3:GetObject` on that bucket and no
  delete. Prefer short-lived credentials over a stored key.
- **Schedule:** an authenticated route like `/internal/sweep`, called by the same scheduler. It runs as `warg_api`, which
  already has every right the export needs (tested). A run can stop at any point and the next continues from the archive.
- **Alerting:** a mismatch must page someone. This depends on what you choose for alerts; Sentry is one option.

## Decisions for you

1. **Governance or Compliance mode.** Under Compliance, nobody at all can shorten retention or delete an object until it
   expires, including AWS account root. Under Governance, a specially permitted login can. Compliance is the stronger
   promise to an auditor, and it cannot be undone if you write something by mistake.
2. **How long to retain.** No number is in the code or the docs. It may be set by what customers' regulators ask for.
3. **How often to export.** Everything since the last export can still be rewritten unseen, so this interval is the size of
   the gap you would promise. Hourly seems a reasonable start.
4. **Whether test chains are exported.** `exportAll` copies both modes. Live only is one line and saves storage.
5. **Personal data and erasure.** The record holds what agents send in `customer` and `metadata`, and an object under lock
   cannot be changed. A privacy request to erase cannot be met inside the retention period. This needs legal advice before
   you set retention, and it affects the privacy policy and DPA drafts. One way out to consider: keep personal data outside
   the hashed payload, and record only a reference. That is a change to the record's format.
6. **Encrypting with a key you control.** SSE-KMS or the bucket default. This depends on the KMS decision above.
