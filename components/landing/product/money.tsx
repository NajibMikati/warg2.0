import type { Reconciliation } from "@/lib/types";
import { Section, Shot } from "./kit";

const CHECKS: { id: Reconciliation["check"]; name: string; line: string }[] = [
  { id: "matched", name: "Matches", line: "Amount, recipient and approval agree with what ran." },
  { id: "amount_differs", name: "Amount differs", line: "The system moved a different amount than was approved." },
  { id: "recipient_differs", name: "Recipient differs", line: "The money went to someone else." },
  { id: "no_valid_approval", name: "No valid approval", line: "Money moved with no decision behind it." },
  { id: "executed_twice", name: "Executed twice", line: "One approval, two payments." },
];

/** What every payment is checked for. */
function Checks() {
  return (
    <ul className="pp-checks">
      {CHECKS.map((c) => (
        <li key={c.id} className="pp-checks__row" data-ok={c.id === "matched" || undefined}>
          <span className="pp-checks__tag">{c.id === "matched" ? "Passes" : "Exception"}</span>
          <span>
            <span className="block text-[17px] text-ink">{c.name}</span>
            <span className="block text-[15px] text-ink-secondary">{c.line}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function MoneySections() {
  return (
    <>
      <Section id="catch" title="See exactly what went wrong." sub="What was approved, what really ran, and who is fixing it.">
        <Shot wide src="/audits" tour="assign" person="jonah" poster="w-audits" tone="ink" label="A refund the payment system paid at a different amount than Warg approved, opened in Warg's money checks and assigned to a person." />
      </Section>
      <Section id="checks" title="Five checks on every payment.">
        <Checks />
      </Section>
    </>
  );
}
