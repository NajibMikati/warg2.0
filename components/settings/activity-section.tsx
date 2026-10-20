"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { Avatar, Button, Select, toast } from "@/components/ui";
import { WargMark } from "@/components/brand/warg-mark";
import { getUser, listActivity } from "@/lib/data";
import { formatLongDate, formatTime } from "@/lib/format";
import { useAppState } from "@/lib/store";

const csvCell = (v: string) => `"${v.replace(/"/g, '""')}"`;

/** Settings, Workspace, Activity: every change people made to Warg itself, recorded like decisions (ADDENDUM-02 C3). */
export function ActivitySection() {
  const { activity } = useAppState();
  const all = listActivity(activity);
  const [kind, setKind] = useState("all");
  const [person, setPerson] = useState("all");
  const kinds = [...new Set(all.map((a) => a.kind))].sort();
  const people = [...new Set(all.map((a) => a.by))];
  const rows = all.filter((a) => (kind === "all" || a.kind === kind) && (person === "all" || a.by === person));
  const who = (id: string) => (id === "system" ? "Warg" : getUser(id)?.name ?? id);
  return (
    <div>
      <div className="mb-6 flex items-start gap-4 border-b border-border pb-8">
        <div className="flex-1">
          <h1 className="text-title font-semibold text-ink">Activity</h1>
          <p className="mt-1 text-body text-ink-secondary">Every change people made to Warg itself: who, when, what changed, and from where. Auditors usually ask for this first.</p>
        </div>
        <Button
          icon={<Download />}
          onClick={() => {
            const head = ["When", "Who", "What", "Target", "Before", "After", "From"];
            const body = rows.map((a) => [a.at, who(a.by), a.kind, a.target, a.before ?? "", a.after ?? "", a.from].map(csvCell).join(","));
            const url = URL.createObjectURL(new Blob([[head.join(","), ...body].join("\n")], { type: "text/csv" }));
            const link = document.createElement("a");
            link.href = url;
            link.download = "warg-activity.csv";
            link.click();
            URL.revokeObjectURL(url);
            toast("Export ready.", { body: `warg-activity.csv is in Downloads. ${rows.length} changes.` });
          }}
        >
          Export
        </Button>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <Select aria-label="Kind of change" size="sm" shape="pill" className="w-56" value={kind} onValueChange={setKind} options={[{ value: "all", label: "Every change" }, ...kinds.map((k) => ({ value: k, label: k }))]} />
        <Select aria-label="Person" size="sm" shape="pill" className="w-48" value={person} onValueChange={setPerson} options={[{ value: "all", label: "Everyone" }, ...people.map((p) => ({ value: p, label: who(p) }))]} />
      </div>
      <ol className="flex flex-col divide-y divide-border rounded-card border border-border">
        {rows.map((a) => (
          <li key={a.id} className="flex gap-3 px-4 py-3">
            {a.by === "system" ? (
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border">
                <WargMark size={12} />
              </span>
            ) : (
              <Avatar name={who(a.by)} size={28} />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-body text-ink">
                <b className="font-medium">{who(a.by)}</b> {a.kind.toLowerCase()}: {a.target}
              </p>
              {(a.before || a.after) && (
                <p className="mt-0.5 text-small text-ink-secondary">
                  {a.before && <span className="line-through decoration-1">{a.before}</span>}
                  {a.before && a.after && <span className="mx-1.5">to</span>}
                  {a.after && <span className="text-ink">{a.after}</span>}
                </p>
              )}
              <p className="mt-0.5 text-label text-ink-secondary">
                {formatLongDate(a.at)} at {formatTime(a.at)}, {a.from}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
