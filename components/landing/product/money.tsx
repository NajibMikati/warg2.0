import type { Reconciliation } from "@/lib/types";
import { Section, Shot, VendorMark } from "./kit";

/** A refund paid at a different amount than the one approved, opened in the app's own money check and assigned. */
function TheCatch() {
  return (
    <div className="pp-split">
      <Shot src="/audits" tour="assign" person="jonah" poster="money" tone="ink" label="A refund the payment system paid at a different amount than Warg approved, opened in Warg's money checks and assigned to a person." />
      <div className="pp-steps">
        <p className="pp-step">
          <b>What Warg approved,</b> beside what the payment system really paid: amount, recipient and approval, line by line.
        </p>
        <p className="pp-step">
          <b>It shows up the day it happens</b>, as an exception on the month&apos;s report, not in a spreadsheet weeks later.
        </p>
        <p className="pp-step">
          <b>Someone owns it until it is closed:</b> assigned to a person, or explained with a reason that stays on the record.
        </p>
      </div>
    </div>
  );
}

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

/** The systems money is matched against. */
function Systems() {
  const systems: { id: string; name: string }[] = [
    { id: "stripe", name: "Stripe" },
    { id: "shopify", name: "Shopify" },
    { id: "netsuite", name: "NetSuite" },
    { id: "bank", name: "Your bank" },
  ];
  return (
    <ul className="pp-vendors pp-vendors--four">
      {systems.map((s) => (
        <li key={s.id} className="pp-vendors__tile">
          <VendorMark id={s.id} name={s.name} />
        </li>
      ))}
    </ul>
  );
}

export function MoneySections() {
  return (
    <>
      <Section id="catch" title="Paid, but not what was approved." sub="What Warg approved, beside what the payment system really did, and who is fixing it.">
        <TheCatch />
      </Section>
      <Section id="checks" title="Five checks on every payment." sub="Every money action your agents take is checked against what the payment system did.">
        <Checks />
      </Section>
      <Section id="systems" title="Matched where the money moved." sub="Warg reads the systems your agents pay through. It never moves money itself.">
        <Systems />
      </Section>
    </>
  );
}
