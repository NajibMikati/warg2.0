# Data retention

How long Warg keeps each kind of record.

## Retention periods

Decisions and record events are kept for the life of the workspace, and the database refuses to change or delete them. Setting a shorter period for other kinds of data is planned.

## Deletion requests

How Warg removes a customer's personal data without breaking the record is still being designed. [Talk to us](/contact?source=security) before sending personal data you may need to delete.

## Why decisions are not deleted

The record is append only, and each event's hash covers the one before it, so deleting an event would break the chain for everything after it.

> Retention periods and clearing personal data are not built yet. Until they are, treat what your agents send in `metadata` as kept for good, and do not send anything you would need to delete.

## Keeping your own copy

Export the record on a schedule and keep it outside Warg. That copy is what lets you show later that nothing was removed. See [what the chain does not prove](https://trywarg.com/docs/api/record).
