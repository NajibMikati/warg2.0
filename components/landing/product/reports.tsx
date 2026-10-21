import { getUser, listAuditPeriods } from "@/lib/data";
import { formatCount, formatLongDate, formatMoney, formatPeriod, formatTime } from "@/lib/format";
import { Panel } from "../motion/panel";
import { AppWindow, Section } from "./kit";

/** September's report as a document: the totals, then who prepared it, who signed it, and the hash that locks it. */
function Document() {
  const p = listAuditPeriods().find((x) => x.signedOff)!;
  const s = p.signedOff!;
  const rows: [string, string][] = [
    ["Money moved by agents", formatMoney(p.moneyMoved)],
    ["Money actions", formatCount(p.moneyActions)],
    ["Customer actions checked", formatCount(p.customerActionsChecked)],
    ["Items resolved", formatCount(p.resolvedItems)],
    ["Items open", formatCount(p.openItems)],
  ];
  return (
    <div className="pp-split">
      <Panel tone="sage" className="pp-stage pp-stage--tall">
        <article className="pp-paper" aria-label={`Audit report, ${formatPeriod(p.period)}`}>
          <p className="text-[12px] uppercase tracking-[0.08em] text-ink-tertiary">Fieldstone · Audit report</p>
          <h3 className="mt-2 text-[26px] leading-tight text-ink">{formatPeriod(p.period)}</h3>
          <dl className="pp-paper__rows">
            {rows.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd className="tabular">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="pp-paper__sign">
            <p>
              Prepared by <b>{getUser(s.preparedBy!)?.name}</b>, {formatLongDate(s.preparedAt!)} at {formatTime(s.preparedAt!)}.
            </p>
            <p>
              Signed off by <b>{getUser(s.by)?.name}</b>, {formatLongDate(s.at)} at {formatTime(s.at)}.
            </p>
            <p className="pp-paper__hash">{s.hash}</p>
          </div>
        </article>
      </Panel>
      <div className="pp-steps">
        <p className="pp-step">
          <b>Written as the month happens.</b> Every money check, customer check and decision lands in the report the day it is made.
        </p>
        <p className="pp-step">
          <b>Two people close it.</b> {getUser(s.preparedBy!)?.name} prepared {formatPeriod(p.period)}; {getUser(s.by)?.name} signed it. The person who prepares cannot sign.
        </p>
        <p className="pp-step">
          <b>Signing locks it.</b> The hash changes if anything in it does, and later changes are recorded as amendments.
        </p>
      </div>
    </div>
  );
}

/** Every month on the record: what moved, what was checked, and whether it is signed. */
function Months() {
  return (
    <Panel tone="stone" className="pp-stage pp-stage--wide">
      <AppWindow title="Reports" meta="Since joining" className="pp-stage__window pp-stage__window--wide">
        <table className="pp-table">
          <thead>
            <tr>
              <th>Month</th>
              <th className="text-right">Money moved</th>
              <th className="text-right">Money actions</th>
              <th className="text-right">Customer actions checked</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {listAuditPeriods().map((p) => (
              <tr key={p.period}>
                <td className="font-medium text-ink">{formatPeriod(p.period)}</td>
                <td className="text-right tabular">{formatMoney(p.moneyMoved)}</td>
                <td className="text-right tabular">{formatCount(p.moneyActions)}</td>
                <td className="text-right tabular">{formatCount(p.customerActionsChecked)}</td>
                <td>
                  {p.signedOff ? (
                    <span className="pp-status" data-tone="approved">
                      Signed by {getUser(p.signedOff.by)?.name}
                    </span>
                  ) : (
                    <span className="pp-status" data-tone="waiting">
                      Open, {p.openItems} items to close
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </AppWindow>
    </Panel>
  );
}

const AUDITOR = [
  { when: "Share", what: "Send one month to an auditor as a read-only link. Nothing else in Warg is visible to them." },
  { when: "Expire", what: "The link stops working on the date you choose." },
  { when: "Log", what: "Every time the auditor opens it is recorded on the report." },
];

export function ReportsSections() {
  return (
    <>
      <Section id="document" title="The report writes itself." sub="Open it on the first of the month and it is already done, waiting for two signatures.">
        <Document />
      </Section>
      <Section id="months" title="Every month, on the record." sub="What your agents moved and what Warg checked, month by month, and who signed each one.">
        <Months />
      </Section>
      <Section id="auditor" title="Hand it to your auditor." sub="A link, not a folder of exports.">
        <ol className="pp-story">
          {AUDITOR.map((s, i) => (
            <li key={s.when} className="pp-story__step">
              <span className="pp-story__n tabular">{i + 1}</span>
              <span className="block text-[14px] text-ink-tertiary">{s.when}</span>
              <span className="mt-1 block text-[17px] leading-6 text-ink">{s.what}</span>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}
