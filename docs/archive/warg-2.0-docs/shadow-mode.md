# Shadow mode

Run Warg's policies over your agents' real actions without holding anything, and read what it would have decided.

In shadow, every action runs as it does today. Warg records what it would have decided, so you can judge your policies and limits on your own data before turning them on.

Two names, two things. **Shadow** is the free plan and the way every workspace starts. **Watch only** is the switch that puts one agent, or the whole workspace, in shadow. To see what your rules would have done before you connected anything, use **Replay**, below.

- **Watch only** is a setting for the whole workspace or for each agent.
- The **shadow report** shows, for any period, what Warg would have decided automatically, sent to people or blocked, and the money that would have waited, agent by agent.
- Export the report as a PDF to share it.

## What Watch only does, precisely

Watch only is applied last, after the real answer has been worked out. Every policy runs and every limit applies, so what you read in the report is what would really have happened. Then the answer returned to the agent is replaced with `approve`.

A check in Watch only

```
{
  "outcome": "approve",
  "reason": "This agent is in Watch only, so Warg records and does not hold.",
  "watch_only": true,
  "would_have": {
    "outcome": "send_to_person",
    "reason": "Over the $500.00 limit.",
    "to": "Daniel Okafor"
  }
}
```

- **Nothing waits.** No person is asked and no queue item appears, even where `would_have` names someone.
- **It is on the record.** The decision is stored with `watch_only` true and `would_have` in full, in the same hash chain as everything else.
- **Your code does not change.** An agent written for real answers gets `approve` and carries on, so turning Watch only off is a setting and not a deploy.
- **A paused agent is still reported as blocked** in `would_have`, and still goes ahead while Watch only is on. Watch only never stops anything.

## Turning it on from code

Needs a key with agents:write

```
await warg.agents.update("agt_support", { watch_only: false });
```

## Two ways to see it

|  | Watch only | Replay |
| --- | --- | --- |
| Looks | Forward, from when you turn it on | Back, over actions that already happened |
| Answers | Recorded at the moment of each action | Worked out now, with today's rules |
| Touches your agents | Yes: their actions run through Warg, and all go ahead | No: nothing runs, and nothing changes |
| Best for | Proving Warg in place before it decides | Seeing the effect of your rules in minutes |

On a real workspace, both are on the **Shadow report** page. A later policy change never rewrites Watch only's answers, and each replay stays as it was run.

## Replay your history

1. **Choose what to replay** **Replay your record** uses the actions already in Warg, up to the last 90 days. **Upload history** takes a file of what your agents did before Warg.
2. **Check the file** Warg reads it in your browser first and names each line it cannot use, by the line number you see in your spreadsheet, before anything is sent.
3. **Read the report** The same figures as Watch only, and the largest actions a person would have seen first, with why.

## The file

| Column | Needed | What it holds |
| --- | --- | --- |
| `occurred_at` | Yes | When it happened: a date, or a date and time. |
| `agent` | Yes | The agent's id or name, as it is in Warg. |
| `action` | Yes | An action type, by id or label, such as `refund` or `Store credit`. |
| `amount` | For money | In dollars. `$1,200.50` and `1200.50` both work. |
| `customer` | No | Their id. |
| Anything else | No | A fact your policies use, such as `customer_tenure_years`, under that name. |

One replay holds up to 5,000 actions, so split a longer history into several. A template is in the upload dialog.

## What a replay does and does not do

- **It uses the engine that answers real checks,** with today's limits, policies and people, so a step that needs a fact you did not send goes to a person, as it would live.
- **It creates no actions and no decisions,** and only the fact that it ran goes on the record: who, how many actions, and which policy versions.
- **It keeps the answer, not your facts.** The facts in extra columns decide each action and are then dropped. The customer id, amount and time stay so the report can show them.
- **It treats a paused agent as deciding,** because it asks what your rules say, not what happened that day.

> A replay is a good estimate, not a certainty. Agents might have proposed different things under these rules, and it cannot see actions that were never written down.

Connecting a vendor so Warg can fetch history for you is planned. Until then, export it from your vendor and upload it.
