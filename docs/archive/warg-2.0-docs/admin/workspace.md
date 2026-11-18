# Workspace

Name, timezone, currency and approval timeouts.

## General settings

Workspace name, timezone and currency apply to every screen, report and export.

## Approval timeouts

How long an action waits for a person before it moves on, from one hour to a day.

## The fields

| Setting | Affects |
| --- | --- |
| Workspace name | Shown across the app and on reports. |
| Company website | Shown on audit reports. |
| Currency | How money is displayed. |
| Approval timeout | 1, 4 or 24 hours. The default is 4 hours. |
| Watch only | Whether Warg records its decisions while letting everything through. New workspaces start with it on. |

> On real data, the workspace name is read-only for now, and changing the timeout needs someone with no limit on at least one kind of action.

## Choosing a timeout

A short timeout keeps agents and customers from waiting, but rejects more. Silence never approves: when the timeout passes, the action goes once to the next person in the chain, and is rejected if they do not decide either. Choose a time your approvers can actually meet, including nights and weekends. See [when nobody decides](https://trywarg.com/docs/api/approvals).
