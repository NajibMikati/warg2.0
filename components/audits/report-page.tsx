"use client";

import { ChevronLeft, Download, Lock, Share2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar, Banner, Button, ConfirmDialog, DatePicker, Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, Field, InlineState, Input, Select, TextButton, toast } from "@/components/ui";
import { formatDay } from "@/components/ui/date-picker";
import { WargMark } from "@/components/brand/warg-mark";
import { NOW, TODAY } from "@/lib/clock";
import { getCurrentUser, getDecision, getUser, getWorkspace, listAuditPeriods, listDecisions, listPolicies, listUsers } from "@/lib/data";
import { formatCount, formatLongDate, formatMoney, formatPeriod, formatTime } from "@/lib/format";
import { buildPdf, downloadBlob } from "@/lib/pdf";
import { periodRecords } from "@/lib/audit-status";
import { periodOf } from "@/lib/metrics";
import { useAppState, type AuditorLink } from "@/lib/store";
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
      {rows.map(([k, v], i) => (
        <div key={`${k}-${i}`} className="flex min-h-10 items-center gap-4 px-4 py-2 text-body">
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

/** Demo time for the second person to sign after they are asked. */
const SIGN_MS = 5000;

export function ReportPage({ period, readOnly, share }: { period: string; readOnly?: boolean; share?: AuditorLink }) {
  const { resolutions, signedOff, signOff, signPrep, prepareSignOff, auditorLinks, auditorViews, createAuditorLink, revokeAuditorLink } = useAppState();
  const me = getCurrentUser();
  const [confirm, setConfirm] = useState(false);
  const [signer, setSigner] = useState("usr_jonah");
  const [shareOpen, setShareOpen] = useState(false);
  const [shareEmail, setShareEmail] = useState("");
  const [shareUntil, setShareUntil] = useState(() => new Date(NOW.getTime() + 14 * 86_400_000 - 4 * 3_600_000).toISOString().slice(0, 10));
  const prep = signPrep[period];
  // The person asked to sign does so a few seconds later in the demo. It is always someone other than the preparer.
  useEffect(() => {
    if (!prep || signedOff[period] || readOnly) return;
    const t = window.setTimeout(
      () => signOff(period, { by: prep.signer, at: NOW.toISOString(), hash: fakeHash(`${period}${prep.signer}${Object.keys(resolutions).join("")}`), preparedBy: prep.by, preparedAt: prep.at }),
      Math.max(0, prep.requestedMs + SIGN_MS - Date.now()),
    );
    return () => window.clearTimeout(t);
  }, [prep, signedOff, period, readOnly, signOff, resolutions]);
  const p = listAuditPeriods().find((x) => x.period === period);
  if (!p) return <InlineState title="No report for this period." className="h-full" />;

  const signed = signedOff[period] ?? p.signedOff;
  const label = formatPeriod(period);
  // Every number on the report is counted from this period's records, for past periods too.
  const { recs, checks, sum } = periodRecords(period, resolutions);
  const open = { total: sum.openItems };
  const decisions = listDecisions().filter((d) => d.decidedAt && periodOf(d.decidedAt) === period && d.decidedBy?.kind === "user");
  const byPerson = listUsers()
    .map((u) => {
      const mine = decisions.filter((d) => d.decidedBy?.kind === "user" && d.decidedBy.userId === u.id);
      return { u, money: mine.reduce((s, d) => s + (d.status !== "rejected" ? d.action.amount ?? 0 : 0), 0), customer: mine.filter((d) => d.customerId).length, count: mine.length };
    })
    .filter((x) => x.count > 0);

  const links = auditorLinks.filter((l) => l.period === period);
  const views = auditorViews.filter((v) => links.some((l) => l.token === v.token));
  const reason = open.total ? `${open.total} ${open.total === 1 ? "item is" : "items are"} still open. Explain or resolve them first.` : "";

  return (
    <>
      <header className="flex h-13 shrink-0 items-center gap-3 border-b border-border pl-4 pr-8">
        {!readOnly && (
          <Link href="/audits?tab=reports" aria-label="Back to reports" className="focus-ring flex size-8 items-center justify-center rounded-control text-ink-secondary hover:bg-hover hover:text-ink">
            <ChevronLeft className="size-4" aria-hidden />
          </Link>
        )}
        <h1 className="text-body font-medium">Report</h1>
        <span aria-hidden className="h-4.5 w-px bg-border" />
        <span className="text-body text-ink-secondary">{label}</span>
        <div className="flex-1" />
        {!readOnly && (
          <Button icon={<Share2 />} onClick={() => setShareOpen(true)}>
            Share with an auditor
          </Button>
        )}
        <Button
          icon={<Download />}
          onClick={() => {
            downloadBlob(buildPdf(`Warg audit report, ${label}`, [`Money moved: ${formatMoney(sum.money.moved)} across ${formatCount(sum.money.actions)} actions`, `Customer actions checked: ${formatCount(sum.customers.checked)}`, signed ? `Signed off by ${getUser(signed.by)?.name}. Hash ${signed.hash}` : "Not signed off"]), `warg-audit-${period}.pdf`);
            toast("Export ready.", { body: `The ${label} report is in Downloads.` });
          }}
        >
          Download PDF
        </Button>
      </header>
      {share && (
        <Banner tone="info" bleed>
          Read-only access to {label} for {share.email}, until {formatDay(share.expiresOn)}. Every view is logged and shown to the workspace admins.
        </Banner>
      )}
      <div tabIndex={0} role="region" aria-label={`Audit report, ${label}`} className="min-h-0 flex-1 overflow-y-auto bg-section px-6 py-8 outline-none">
        <article className="mx-auto max-w-190 rounded-card border border-border bg-panel px-10 py-10 max-md:px-5">
          <div className="flex items-center gap-2.5 text-ink">
            <WargMark size={26} />
            <span className="text-body font-medium">{getWorkspace().name}</span>
          </div>
          <h2 className="mt-6 font-serif text-greeting font-medium text-ink">Audit report, {label}</h2>
          <p className="mt-1 text-body text-ink-secondary">Generated {formatLongDate(NOW.toISOString())} at {formatTime(NOW.toISOString())}. Every check ran automatically; people reviewed only the exceptions.</p>

          <Section title="Summary">
            <Rows
              rows={[
                ["Money moved by agents", formatMoney(sum.money.moved)],
                ["Money actions", formatCount(sum.money.actions)],
                ["Customer actions checked", formatCount(sum.customers.checked)],
                ["Items open", <span key="o" className={open.total ? "text-rejected" : undefined}>{open.total}</span>],
                ["Items resolved", sum.resolvedItems],
              ]}
            />
          </Section>
          {(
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
                    ["Kept on time", formatCount(sum.commitments.kept)],
                    ["Open", formatCount(sum.commitments.open - sum.commitments.overdue)],
                    ["Overdue", sum.commitments.overdue],
                    ["Broken", sum.commitments.broken],
                  ]}
                />
              </Section>
            </>
          )}
          <Section title="Approvals by person">
            <Rows rows={byPerson.length ? byPerson.map((x) => [x.u.name, `${formatMoney(x.money)} approved, ${formatCount(x.customer)} customer actions, ${formatCount(x.count)} decisions`]) : [["Nobody", "No decisions by people in this period"]]} />
          </Section>
          <Section title="Policy versions in force">
            <Rows rows={listPolicies().map((pp) => [pp.name, `Version ${pp.publishedVersion}`])} />
          </Section>
          <Section title="Data access summary">
            <Rows
              rows={[
                ["Reads", formatCount(sum.data.reads)],
                ["Changes", formatCount(sum.data.changes)],
                ["Without a linked action", <span key="u" className={sum.data.unlinked ? "text-rejected" : undefined}>{sum.data.unlinked}</span>],
              ]}
            />
          </Section>
          <Section title="Sign-off">
            {signed ? (
              <div className="flex flex-col gap-2 rounded-card border border-approved-border bg-approved-tint p-4">
                {signed.preparedBy && (
                  <div className="flex items-center gap-3">
                    <Avatar name={getUser(signed.preparedBy)?.name ?? ""} size={28} />
                    <p className="text-body text-ink">
                      Prepared by <b className="font-medium">{getUser(signed.preparedBy)?.name}</b>
                      {signed.preparedAt && ` on ${formatLongDate(signed.preparedAt)} at ${formatTime(signed.preparedAt)}`}.
                    </p>
                  </div>
                )}
                <div className="flex items-start gap-3">
                  <Avatar name={getUser(signed.by)?.name ?? ""} size={28} />
                  <div className="min-w-0">
                    <p className="text-body text-ink">
                      Signed off by <b className="font-medium">{getUser(signed.by)?.name}</b> on {formatLongDate(signed.at)} at {formatTime(signed.at)}.
                    </p>
                    <p className="mt-1 break-all font-mono text-label text-ink-secondary">{signed.hash}</p>
                  </div>
                  <Lock className="ml-auto size-4 shrink-0 text-approved" aria-label="Locked" />
                </div>
              </div>
            ) : readOnly ? (
              <p className="text-body text-ink-secondary">Not signed off yet.</p>
            ) : prep ? (
              <div className="flex flex-col gap-2 rounded-card border border-border p-4">
                <p className="text-body text-ink">
                  Prepared by <b className="font-medium">{getUser(prep.by)?.name}</b> on {formatLongDate(prep.at)} at {formatTime(prep.at)}.
                </p>
                <p className="text-body text-ink-secondary">Waiting for {getUser(prep.signer)?.name} to sign. You prepared it, so someone else signs it.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <p className="text-body text-ink-secondary">Two people close a month. You prepare the report, and a different person signs it. Signing locks the report; any later change is recorded as an amendment.</p>
                <Field label="Who signs">
                  {(f) => (
                    <Select
                      id={f.id}
                      value={signer}
                      onValueChange={setSigner}
                      options={listUsers()
                        .filter((u) => u.id !== me.id && u.role !== "auditor")
                        .map((u) => ({ value: u.id, label: `${u.name}, ${u.title}` }))}
                    />
                  )}
                </Field>
                <div>
                  <Button variant="primary" size="footer" disabled={open.total > 0} onClick={() => setConfirm(true)} aria-describedby="signoff-reason">
                    Prepare and ask {getUser(signer)?.name.split(" ")[0]} to sign
                  </Button>
                </div>
                {reason && (
                  <p id="signoff-reason" className="text-small text-ink-secondary">
                    {reason}{" "}
                    <Link href="/audits" className="text-ink underline decoration-1 underline-offset-3">
                      Review open items
                    </Link>
                  </p>
                )}
              </div>
            )}
          </Section>
          {!readOnly && (links.length > 0 || views.length > 0) && (
            <Section title="Auditor access">
              <ul className="flex flex-col divide-y divide-border rounded-card border border-border">
                {links.map((l) => {
                  const seen = auditorViews.filter((v) => v.token === l.token);
                  const expired = l.expiresOn < TODAY;
                  return (
                    <li key={l.token} className="flex flex-wrap items-center gap-3 px-4 py-3">
                      <span className="min-w-0 flex-1">
                        <span className="block text-body text-ink">{l.email}</span>
                        <span className="block text-small text-ink-secondary">
                          {l.revoked ? "Revoked" : expired ? "Expired" : `Until ${formatDay(l.expiresOn)}`}, {seen.length} {seen.length === 1 ? "view" : "views"}
                          {seen.length ? `, last ${formatLongDate(seen[seen.length - 1]!.at)} at ${formatTime(seen[seen.length - 1]!.at)}` : ""}
                        </span>
                      </span>
                      {!l.revoked && !expired && (
                        <>
                          <TextButton
                            onClick={() => {
                              navigator.clipboard?.writeText(`${window.location.origin}/share/audit/${l.token}`).catch(() => {});
                              toast("Link copied.", { tone: "neutral", body: "Send it to the auditor. It opens a read-only report." });
                            }}
                          >
                            Copy link
                          </TextButton>
                          <Link href={`/share/audit/${l.token}`} target="_blank" className="focus-ring rounded-tiny text-small text-ink underline decoration-1 underline-offset-3">
                            Open
                          </Link>
                          <Button size="sm" onClick={() => revokeAuditorLink(l.token)}>
                            Revoke
                          </Button>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Section>
          )}
        </article>
      </div>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Prepare for sign-off"
        question={`Prepare ${label} and ask ${getUser(signer)?.name} to sign?`}
        body="When they sign, the report locks. Any later change is recorded as an amendment."
        confirmLabel="Prepare and ask"
        onConfirm={() => {
          prepareSignOff(period, { by: me.id, at: NOW.toISOString(), signer });
          toast("Prepared.", { body: `${getUser(signer)?.name} has been asked to sign ${label}.` });
        }}
      />
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent width={504}>
          <DialogHeader title="Share with an auditor" />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(shareEmail)) return;
              const token = `aud_${Math.random().toString(36).slice(2, 10)}`;
              createAuditorLink({ token, email: shareEmail.trim(), period, createdBy: me.id, createdAt: NOW.toISOString(), expiresOn: shareUntil });
              navigator.clipboard?.writeText(`${window.location.origin}/share/audit/${token}`).catch(() => {});
              toast("Link created and copied.", { body: `${shareEmail.trim()} can read ${label} until ${formatDay(shareUntil)}.` });
              setShareOpen(false);
              setShareEmail("");
            }}
          >
            <DialogBody className="flex flex-col gap-4">
              <p className="text-body text-ink-secondary">A read-only link to {label} only. It stops working on the date you choose, and every view is logged here.</p>
              <Field label="Auditor's email">
                {(f) => <Input id={f.id} type="email" autoFocus value={shareEmail} placeholder="auditor@firm.com" onChange={(e) => setShareEmail(e.target.value)} />}
              </Field>
              <Field label="Works until">{(f) => <DatePicker id={f.id} value={shareUntil} min={TODAY} onChange={setShareUntil} />}</Field>
            </DialogBody>
            <DialogFooter>
              <Button size="footer" onClick={() => setShareOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="footer" variant="primary" disabled={!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(shareEmail)}>
                Create link
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
