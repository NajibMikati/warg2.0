"use client";

import { ChevronLeft, Download, Lock } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Avatar, Button, ConfirmDialog, InlineState, toast } from "@/components/ui";
import { WargMark } from "@/components/brand/warg-mark";
import { NOW } from "@/lib/clock";
import { getCurrentUser, getDecision, getUser, getWorkspace, listAuditPeriods, listCommitments, listCustomerChecks, listDataAccess, listDecisions, listPolicies, listReconciliations, listUsers } from "@/lib/data";
import { formatCount, formatLongDate, formatMoney, formatPeriod, formatTime } from "@/lib/format";
import { buildPdf, downloadBlob } from "@/lib/pdf";
import { openAuditItems } from "@/lib/audit-status";
import { useAppState } from "@/lib/store";
import { checkLabels, ruleLabels } from "./tables";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border py-6">
      <h2 className="mb-3 text-heading font-medium text-ink">{title}</h2>
      {children}
    </section>
  );
}

function Rows({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="divide-y divide-border rounded-card border border-border">
      {rows.map(([k, v]) => (
        <div key={k} className="flex min-h-10 items-center gap-4 px-4 py-2 text-body">
          <dt className="w-64 shrink-0 text-ink-secondary">{k}</dt>
          <dd className="tabular min-w-0 text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

const fakeHash = (seed: string) => {
  let h = 2166136261;
  let out = "";
  for (let i = 0; i < 64; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i % seed.length) ^ i, 16777619) >>> 0;
    out += "0123456789abcdef"[h % 16];
  }
  return out;
};

export function ReportPage({ period }: { period: string }) {
  const { resolutions, signedOff, signOff } = useAppState();
  const me = getCurrentUser();
  const [confirm, setConfirm] = useState(false);
  const p = listAuditPeriods().find((x) => x.period === period);
  if (!p) return <InlineState title="No report for this period." className="h-full" />;

  const current = period === listAuditPeriods()[0]!.period;
  const signed = signedOff[period] ?? p.signedOff;
  const open = current ? openAuditItems(resolutions) : { total: 0, money: [], flags: [], overdue: [] };
  const label = formatPeriod(period);
  const recs = current ? listReconciliations() : [];
  const checks = current ? listCustomerChecks() : [];
  const commitments = current ? listCommitments() : [];
  const decisions = listDecisions().filter((d) => (d.decidedAt ?? "").startsWith(period) && d.decidedBy?.kind === "user");
  const byPerson = listUsers()
    .map((u) => {
      const mine = decisions.filter((d) => d.decidedBy?.kind === "user" && d.decidedBy.userId === u.id);
      return { u, money: mine.reduce((s, d) => s + (d.status !== "rejected" ? d.action.amount ?? 0 : 0), 0), customer: mine.filter((d) => d.customerId).length, count: mine.length };
    })
    .filter((x) => x.count > 0);

  const reason = open.total ? `${open.total} ${open.total === 1 ? "item is" : "items are"} still open. Explain or resolve them first.` : "";

  return (
    <>
      <header className="flex h-13 shrink-0 items-center gap-3 border-b border-border pl-4 pr-8">
        <Link href="/audits?tab=reports" aria-label="Back to reports" className="focus-ring flex size-8 items-center justify-center rounded-control text-ink-secondary hover:bg-hover hover:text-ink">
          <ChevronLeft className="size-4" aria-hidden />
        </Link>
        <h1 className="text-body font-medium">Report</h1>
        <span aria-hidden className="h-4.5 w-px bg-border" />
        <span className="text-body text-ink-secondary">{label}</span>
        <div className="flex-1" />
        <Button
          icon={<Download />}
          onClick={() => {
            downloadBlob(buildPdf(`Warg audit report, ${label}`, [`Money moved: ${formatMoney(p.moneyMoved)}`, `Customer actions checked: ${formatCount(p.customerActionsChecked)}`, signed ? `Signed off by ${getUser(signed.by)?.name}. Hash ${signed.hash}` : "Not signed off"]), `warg-audit-${period}.pdf`);
            toast("Export ready.", { body: `The ${label} report is in Downloads.` });
          }}
        >
          Download PDF
        </Button>
      </header>
      <div tabIndex={0} role="region" aria-label={`Audit report, ${label}`} className="min-h-0 flex-1 overflow-y-auto bg-section px-6 py-8 outline-none">
        <article className="mx-auto max-w-190 rounded-card border border-border bg-panel px-10 py-10 max-md:px-5">
          <div className="flex items-center gap-2.5 text-ink">
            <WargMark />
            <span className="text-body font-medium">{getWorkspace().name}</span>
          </div>
          <h2 className="mt-6 font-serif text-greeting font-medium text-ink">Audit report, {label}</h2>
          <p className="mt-1 text-body text-ink-secondary">Generated {formatLongDate(NOW.toISOString())} at {formatTime(NOW.toISOString())}. Every check ran automatically; people reviewed only the exceptions.</p>

          <Section title="Summary">
            <Rows
              rows={[
                ["Money moved by agents", formatMoney(p.moneyMoved)],
                ["Money actions", formatCount(p.moneyActions)],
                ["Customer actions checked", formatCount(p.customerActionsChecked)],
                ["Items open", current ? <span className={open.total ? "text-rejected" : undefined}>{open.total}</span> : 0],
                ["Items resolved", p.resolvedItems + (current ? Object.keys(resolutions).length : 0)],
              ]}
            />
          </Section>
          {current && (
            <>
              <Section title="Money exceptions and resolutions">
                <Rows
                  rows={recs
                    .filter((r) => r.status === "exception" || r.status === "explained")
                    .map((r) => [
                      `${checkLabels[r.check]}, ${r.decisionId}`,
                      resolutions[r.id] ? `Explained: ${resolutions[r.id]!.note}` : r.explanation ? `Explained: ${r.explanation.note}` : <span className="text-rejected">Open. {getDecision(r.decisionId)?.action.summary}</span>,
                    ])}
                />
              </Section>
              <Section title="Customer flags and resolutions">
                <Rows rows={checks.filter((c) => c.result === "flagged" || c.result === "explained").map((c) => [ruleLabels[c.rule], resolutions[c.id] ? `Explained: ${resolutions[c.id]!.note}` : c.explanation ? `Explained: ${c.explanation.note}` : <span className="text-rejected">Open. {c.summary}</span>])} />
              </Section>
              <Section title="Commitments kept and broken">
                <Rows
                  rows={[
                    ["Kept on time", commitments.filter((c) => c.status === "kept").length],
                    ["Open", commitments.filter((c) => c.status === "open").length],
                    ["Overdue", commitments.filter((c) => c.status === "overdue" && !resolutions[c.id]).length],
                    ["Broken", commitments.filter((c) => c.status === "broken").length],
                  ]}
                />
              </Section>
            </>
          )}
          <Section title="Approvals by person">
            <Rows rows={byPerson.length ? byPerson.map((x) => [x.u.name, `${formatMoney(x.money)} approved, ${x.customer} customer actions, ${x.count} decisions`]) : [["Nobody", "No decisions by people in this period"]]} />
          </Section>
          <Section title="Policy versions in force">
            <Rows rows={listPolicies().map((pp) => [pp.name, `Version ${pp.publishedVersion}`])} />
          </Section>
          <Section title="Data access summary">
            <Rows
              rows={[
                ["Reads", current ? listDataAccess().filter((a) => a.access === "read").length : "Recorded"],
                ["Changes", current ? listDataAccess().filter((a) => a.access === "changed").length : "Recorded"],
                ["Without a linked action", current ? <span className="text-rejected">{listDataAccess().filter((a) => !a.linkedDecisionId).length}</span> : 0],
              ]}
            />
          </Section>
          <Section title="Sign-off">
            {signed ? (
              <div className="flex items-start gap-3 rounded-card border border-approved-border bg-approved-tint p-4">
                <Avatar name={getUser(signed.by)?.name ?? ""} size={32} />
                <div className="min-w-0">
                  <p className="text-body text-ink">
                    Signed off by <b className="font-medium">{getUser(signed.by)?.name}</b> on {formatLongDate(signed.at)} at {formatTime(signed.at)}.
                  </p>
                  <p className="mt-1 break-all font-mono text-label text-ink-secondary">{signed.hash}</p>
                </div>
                <Lock className="ml-auto size-4 shrink-0 text-approved" aria-label="Locked" />
              </div>
            ) : (
              <div>
                <p className="mb-4 text-body text-ink-secondary">Signing off locks the report. Any later change is recorded as an amendment.</p>
                <Button variant="primary" size="footer" disabled={open.total > 0} onClick={() => setConfirm(true)} aria-describedby="signoff-reason">
                  Sign off
                </Button>
                {reason && (
                  <p id="signoff-reason" className="mt-2 text-small text-ink-secondary">
                    {reason}{" "}
                    <Link href="/audits" className="text-ink underline decoration-1 underline-offset-3">
                      Review open items
                    </Link>
                  </p>
                )}
              </div>
            )}
          </Section>
        </article>
      </div>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Sign off"
        question={`Sign off ${label}?`}
        body="This locks the report. Any later change is recorded as an amendment."
        confirmLabel="Sign off"
        onConfirm={() => {
          signOff(period, { by: me.id, at: NOW.toISOString(), hash: fakeHash(`${period}${Object.keys(resolutions).join("")}`) });
          toast("Signed off.", { body: `${label} is locked.` });
        }}
      />
    </>
  );
}
