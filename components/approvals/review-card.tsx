"use client";

import { ArrowUpRight, FileText, Image as ImageIcon, MessageSquare, Package, ScrollText, ShieldCheck, User } from "lucide-react";
import Link from "next/link";
import { FieldRow, FieldRows } from "@/components/ui";
import { ActionTypeIcon } from "@/components/icons";
import { BrandLogo } from "@/components/brand/brand-logo";
import { ActorAvatar } from "@/components/shell/actor";
import { cn } from "@/lib/cn";
import { getActionType, getAgent, getCustomerContext, getPolicyHeader, getTrackRecord } from "@/lib/data";
import { formatMoney, formatTime, formatWhen, minutesUntil, plural, timeLeft, waitedFor } from "@/lib/format";
import type { Action } from "@/lib/types";
import { isCloseToTimeout } from "./queue";

const evidenceIcons = {
  order: Package,
  photo: ImageIcon,
  conversation: MessageSquare,
  account: User,
  document: FileText,
  record: ScrollText,
} as const;

function Section({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("border-t border-border px-5 py-4", className)}>
      <h3 className="mb-2 text-label text-ink-secondary">{title}</h3>
      {children}
    </section>
  );
}

/** The thing being judged, as one card on the canvas (Unify 48's email card, BRIEF 7.3). */
export function ReviewCard({ action, onOpenEvidence, dimmed }: { action: Action; onOpenEvidence: (index: number) => void; dimmed?: boolean }) {
  const type = getActionType(action.type);
  const agent = getAgent(action.agentId);
  const policy = getPolicyHeader(action.policyId);
  const record = getTrackRecord(action.agentId, action.type);
  const customer = getCustomerContext(action.customerId);
  const urgent = isCloseToTimeout(action);

  return (
    <article
      aria-label={action.summary}
      className={cn("w-full max-w-160 overflow-hidden rounded-card border border-border bg-panel", dimmed && "text-ink-tertiary [&_*]:text-ink-tertiary")}
    >
      {/* 1. Strip */}
      <header className="flex h-12 items-center gap-3 whitespace-nowrap bg-section px-5">
        <span className="flex size-7 items-center justify-center rounded-full border border-border bg-panel text-ink-secondary [&_svg]:size-3.5">
          <ActionTypeIcon type={action.type} />
        </span>
        <span className="text-body font-medium text-ink">{type?.label ?? "Action"}</span>
        <span className={cn("text-body", urgent ? "text-waiting" : "text-ink-secondary")}>Waiting {waitedFor(action.requestedAt)}</span>
        <span className="ml-auto font-mono text-label text-ink-secondary max-sm:hidden">{action.id}</span>
      </header>

      {/* 2. Field rows */}
      <FieldRows className="border-t border-border">
        {action.fields.map((f) => (
          <FieldRow key={f.key} label={f.label} labelWidth="w-28 max-sm:w-24" className="px-5">
            <span className={cn(type?.fields.find((d) => d.key === f.key)?.kind === "money" && "tabular")}>{f.value}</span>
          </FieldRow>
        ))}
        <FieldRow label="Requested" labelWidth="w-28 max-sm:w-24" className="px-5">
          {formatTime(action.requestedAt)} by {agent?.name}
        </FieldRow>
        {action.timesOutAt && (
          <FieldRow label="Times out" labelWidth="w-28 max-sm:w-24" className="px-5">
            <span className={cn(minutesUntil(action.timesOutAt) < 30 && "text-waiting")}>
              {timeLeft(action.timesOutAt)}, at {formatTime(action.timesOutAt)}
            </span>
          </FieldRow>
        )}
      </FieldRows>

      {/* 3. The agent's own reasoning */}
      <div className="flex flex-col gap-4 border-t border-border px-5 py-5 text-body text-ink">
        {action.reasoning.split("\n\n").map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>

      {/* 4. Why this needs you */}
      <Section title="Why this needs you">
        <p className="text-body text-ink">
          {action.whyNeedsYou} Policy:{" "}
          <Link href={`/policies/${action.policyId}`} className="focus-ring rounded-tiny underline decoration-1 underline-offset-3 hover:decoration-accent">
            {policy?.name}, version {action.policyVersion}
          </Link>
          .
        </p>
      </Section>

      {/* 5. This customer (ADDENDUM-01 C) */}
      {customer && action.customerId && (
        <Section title="This customer">
          <dl className="grid grid-cols-3 gap-4">
            <div>
              <dt className="text-small text-ink-secondary">Money in 90 days</dt>
              <dd className="tabular text-body text-ink">{formatMoney(customer.money90)}</dd>
            </div>
            <div>
              <dt className="text-small text-ink-secondary">Open commitments</dt>
              <dd className={cn("tabular text-body", customer.overdueCommitments ? "text-waiting" : "text-ink")}>
                {customer.openCommitments}
                {customer.overdueCommitments ? `, ${customer.overdueCommitments} overdue` : ""}
              </dd>
            </div>
            <div>
              <dt className="text-small text-ink-secondary">Audit flags</dt>
              <dd className={cn("tabular text-body", customer.flags ? "text-rejected" : "text-ink")}>{customer.flags}</dd>
            </div>
          </dl>
          <ul className="mt-4 flex flex-col gap-2.5">
            {customer.recent.slice(0, 3).map((e, i) => (
              <li key={i} className="flex items-start gap-2.5 text-small text-ink-secondary">
                <ActorAvatar actor={e.actor} size={20} />
                <span className="min-w-0 flex-1 pt-px">
                  {e.text} <time className="text-label">{formatWhen(e.at)}</time>
                </span>
              </li>
            ))}
          </ul>
          <Link
            href={`/customers/${action.customerId}`}
            className="focus-ring mt-3 inline-block rounded-tiny text-small text-ink underline decoration-1 underline-offset-3 hover:decoration-accent"
          >
            Open customer
          </Link>
        </Section>
      )}

      {/* 6. Evidence */}
      <Section title="Evidence" className="pb-2">
        <ul className="-mx-3 -mt-1">
          {action.evidence.map((e, i) => {
            const Icon = evidenceIcons[e.kind];
            return (
              <li key={e.ref}>
                <button
                  type="button"
                  onClick={() => onOpenEvidence(i)}
                  className="focus-ring group/ev flex h-10 w-full items-center gap-3 rounded-control px-3 text-left hover:bg-hover"
                >
                  <Icon className="size-4 shrink-0 text-ink-secondary" aria-hidden strokeWidth={1.5} />
                  <span className="min-w-0 flex-1 truncate text-body text-ink">{e.label}</span>
                  <span className="flex items-center gap-2 text-small text-ink-secondary">
                    <BrandLogo name={e.system} size={16} />
                    {e.system}
                  </span>
                  <ArrowUpRight className="size-4 text-ink-tertiary opacity-0 group-hover/ev:opacity-100" aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      </Section>

      {/* 7. Track record */}
      <Section title="Track record">
        <p className="flex items-start gap-2.5 text-body text-ink">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-ink-secondary" aria-hidden strokeWidth={1.5} />
          <span>
            This agent proposed {plural(record.proposed, type?.noun ?? "action", `${type?.noun ?? "action"}s`)} in the last 30 days.{" "}
            {record.unchanged} {record.unchanged === 1 ? "was" : "were"} approved without changes.{" "}
            {record.bad === 0 ? "None had a bad outcome." : `${plural(record.bad, "had a bad outcome", "had bad outcomes")}.`}
          </span>
        </p>
      </Section>

      {/* 8. If approved */}
      <Section title="If approved" className="pb-5">
        <p className={cn("text-body", action.reversibility.reversible ? "text-ink" : "text-rejected")}>
          {action.reversibility.reversible
            ? `Reversible for ${action.reversibility.windowDays ? `${action.reversibility.windowDays} days` : "as long as needed"}${action.reversibility.via ? ` through ${action.reversibility.via}` : ""}.`
            : "Cannot be reversed once sent."}
        </p>
      </Section>
    </article>
  );
}
