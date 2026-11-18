# Activity log

Every change people make to Warg itself.

## What is logged

Policy publishes, limit changes, authority changes, connections, sign-offs and settings, with who, when, before and after, and from where.

## Exporting

**Export** in **Settings**, **Activity** downloads the log as a CSV.

## How it differs from the record

|  | The record | The activity log |
| --- | --- | --- |
| Covers | What agents did and how each was decided | What people changed in Warg |
| For example | A refund, approved by Maya | Maya's authority raised, by Priya |
| Where | [The record](https://trywarg.com/docs/api/record), hash chained | **Settings**, **Activity** |

## Reading an entry

Each entry has who made the change, or Warg itself for an automatic one such as a limit tightened after a model change. It also has the time, the kind of change, what it applied to, the value before and after, and where it was made from. Filter by kind to answer one question, such as every limit changed this quarter.

## What is logged

- Policies published and limits changed.
- Agents connected, paused and resumed, with the reasons.
- Watch only turned on or off.
- Members invited, and roles and authority changed.
- Delegations set and ended.
- Periods signed off, and auditor links created and revoked.
- Control ids renamed.
