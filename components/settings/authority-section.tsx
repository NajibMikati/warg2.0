"use client";

import { useState } from "react";
import { Avatar, Button, Checkbox, Input, toast } from "@/components/ui";
import { useLive } from "@/components/live/live-provider";
import { authorityFor, getCurrentUser, listActionTypes, listUsers } from "@/lib/data";
import { useAppState } from "@/lib/store";

/** Settings, Workspace, Approval authority: the most each person can approve, and for which action types (ADDENDUM-02 C2). */
export function AuthoritySection() {
  const { authority, setAuthority } = useAppState();
  const live = useLive();
  const me = getCurrentUser();
  const people = listUsers().filter((u) => u.role !== "auditor");
  const types = listActionTypes();
  const [draft, setDraft] = useState(() =>
    Object.fromEntries(people.map((u) => {
      const a = authorityFor(u.id, authority);
      return [u.id, { max: a.max == null ? "" : String(a.max), types: a.types }];
    })),
  );
  const changed = people.filter((u) => {
    const a = authorityFor(u.id, authority);
    const d = draft[u.id]!;
    return (a.max == null ? "" : String(a.max)) !== d.max || a.types.join() !== d.types.join();
  });
  return (
    <div>
      <div className="mb-8 border-b border-border pb-8">
        <h1 className="text-title font-semibold text-ink">Approval authority</h1>
        <p className="mt-1 text-body text-ink-secondary">The most each person can approve, and for which actions. Anything above someone&apos;s authority routes up the chain, and every decision records the check.</p>
      </div>
      <ul className="flex flex-col gap-3">
        {people.map((u) => {
          const d = draft[u.id]!;
          return (
            <li key={u.id} className="rounded-card border border-border p-4">
              <div className="flex flex-wrap items-center gap-3">
                <Avatar name={u.name} size={32} />
                <div className="min-w-0 flex-1">
                  <p className="text-body font-medium text-ink">{u.name}</p>
                  <p className="text-small text-ink-secondary">{live && u.id === me.id ? `${u.title}. Someone else has to change yours.` : u.title}</p>
                </div>
                <label className="flex items-center gap-2 text-small text-ink-secondary">
                  Up to
                  <Input size="sm" inputMode="decimal" className="w-32" disabled={!!live && u.id === me.id} aria-label={`Most ${u.name} can approve, in dollars`} placeholder="No limit" value={d.max} onChange={(e) => setDraft({ ...draft, [u.id]: { ...d, max: e.target.value.replace(/[^0-9.]/g, "") } })} />
                </label>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 pl-11">
                {types.map((t) => (
                  <label key={t.id} className="flex items-center gap-2 text-small text-ink">
                    <Checkbox
                      disabled={!!live && u.id === me.id}
                      checked={d.types.includes(t.id)}
                      onCheckedChange={(v) => setDraft({ ...draft, [u.id]: { ...d, types: v ? [...d.types, t.id] : d.types.filter((x) => x !== t.id) } })}
                    />
                    {t.label}
                  </label>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
      <Button
        variant="primary"
        className="mt-6"
        disabled={!changed.length}
        onClick={() => {
          changed.forEach((u) => (live ? live.setAuthority : setAuthority)(u.id, { max: draft[u.id]!.max === "" ? null : Number(draft[u.id]!.max), types: draft[u.id]!.types }));
          if (!live) toast("Authority saved.", { body: "Approvals routes by the new limits now." });
        }}
      >
        Save
      </Button>
    </div>
  );
}
