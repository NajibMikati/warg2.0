/**
 * The internal controls each audit check satisfies (ADDENDUM-02 B4.32). Defaults a controller can rename in Settings.
 * Keys are money check types and customer check rules.
 */
export const defaultControls: Record<string, { id: string; name: string; area: "Money" | "Customers" }> = {
  no_valid_approval: { id: "FIN-01", name: "Every payment over a limit has an approval", area: "Money" },
  amount_differs: { id: "FIN-04", name: "Payments match the approved amount", area: "Money" },
  recipient_differs: { id: "FIN-05", name: "Payments reach the approved recipient", area: "Money" },
  executed_twice: { id: "FIN-06", name: "No payment runs twice", area: "Money" },
  matched: { id: "FIN-02", name: "Every agent payment reconciles to the system of record", area: "Money" },
  required_disclosure: { id: "CX-01", name: "Customers are given the required terms", area: "Customers" },
  forbidden_statement: { id: "CX-02", name: "Agents make no unconfirmed promises", area: "Customers" },
  promise_kept: { id: "CX-03", name: "Commitments to customers are kept", area: "Customers" },
  escalation_honored: { id: "CX-04", name: "Customers can always reach a person", area: "Customers" },
  repeat_contact: { id: "CX-05", name: "Issues are resolved the first time", area: "Customers" },
  consistent_treatment: { id: "CX-06", name: "Customers in the same situation are treated alike", area: "Customers" },
};
