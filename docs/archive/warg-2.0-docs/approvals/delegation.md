# Delegation

Hand your approvals to someone else while you are away.

## Delegating

In **Settings**, **Delegation**, choose a person and the dates. Actions that would reach you reach them instead.

## What the delegate can approve

Up to the lower of your authority and theirs. Anything above that climbs the chain as usual.

## Ending a delegation

It ends on the date you set, or when you end it. Decisions made during it record both names.

## Exactly how delegation works

- **The delegate stands in your place in the chain,** for what would have reached you.
- **They may decide up to the lower of your authority and theirs.** Handing over cannot raise anyone's power. Above that, the action skips your place and climbs the chain.
- **It applies to new actions.** It is checked when an action is routed, so an action already assigned to you stays with you.
- **Both names are recorded.** A decision made this way has `decided_by.on_behalf_of`, so the record shows who decided and whose place they stood in.
- **It ends by itself** at the time you set, with nothing to run. Ending it early and setting it are both events on the record.

A session, not an API key

```
curl -X PUT https://api.trywarg.com/v1/me/delegation \
  -H "Authorization: Bearer $WARG_SESSION" \
  -H "Content-Type: application/json" \
  -d '{"to":"usr_daniel","until":"2026-11-09T09:00:00Z"}'
```
