"use client";

import { useState } from "react";
import { Button, Input, toast } from "@/components/ui";
import { listControls } from "@/lib/data";
import { useAppState } from "@/lib/store";

const checkNames: Record<string, string> = {
  no_valid_approval: "No valid approval",
  amount_differs: "Amount differs",
  recipient_differs: "Recipient differs",
  executed_twice: "Executed twice",
  matched: "Matched",
  required_disclosure: "Required terms",
  forbidden_statement: "Forbidden statements",
  promise_kept: "Promise follow-through",
  escalation_honored: "Human handoff",
  repeat_contact: "Repeat contact",
  consistent_treatment: "Fair treatment",
};

/** Settings, Workspace, Controls: which internal control each check satisfies (ADDENDUM-02 B4.32). */
export function ControlsSection() {
  const { controlMap, setControl } = useAppState();
  const defaults = listControls();
  const [draft, setDraft] = useState<Record<string, { id: string; name: string }>>(() =>
    Object.fromEntries(Object.entries(defaults).map(([k, d]) => [k, controlMap[k] ?? { id: d.id, name: d.name }])),
  );
  const changed = Object.keys(draft).filter((k) => {
    const cur = controlMap[k] ?? defaults[k]!;
    return draft[k]!.id !== cur.id || draft[k]!.name !== cur.name;
  });
  return (
    <div>
      <div className="mb-8 border-b border-border pb-8">
        <h1 className="text-title font-semibold text-ink">Controls</h1>
        <p className="mt-1 text-body text-ink-secondary">The internal control each audit check satisfies. Auditors see these ids on every check, in evidence packs, and in reports.</p>
      </div>
      {(["Money", "Customers"] as const).map((area) => (
        <section key={area} className="mb-8">
          <h2 className="mb-3 text-heading font-semibold text-ink">{area} checks</h2>
          <div className="overflow-hidden rounded-card border border-border">
            <div className="grid grid-cols-[10rem_6rem_1fr] gap-3 border-b border-border bg-section px-4 py-2 text-label text-ink-secondary max-md:hidden">
              <span>Check</span>
              <span>Control</span>
              <span>What it proves</span>
            </div>
            {Object.entries(defaults)
              .filter(([, d]) => d.area === area)
              .map(([k]) => (
                <div key={k} className="grid grid-cols-[10rem_6rem_1fr] items-center gap-3 border-b border-border px-4 py-2.5 last:border-b-0 max-md:grid-cols-2">
                  <span className="text-body text-ink max-md:col-span-2">{checkNames[k]}</span>
                  <Input size="sm" aria-label={`Control id for ${checkNames[k]}`} className="font-mono" value={draft[k]!.id} onChange={(e) => setDraft({ ...draft, [k]: { ...draft[k]!, id: e.target.value } })} />
                  <Input size="sm" aria-label={`Control name for ${checkNames[k]}`} value={draft[k]!.name} onChange={(e) => setDraft({ ...draft, [k]: { ...draft[k]!, name: e.target.value } })} />
                </div>
              ))}
          </div>
        </section>
      ))}
      <Button
        variant="primary"
        disabled={!changed.length}
        onClick={() => {
          changed.forEach((k) => setControl(k, { id: draft[k]!.id.trim(), name: draft[k]!.name.trim() }));
          toast("Controls saved.", { body: `${changed.length} ${changed.length === 1 ? "mapping" : "mappings"} updated. Every check shows the new ids.` });
        }}
      >
        Save
      </Button>
    </div>
  );
}
