# How Warg works

An action, a policy, a limit, a person if needed, and a record afterwards: the path every agent action takes through Warg.

Every action an agent proposes takes the same path.

1. **The agent proposes** The agent tells Warg what it wants to do: who it is, the kind of action, the amount and the customer.
2. **Policies decide** Warg runs the action through the policies that apply to that agent and that kind of action. The first step that matches decides: approve, send to a person, approve a safer version, or block.
3. **Limits apply** Under the agent's limit for that action, an approved action runs on its own. Over it, the action goes to a person.
4. **A person decides** The action reaches the first person whose approval authority covers it, with the case: why it needs a person, what happens if it is approved, and similar past decisions.
5. **The record keeps it** The decision, who made it and why, the policy version in force and what the payment system really did, all land on one record. Each record has a hash, so a later change shows, and you can [check that yourself](https://trywarg.com/docs/api/record).

> When Warg cannot be sure, it never approves. An action no rule covers, or a policy step depending on a fact Warg was not given, goes to a person. If no one has the authority to decide, the action is blocked.

## The words Warg uses

| Word | Meaning |
| --- | --- |
| Action | One thing an agent proposes to do: a refund, a discount, a promise, an access grant. |
| Decision | The answer to an action, with who or what decided it and why. |
| Limit | The amount under which an agent may act on its own, per kind of action. |
| Approval authority | The most a person may approve, per kind of action. |
| Watch only | Warg records what it would decide and lets every action through. |

## Under the hood

- [The life of a check](https://trywarg.com/docs/architecture/check-lifecycle): Every step of the request, and where the transaction starts and ends.
- [The decision engine](https://trywarg.com/docs/architecture/decision-engine): The exact rules, as a table that a test runs.
- [The record](https://trywarg.com/docs/architecture/record): The hash chain, byte for byte, and how to check it yourself.
