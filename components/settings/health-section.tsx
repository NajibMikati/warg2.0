"use client";

import { toast } from "@/components/ui";
import { integrationHealth } from "@/lib/data";
import { useAppState } from "@/lib/store";
import { HealthCard } from "./health-card";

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
          <HealthCard key={r.name} row={r} onReconnect={() => toast(`${r.name} reconnects in a new window.`, { tone: "neutral", body: "Sign in to NetSuite to issue a new token. This preview does not open it." })} />
        ))}
      </ul>
    </div>
  );
}
