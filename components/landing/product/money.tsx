import { auditSummary, currentPeriod, listReconciliations, valueReport } from "@/lib/data";
import { formatCount, formatMoney, formatMoneyShort, formatPeriod } from "@/lib/format";
import type { Reconciliation } from "@/lib/types";
import { Figures, Section, Shot, VendorMark } from "./kit";

/**
 * A refund paid at a different amount than the one approved, opened in the app's own money check and given to
 * someone to fix. The refund that ran twice is the story at the top of the page; this is the next exception.
 */
function TheCatch() {
  const r = listReconciliations({ period: currentPeriod() }).find((x) => x.check === "amount_differs")!;
  return (
    <div className="pp-split">
      <Shot src="/audits" tour="assign" poster="money" tone="ink" label="A refund Stripe paid at a different amount than Warg approved, opened in Warg's money checks and assigned to Daniel Okafor." />
      <div className="pp-steps">
        <p className="pp-step">
          <b>Warg approved {formatMoney(r.wargAmount)} to {r.wargRecipient}.</b> {r.system} paid {formatMoney(r.systemAmount ?? 0)}.
        </p>
        <p className="pp-step">
          <b>It showed up the day it happened</b>, as an exception on the month&apos;s report, not in a spreadsheet weeks later.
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

/** What every payment is checked for, with this month's count of each. */
function Checks() {
  const period = currentPeriod();
  const recs = listReconciliations({ period });
  return (
    <ul className="pp-checks">
      {CHECKS.map((c) => {
        const n = recs.filter((r) => r.check === c.id).length;
        return (
          <li key={c.id} className="pp-checks__row" data-ok={c.id === "matched" || undefined}>
            <span className="pp-checks__n tabular">{formatCount(n)}</span>
            <span>
              <span className="block text-[17px] text-ink">{c.name}</span>
              <span className="block text-[15px] text-ink-secondary">{c.line}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** The systems money is matched against, with this month's count for each. */
function Systems() {
  const recs = listReconciliations({ period: currentPeriod() });
  const systems: { id: string; name: string }[] = [
    { id: "stripe", name: "Stripe" },
    { id: "shopify", name: "Shopify" },
    { id: "netsuite", name: "NetSuite" },
    { id: "bank", name: "Bank" },
  ];
  return (
    <ul className="pp-vendors pp-vendors--four">
      {systems.map((s) => {
        const n = recs.filter((r) => r.system === s.name).length;
        return (
          <li key={s.id} className="pp-vendors__tile">
            <VendorMark id={s.id} name={s.name === "Bank" ? "Your bank" : s.name} />
            <span className="pp-vendors__state" data-on={n > 0 || undefined}>
              {n > 0 ? `${formatCount(n)} payments checked this month` : "Supported"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function MoneySections() {
  const period = currentPeriod();
  const s = auditSummary(period);
  const v = valueReport();
  return (
    <>
      <Section id="catch" title="Paid, but not what was approved." sub="What Warg approved, beside what the payment system really did, and who is fixing it.">
        <TheCatch />
      </Section>
      <Section id="checks" title={`Five checks on every payment.`} sub={`Every money action in ${formatPeriod(period)}, and what each check found.`}>
        <Checks />
      </Section>
      <Section id="systems" title="Matched where the money moved." sub="Warg reads the systems your agents pay through. It never moves money itself.">
        <Systems />
        <div className="mt-14">
          <Figures
            items={[
              { value: formatMoneyShort(s.money.moved), label: `moved by agents in ${formatPeriod(period)}` },
              { value: formatCount(s.money.actions), label: "money actions" },
              { value: formatCount(s.money.exceptions), label: "exceptions caught" },
              { value: formatMoneyShort(v.since.moneyMatched), label: "matched since joining" },
            ]}
          />
        </div>
      </Section>
    </>
  );
}
