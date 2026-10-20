"use client";

import { FlaskConical } from "lucide-react";
import { useState } from "react";
import { Button, Field, Input, Select, Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, toast } from "@/components/ui";
import { NOW } from "@/lib/clock";
import { getActionType, getCurrentUser, listPolicies } from "@/lib/data";
import { formatMoney } from "@/lib/format";
import { evaluate } from "@/lib/policy-eval";
import { useAppState } from "@/lib/store";
import type { Agent } from "@/lib/types";

/** Build a sample action and see exactly what Warg would do and why. Nothing reaches a real system (ADDENDUM-02 C5). */
export function TestActionSheet({ agent, open, onOpenChange }: { agent: Agent; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { addTestAction } = useAppState();
  const types = agent.limits.map((l) => l.actionTypeId);
  const [type, setType] = useState(types[0] ?? "refund");
  const [amount, setAmount] = useState("820");
  const [customer, setCustomer] = useState("Test customer");
  const [tenure, setTenure] = useState("3");
  const def = getActionType(type);
  const money = def?.domain === "money";
  const policy = listPolicies().find((p) => p.type === "action" && p.actionTypeIds.includes(type) && p.appliesTo.includes(agent.id));
  const n = Number(amount);
  const v = policy ? evaluate(policy.nodes, { amount: money && amount ? n : undefined, customer_tenure_years: tenure === "" ? undefined : Number(tenure) }) : undefined;
  const limit = agent.limits.find((l) => l.actionTypeId === type);
  const overLimit = money && limit?.kind === "amount" && n > limit.value;
  const verdict = v ? (v.rule ? `${v.text}. ${policy!.name}, step ${v.rule.step}.` : `Approve automatically. No step in ${policy!.name} matches.`) : "Approve automatically. No policy covers this action.";
  const why = [...(v?.why ?? []), ...(limit?.kind === "amount" && money ? [`${agent.name}'s automatic limit is ${formatMoney(limit.value)}${overLimit ? ", and this is over it" : ", and this is within it"}`] : [])];
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader title="Send a test action" description={`See what Warg does with an action from ${agent.name}. Nothing reaches a real system.`} />
        <SheetBody className="flex flex-col gap-4">
          <Field label="Action">{(f) => <Select id={f.id} value={type} onValueChange={setType} options={types.map((t) => ({ value: t, label: getActionType(t)?.label ?? t }))} />}</Field>
          {money && <Field label="Amount, in dollars">{(f) => <Input id={f.id} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))} />}</Field>}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Customer">{(f) => <Input id={f.id} value={customer} onChange={(e) => setCustomer(e.target.value)} />}</Field>
            <Field label="Customer for, in years">{(f) => <Input id={f.id} inputMode="decimal" value={tenure} onChange={(e) => setTenure(e.target.value.replace(/[^0-9.]/g, ""))} />}</Field>
          </div>
          <div role="status" aria-live="polite" className="rounded-card border border-border bg-section px-4 py-3">
            <p className="flex items-center gap-2 text-label text-ink-secondary">
              <FlaskConical className="size-3.5" aria-hidden />
              Warg would
            </p>
            <p className="mt-1 text-body font-medium text-ink">{verdict}</p>
            <ul className="mt-1 flex flex-col gap-0.5 text-small text-ink-secondary">
              {why.map((w) => (
                <li key={w}>{w.replace(/\.$/, "")}.</li>
              ))}
            </ul>
          </div>
        </SheetBody>
        <SheetFooter>
          <Button onClick={() => onOpenChange(false)}>Close</Button>
          <Button
            variant="primary"
            onClick={() => {
              addTestAction({ id: `test_${Date.now().toString(36)}`, at: NOW.toISOString(), by: getCurrentUser().id, agentId: agent.id, type, amount: money ? n : undefined, customer, verdict, why });
              toast("Test recorded.", { tone: "neutral", body: "It is labeled Test in this agent's decisions and never counts in audits or metrics." });
            }}
          >
            Send test
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
