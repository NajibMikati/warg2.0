"use client";

import { ArrowUpRight, FileText, Image as ImageIcon, MessageSquare, Package, ScrollText, ShieldCheck, User } from "lucide-react";
import Link from "next/link";
import { FieldRow, FieldRows } from "@/components/ui";
import { ActionTypeIcon } from "@/components/icons";
import { BrandLogo } from "@/components/brand/brand-logo";
import { ActorAvatar } from "@/components/shell/actor";
import { cn } from "@/lib/cn";
import { authorityCheck, escalationFor, getActionType, getAgent, getCustomerContext, getPolicyHeader, getTrackRecord, getUser, queueMarkers, similarDecisions } from "@/lib/data";
import { formatMoney, formatTime, formatWhen, minutesUntil, plural, timeLeft, waitedFor } from "@/lib/format";
import type { Action } from "@/lib/types";
import { isCloseToTimeout } from "./queue";
import { liveData } from "@/lib/live";
import { useMaybeAppState } from "@/lib/store";
import { SlackPreview } from "./slack-preview";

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
export function ReviewCard({
  action,
  onOpenEvidence,
  dimmed,
  preview,
  className,
  ask,
}: {
  action: Action;
  onOpenEvidence?: (index: number) => void;
  dimmed?: boolean;
  preview?: boolean;
  className?: string;
  /** A question sent back to the agent, and its reply once it has arrived. */
  ask?: { question: string; by: string; reply?: string };
}) {
  const type = getActionType(action.type);
  const agent = getAgent(action.agentId);
  const policy = getPolicyHeader(action.policyId);
  const record = getTrackRecord(action.agentId, action.type);
  const customer = getCustomerContext(action.customerId);
  const urgent = isCloseToTimeout(action);
  const markers = queueMarkers(action);
  const similar = preview ? undefined : similarDecisions(action);
  const escalation = action.timesOutAt ? escalationFor(action) : undefined;
  const authorityOverrides = useMaybeAppState()?.authority ?? {};
  const auth = authorityCheck(action, authorityOverrides);
  const live = !!liveData();

  return (
    <article
      aria-label={preview ? undefined : action.summary}
      inert={preview || undefined}
      className={cn("w-full max-w-160 overflow-hidden rounded-card border border-border bg-panel", dimmed && "text-ink-tertiary [&_*]:text-ink-tertiary", preview && "pointer-events-none select-none", className)}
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

      {/* 2. The action itself, with its amount and the context that matters */}
      <div className="px-5 pb-4 pt-4">
        <h2 className="text-title font-semibold text-ink">{action.summary}</h2>
        {markers.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {markers.map((m) => (
              <span key={m.kind} className={cn("rounded-tiny px-1.5 py-0.5 text-label", m.kind === "new_customer" ? "bg-accent-soft text-accent" : "bg-waiting-tint text-waiting")}>
                {m.label}
              </span>
            ))}
          </div>
        )}
      </div>

      {ask && (
        <div className="border-t border-border bg-accent-soft px-5 py-4">
          <p className="text-label text-accent">{ask.reply ? `${agent?.name} answered` : "Waiting for agent"}</p>
          <p className="mt-1 text-body text-ink">
            <span className="text-ink-secondary">{getUser(ask.by)?.name} asked: </span>
            {ask.question}
          </p>
          {ask.reply ? <p className="mt-2 text-body text-ink">{ask.reply}</p> : <p className="mt-2 text-small text-ink-secondary">The item is parked until the agent replies. You can still decide now.</p>}
        </div>
      )}

      {/* 3. Why it is here */}
      <Section title="Why this needs you">
        <p className="text-body text-ink">
          {action.whyNeedsYou}
          {policy && (
            <>
              {" "}
              Policy:{" "}
              <Link href={`/policies/${action.policyId}`} className="focus-ring rounded-tiny underline decoration-1 underline-offset-3 hover:decoration-accent">
                {policy.name}, version {action.policyVersion}
              </Link>
              .
            </>
          )}
        </p>
        {!auth.ok && (
          <p className="mt-2 rounded-control bg-waiting-tint px-3 py-2 text-small text-ink">
            Needs someone with authority over {formatMoney(auth.over)}. {auth.from?.name} can approve up to that, so it routes up to <b className="font-medium">{auth.routedTo?.name}</b>.
          </p>
        )}
      </Section>

      {/* 4. What happens if approved */}
      <Section title="If approved">
        <p className={cn("text-body", action.reversibility.reversible ? "text-ink" : "text-rejected")}>
          {action.reversibility.reversible
            ? `Reversible for ${action.reversibility.windowDays ? `${action.reversibility.windowDays} days` : "as long as needed"}${action.reversibility.via ? ` through ${action.reversibility.via}` : ""}.`
            : "Cannot be reversed once sent."}
          {action.timesOutAt && (
            <span className={cn("ml-1", minutesUntil(action.timesOutAt) < 30 ? "text-waiting" : "text-ink-secondary")}>
              Times out {timeLeft(action.timesOutAt).toLowerCase()}, at {formatTime(action.timesOutAt)}.
            </span>
          )}
        </p>
        {action.timesOutAt && (
          <p className="mt-1 text-small text-ink-secondary">
            If no one decides by {formatTime(action.timesOutAt)}, {escalation ? `this goes to ${escalation.name}` : "it is rejected"}.
          </p>
        )}
      </Section>

      {/* 5. Details */}
      <Section title="Details" className="pb-1">
        <FieldRows className="-mx-5">
          {action.fields.map((f) => (
            <FieldRow key={f.key} label={f.label} labelWidth="w-28 max-sm:w-24" className="px-5">
              <span className={cn(type?.fields.find((d) => d.key === f.key)?.kind === "money" && "tabular")}>{f.value}</span>
            </FieldRow>
          ))}
          <FieldRow label="Requested" labelWidth="w-28 max-sm:w-24" className="px-5">
            {formatTime(action.requestedAt)} by {agent?.name}
          </FieldRow>
        </FieldRows>
      </Section>

      {/* 6. The agent's own reasoning */}
      {action.reasoning && (
        <Section title="The agent's reasoning">
          <div className="flex flex-col gap-3 text-body text-ink">
            {action.reasoning.split("\n\n").map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </Section>
      )}

      {/* 7. This customer (ADDENDUM-01 C) */}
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

      {/* 8. Evidence */}
      {action.evidence.length > 0 && <Section title="Evidence" className="pb-2">
        <ul className="-mx-3 -mt-1">
          {action.evidence.map((e, i) => {
            const Icon = evidenceIcons[e.kind];
            return (
              <li key={e.ref}>
                <button
                  type="button"
                  onClick={() => onOpenEvidence?.(i)}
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
      </Section>}

      {/* 9. Similar past decisions (ADDENDUM-02 B1.17) */}
      {similar && similar.total > 0 && (
        <Section title="Similar past decisions">
          <p className="text-body text-ink">
            {similar.approved === similar.total ? "You approved" : `You approved ${similar.approved} of`} {plural(similar.total, type?.noun ?? "action", `${type?.noun ?? "action"}s`)} like this in 90 days.{" "}
            {similar.bad === 0 ? "None had a bad outcome." : `${plural(similar.bad, "had a bad outcome", "had bad outcomes")}.`}
          </p>
          <ul className="-mx-3 mt-2">
            {similar.closest.map((d) => (
              <li key={d.id}>
                <Link href={`/decisions?record=${d.id}`} className="focus-ring flex h-10 items-center gap-3 rounded-control px-3 text-small hover:bg-hover">
                  <span className="min-w-0 flex-1 truncate text-ink">{d.action.summary}</span>
                  <span className="shrink-0 text-ink-secondary">{d.decidedBy?.kind === "user" ? getUser(d.decidedBy.userId)?.name : "Policy"}</span>
                  <span className={cn("w-28 shrink-0 text-right", d.status === "rejected" ? "text-rejected" : d.outcome?.status === "bad" ? "text-rejected" : "text-ink-secondary")}>
                    {d.status === "rejected" ? "Rejected" : d.outcome?.status === "bad" ? "Bad outcome" : `${d.status === "approved_with_changes" ? "Changed" : "Approved"}, ${d.outcome?.status === "good" ? "good" : "checking"}`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* 11. In Slack (ADDENDUM-02 B5.36) */}
      {!preview && !live && (
        <details className="group/slack border-t border-border px-5 py-4">
          <summary className="focus-ring cursor-pointer list-none rounded-tiny text-label text-ink-secondary marker:hidden hover:text-ink">
            <span className="underline decoration-1 underline-offset-3">How this looks in Slack</span>
          </summary>
          <div className="mt-3">
            <SlackPreview action={action} />
          </div>
        </details>
      )}

      {/* 10. Track record */}
      {(!live || record.proposed > 0) && <Section title="Track record" className="pb-5">
        <p className="flex items-start gap-2.5 text-body text-ink">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-ink-secondary" aria-hidden strokeWidth={1.5} />
          <span>
            This agent proposed {plural(record.proposed, type?.noun ?? "action", `${type?.noun ?? "action"}s`)} in the last 30 days.{" "}
            {record.unchanged} {record.unchanged === 1 ? "was" : "were"} approved without changes.{" "}
            {live ? "" : record.bad === 0 ? "None had a bad outcome." : `${plural(record.bad, "had a bad outcome", "had bad outcomes")}.`}
          </span>
        </p>
      </Section>}

    </article>
  );
}
