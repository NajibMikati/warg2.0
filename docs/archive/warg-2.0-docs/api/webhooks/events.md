# Event types

Every event Warg can send.

| Type | Sent when |
| --- | --- |
| `action.waiting` | An action went to a person. |
| `decision.made` | A person or a policy decided an action. |
| `reconciliation.exception` | A money check did not match. |
| `commitment.overdue` | A promise to a customer passed its date. |
| `limit.suggested` | Warg suggested a higher limit. |
| `agent.model_changed` | An agent reported a new model; its limits tightened. |
| `report.signed` | A month's report was signed off. |
