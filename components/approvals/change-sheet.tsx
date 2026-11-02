"use client";

import { useEffect, useState } from "react";
import { Banner, Button, ChoiceCard, Field, Input, RadioGroup, Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetClose, Textarea } from "@/components/ui";
import { changeEffect, getActionType, getPolicyHeader } from "@/lib/data";
import type { Action } from "@/lib/types";

/** Change opens a side sheet with Warg's safer versions as numbered choice cards (Unify 29, 111). */
export function ChangeSheet({
  action,
  open,
  onOpenChange,
  onConfirm,
}: {
  action: Action;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onConfirm: (change: string, reason: string) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        {/* The form mounts fresh on every open, so its defaults are always this action's. */}
        <ChangeForm key={action.id} action={action} onConfirm={onConfirm} />
      </SheetContent>
    </Sheet>
  );
}

function ChangeForm({ action, onConfirm }: { action: Action; onConfirm: (change: string, reason: string) => void }) {
  const options = action.saferOptions ?? [];
  const otherValue = String(options.length + 1);
  const type = getActionType(action.type);
  const policy = getPolicyHeader(action.policyId);
  const [choice, setChoice] = useState("1");
  const [other, setOther] = useState("");
  const [reason, setReason] = useState(`Safer version is enough here. ${type?.defaultReasons.approve ?? ""}`.trim());

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA") return;
      const n = Number(e.key);
      if (n >= 1 && n <= options.length + 1) {
        e.preventDefault();
        setChoice(String(n));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [options.length]);

  const changeLabel = choice === otherValue ? other.trim() : options[Number(choice) - 1]?.label ?? "";
  const valid = changeLabel.length > 0 && reason.trim().length > 0;

  return (
    <>
        <SheetHeader title={`Change ${type?.noun ?? "action"}`} description={action.summary} />
        <Banner tone="waiting" bleed>
          {action.whyNeedsYou} {policy && `${policy.name}, version ${action.policyVersion}.`}
        </Banner>
        <SheetBody className="flex flex-col gap-6">
          <div>
            <p className="text-label text-ink-secondary">Proposed</p>
            <p className="mt-1 text-body text-ink">{action.summary}</p>
          </div>
          <div>
            <p className="mb-2 text-label text-ink-secondary">Approve a safer version instead</p>
            <RadioGroup value={choice} onValueChange={setChoice} className="flex flex-col gap-2" aria-label="Safer versions">
              {options.map((o, i) => (
                <ChoiceCard
                  key={o.label}
                  value={String(i + 1)}
                  indicator="key"
                  keyHint={String(i + 1)}
                  title={o.label}
                  description={
                    <>
                      {o.description}
                      {changeEffect(o.effect) && <span className="mt-1 block font-medium text-approved">{changeEffect(o.effect)}</span>}
                    </>
                  }
                />
              ))}
              <ChoiceCard value={otherValue} indicator="key" keyHint={otherValue} title={type?.domain === "money" ? "Other amount" : "Something else"} />
            </RadioGroup>
            {choice === otherValue && (
              <Field label={type?.domain === "money" ? "Amount" : "Describe the change"} className="mt-3">
                {(f) => (
                  <Input
                    id={f.id}
                    autoFocus
                    inputMode={type?.domain === "money" ? "decimal" : undefined}
                    placeholder={type?.domain === "money" ? "$0.00" : "What should the agent do instead?"}
                    value={other}
                    onChange={(e) => setOther(e.target.value)}
                  />
                )}
              </Field>
            )}
          </div>
          <Field label="Reason" help="Recorded with the decision.">
            {(f) => <Textarea id={f.id} aria-describedby={f.describedBy} value={reason} onChange={(e) => setReason(e.target.value)} className="min-h-20" />}
          </Field>
        </SheetBody>
        <SheetFooter>
          <SheetClose asChild>
            <Button>Cancel</Button>
          </SheetClose>
          <Button variant="primary" disabled={!valid} onClick={() => onConfirm(changeLabel, reason.trim())}>
            Approve change
          </Button>
        </SheetFooter>
    </>
  );
}
