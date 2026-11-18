# Ask the agent

Ask the agent a question from an approval, and decide with its answer on the case.

Sometimes the case is missing one fact. **Ask** sends the agent a question from the approval, such as "Can the supplier split this into two orders?"

## How the answer is recorded

The agent's answer appears in the case above the decision buttons and stays on the record with the decision, so anyone reviewing it later sees what you knew.

## How your agent receives a question

Questions are polled, with the agent's own key, which needs only `checks:write`. A person's question does not stop the clock: they can still decide without an answer, and the action can still time out.

Answering open questions

```
const { data } = await warg.questions.open({ agent: "agt_procurement" });

for (const q of data) {
  const answer = await model.answer(q.question, await contextFor(q.action));
  await warg.questions.answer(q.id, answer);
}
```

- **An answer can be given once.** A second gets `409 already_decided`, so what the person read cannot be changed afterwards.
- **Questions close with the action.** Asking about an action no longer waiting is refused.
- **Both sides are on the record,** as `question.asked` and `question.answered`, so a reviewer later sees what was known when it was decided.
- **Limits:** a question is up to 1,000 characters, and an answer up to 4,000.
