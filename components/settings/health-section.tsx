"use client";

import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand/brand-logo";
import { Badge, Button, toast } from "@/components/ui";
import { integrationHealth } from "@/lib/data";
import { formatCount, formatTime, formatWhen } from "@/lib/format";
import { useAppState } from "@/lib/store";

const statusTone = { healthy: "approved", degraded: "waiting", off: "neutral" } as const;
const statusLabel = { healthy: "Healthy", degraded: "Errors", off: "Not connected" } as const;

/** Settings, Connections, Health: per connection, its status, last event, events today, and errors in plain words (ADDENDUM-02 B5.35). */
export function HealthSection() {
  const { slackConnected } = useAppState();
  const rows = integrationHealth(slackConnected);
  const failing = rows.filter((r) => r.status === "degraded").length;
  return (
    <div>
      <div className="mb-8 border-b border-border pb-8">
        <h1 className="text-title font-semibold text-ink">Integration health</h1>
        <p className="mt-1 text-body text-ink-secondary">{failing ? `${failing} ${failing === 1 ? "connection has" : "connections have"} errors. Every other connection is receiving events.` : "Every connection is receiving events."}</p>
      </div>
      <ul className="flex flex-col gap-3">
        {rows.map((r) => (
          <li key={r.name} className="rounded-card border border-border">
            <div className="flex items-center gap-3 px-4 py-3">
              <BrandLogo name={r.name} size={32} />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-body font-medium text-ink">
                  {r.name} <Badge tone={statusTone[r.status]}>{statusLabel[r.status]}</Badge>
                </p>
                <p className="text-small text-ink-secondary">{r.kind}</p>
              </div>
              <dl className="flex gap-6 text-right max-md:hidden">
                <div>
                  <dt className="text-label text-ink-secondary">Last event</dt>
                  <dd className="tabular text-small text-ink">{r.lastEvent ? formatWhen(r.lastEvent) : <span className="text-ink-tertiary">-</span>}</dd>
                </div>
                <div>
                  <dt className="text-label text-ink-secondary">Events today</dt>
                  <dd className="tabular text-small text-ink">{formatCount(r.today)}</dd>
                </div>
              </dl>
              {r.status === "off" && (
                <Link href="/settings/notifications" className="focus-ring rounded-tiny text-small text-ink underline decoration-1 underline-offset-3">
                  Connect
                </Link>
              )}
            </div>
            {r.errors.length > 0 && (
              <div className="border-t border-waiting-border bg-waiting-tint px-4 py-3">
                <ul className="flex flex-col gap-2">
                  {r.errors.map((e) => (
                    <li key={e.at} className="flex gap-2.5 text-small">
                      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-waiting" aria-hidden />
                      <span>
                        <span className="text-ink">
                          {formatTime(e.at)}, {e.code}. {e.text}
                        </span>{" "}
                        <span className="text-ink-secondary">{e.fix}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <Button size="sm" className="mt-3" onClick={() => toast(`${r.name} reconnects in a new window.`, { tone: "neutral", body: "Sign in to NetSuite to issue a new token. This preview does not open it." })}>
                  Reconnect {r.name}
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
