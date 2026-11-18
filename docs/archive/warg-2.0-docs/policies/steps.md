# Steps and outcomes

Conditions, outcomes and order: how a policy decides.

## Conditions

| Field | Compares | Example |
| --- | --- | --- |
| Amount | Money | Amount is over $500.00 |
| Discount | Percent | Discount is over 20% |
| Audience | Number | Audience is over 50,000 |
| Customer tenure | Years | Customer tenure is under 1 year |
| System | Text | System contains payroll |
| Message | Text | Message does not contain 30-day return terms |

A step with several conditions matches only when all of them hold.

## Outcomes

- **Approve**: runs within the agent's limits.
- **Send to a person**: to a role or a person.
- **Approve a safer version**: such as store credit instead of cash.
- **Block**: never runs; the agent is told why.

## Order and tiers

The first step that matches decides. Put blocks first, then narrower steps above broader ones. Drag steps to reorder them.

## Warnings

Warg warns when a step can never run because an earlier one always catches it, and when two steps can both match with different outcomes.

## How a policy is evaluated

Steps run top to bottom. A step's conditions must all hold, and the first step where they do gives the policy's answer. A step with no conditions always matches, so it belongs last. If no step matches, the policy approves.

| Outcome in the editor | Answer from the API |
| --- | --- |
| Approve | `approve`, then limits apply |
| Approve a safer version | `safer`, with the text in `instead` |
| Send to a person | `send_to_person`, to the step's target if it can decide |
| Flag | `send_to_person` |
| Block | `block` |

## A worked example

A policy

```
Refunds over limit, version 4

  Step 1  If amount is over $5,000             Block
  Step 2  If amount is over $500
          and customer tenure is under 1 year  Send to Support leads
  Step 3  If amount is over $500               Approve a safer version: store credit
```

| Request | What happens | Answer |
| --- | --- | --- |
| $6,000.00 | Step 1 matches. | `block` |
| $600.00, tenure 0.5 | Step 1 is ruled out. Step 2 matches. | `send_to_person` |
| $600.00, tenure 3 | Steps 1 and 2 are ruled out. Step 3 matches. | `safer` |
| $600.00, tenure not sent | Step 1 is ruled out. Step 2 might match, and Warg cannot tell. | `send_to_person`: tenure is a missing fact |
| $100.00, tenure not sent | Step 2's amount condition rules it out, so tenure never matters. Step 3 likewise. | `approve` |

The last two rows are the important pair. A missing fact sends an action to a person only when it could change the answer.

## Several policies

Each policy applying to an action runs separately. The strictest answer stands: `block`, then `send_to_person`, then `safer`, then `approve`. The decision records every reason in `why`, and the version and step of the policy that gave the answer.

Conditions, operators and the facts your agent needs to send are listed in [the decision engine](https://trywarg.com/docs/architecture/decision-engine#conditions).
