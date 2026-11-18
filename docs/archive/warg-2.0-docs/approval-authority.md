# Approval authority

Who may approve which kinds of actions, up to how much, and where an action goes when it is above someone's authority.

In **Settings**, **Approval authority**, each person has the kinds of actions they may approve and the most they may approve. An action goes to the first person in the chain whose authority covers it.

> If an action is above everyone's authority, it does not go ahead: it is blocked, with the reason that no one here can approve it. Raise someone's authority if it should be possible. No one can approve beyond what they are allowed.

## Exactly how authority works

| Their authority for this action type | Can approve | Can reject |
| --- | --- | --- |
| No entry | Nothing | Nothing |
| A maximum of $2,000.00 | Up to and including $2,000.00 | Anything of this type |
| No maximum | Anything of this type | Anything of this type |

- **A change is judged at the changed amount.** Someone with a $2,000.00 maximum can approve a $5,000.00 request changed down to $2,000.00, and cannot approve one changed down to $2,000.01.
- **Anyone with the authority may decide,** not only the person it was assigned to. Assignment is who is asked.
- **The server checks,** on every decision. A dashboard that showed a button by mistake could not make it work.

## Who gets asked

The chain is everyone with a place in it, lowest position first. An action goes to the first person whose authority covers it at this size. A policy step can name a person or a group: the first able person matching it gets the action, and if nobody matching is able, it falls back to the first able person in the chain.

> If nobody's authority covers an action, it is blocked with the reason `No one here can approve this.` It does not wait in a queue nobody can clear. Give someone authority above your largest expected action, or that action type will be blocked rather than reviewed.

## Who may change it

Nobody can change their own authority, not even someone with no limit. You can give or take away only what you could approve yourself, for that kind of action and up to that amount. The database applies this rule, and every change goes on the record with who made it, before and after.
