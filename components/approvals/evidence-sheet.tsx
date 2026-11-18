"use client";

import { Image as ImageIcon } from "lucide-react";
import { AgentAvatar, FieldRow, FieldRows, Sheet, SheetBody, SheetContent, SheetHeader } from "@/components/ui";
import { getAgent } from "@/lib/workspace";
import { formatTime } from "@/lib/format";
import type { Action } from "@/lib/types";

/** A static, clearly labelled preview of the source record. Live connectors replace this. */
export function EvidenceSheet({ action, index, onOpenChange }: { action: Action; index: number | null; onOpenChange: (o: boolean) => void }) {
  const e = index != null ? action.evidence[index] : undefined;
  const agent = getAgent(action.agentId);
  return (
    <Sheet open={index != null} onOpenChange={onOpenChange}>
      <SheetContent>
        {e && (
          <>
            <SheetHeader title={e.label} description={`${e.label}, from ${e.system}`} />
            <SheetBody className="flex flex-col gap-5">
              <FieldRows bordered>
                <FieldRow label="Source" labelWidth="w-24">
                  {e.system}
                </FieldRow>
                <FieldRow label="Reference" labelWidth="w-24">
                  <span className="font-mono text-label">{e.ref}</span>
                </FieldRow>
                <FieldRow label="Used for" labelWidth="w-24">
                  {action.summary}
                </FieldRow>
              </FieldRows>

              {e.kind === "photo" && (
                <div className="grid grid-cols-2 gap-3">
                  {[1, 2, 3, 4].map((n) => (
                    <figure key={n} className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-card border border-border bg-section text-ink-secondary">
                      <ImageIcon className="size-5" aria-hidden strokeWidth={1.5} />
                      <figcaption className="text-label">Photo {n}</figcaption>
                    </figure>
                  ))}
                </div>
              )}

              {e.kind === "conversation" && (
                <section>
                  <h3 className="mb-2 text-label text-ink-secondary">Conversation summary from {agent?.name}</h3>
                  <div className="flex gap-3">
                    <AgentAvatar id={action.agentId} name={agent?.name ?? "Agent"} size={28} />
                    <p className="min-w-0 flex-1 rounded-card bg-section px-3 py-2 text-body text-ink">{action.reasoning.split("\n\n")[0]}</p>
                  </div>
                  <p className="mt-2 text-label text-ink-secondary">
                    With {action.subject.name}, ended {formatTime(action.requestedAt)}
                  </p>
                </section>
              )}

              {(e.kind === "order" || e.kind === "record" || e.kind === "document" || e.kind === "account") && (
                <FieldRows bordered>
                  {action.fields.map((f) => (
                    <FieldRow key={f.key} label={f.label} labelWidth="w-24">
                      {f.value}
                    </FieldRow>
                  ))}
                </FieldRows>
              )}

              <p className="text-small text-ink-secondary">A preview from {e.system}. The full record opens in {e.system} once it is connected.</p>
            </SheetBody>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
