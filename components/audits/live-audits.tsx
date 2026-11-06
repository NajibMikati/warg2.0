"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { Button, Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, Field, InlineState, MetricCard, Spinner, Textarea, toast } from "@/components/ui";
import { formatMoney, SHORT_MONEY } from "@/lib/format";
import type { Reconciliation } from "@/lib/types";
import { checkLabels, MoneyTable } from "./tables";

/** One money check as GET /v1/money answers it. Amounts in cents. */
type ServerCheck = {
  id: string;
  ref: string | null;
  action: string | null;
  decision: string | null;
  warg_amount: number | null;
  system_amount: number | null;
  currency: string;
  warg_customer: string | null;
  system_customer: string | null;
  check: Reconciliation["check"];
  status: Reconciliation["status"];
  explanation?: { note: string; by: string; at: string };
  at: string;
};

/** In dollars, like every screen, and in the shape the demo's money table already shows. */
const toRow = (c: ServerCheck): Reconciliation => ({
  id: c.id,
  decisionId: c.decision ?? "",
  customerId: c.warg_customer ?? c.system_customer ?? undefined,
  system: "Stripe",
  systemRef: c.ref ?? "",
  wargAmount: (c.warg_amount ?? 0) / 100,
  systemAmount: c.system_amount == null ? undefined : c.system_amount / 100,
  currency: c.currency.toUpperCase(),
  check: c.check,
  status: c.status,
  explanation: c.explanation,
  summary: c.ref ? `Stripe refund ${c.ref}` : `Approved refund, ${c.action}`,
  at: c.at,
});

/**
 * Audits for a signed-in workspace: the money checks Warg ran against Stripe, from the server, with the exceptions first.
 * Customer checks, commitments and the signed monthly report follow on real data later, so this screen shows only what is real.
 */
export function LiveAudits() {
  const [state, setState] = useState<{ connected: string[]; rows: Reconciliation[] } | "loading" | "failed">("loading");
  const [explaining, setExplaining] = useState<Reconciliation | null>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/v1/money", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const body = (await res.json()) as { connected: string[]; data: ServerCheck[] };
      setState({ connected: body.connected, rows: body.data.map(toRow) });
    } catch {
      setState("failed");
    }
  }, []);
  useEffect(() => {
    void load(); // eslint-disable-line react-hooks/set-state-in-effect
  }, [load]);

  const explain = async () => {
    if (!explaining || !note.trim()) return;
    setSaving(true);
    try {
      const res = await fetch(`/v1/money/${encodeURIComponent(explaining.id)}/explain`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ note: note.trim() }) });
      if (!res.ok) throw new Error(String(res.status));
      toast("Explained.", { body: "It stays on the record with your note." });
      setExplaining(null);
      await load();
    } catch {
      toast("Not saved.", { body: "Nothing changed. Try again in a moment." });
    } finally {
      setSaving(false);
    }
  };

  const header = <PageHeader title="Audits" count="Money checks" />;
  if (state === "loading")
    return (
      <>
        {header}
        <div className="flex h-full items-center justify-center">
          <Spinner />
        </div>
      </>
    );
  if (state === "failed")
    return (
      <>
        {header}
        <InlineState className="h-full" title="Money checks did not load." description="Nothing is wrong with your records. Try again in a moment." action={<Button onClick={() => void load()}>Try again</Button>} />
      </>
    );
  if (!state.connected.length && !state.rows.length)
    return (
      <>
        {header}
        <InlineState
          className="h-full"
          title="Connect Stripe to check your agents' refunds."
          description="Stripe tells Warg about each refund as it happens, and Warg matches it to the approval behind it. Warg only listens, and never moves money."
          action={
            <Button asChild>
              <Link href="/docs/money/systems#connect-stripe">How to connect Stripe</Link>
            </Button>
          }
        />
      </>
    );

  const exceptions = state.rows.filter((r) => r.status === "exception");
  const matched = state.rows.filter((r) => r.status === "matched");
  return (
    <>
      {header}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="grid grid-cols-3 gap-4 px-8 pt-6 max-md:grid-cols-1">
          <MetricCard label="Exceptions" value={exceptions.length} />
          <MetricCard label="Matched" value={matched.length} />
          <MetricCard label="Refunds matched" value={matched.reduce((n, r) => n + (r.systemAmount ?? 0), 0)} format={SHORT_MONEY} exact={formatMoney(matched.reduce((n, r) => n + (r.systemAmount ?? 0), 0))} />
        </div>
        <div className="pt-6">
          <MoneyTable rows={state.rows} grouped onOpen={(r) => (r.status === "exception" ? (setNote(""), setExplaining(r)) : undefined)} />
        </div>
      </div>

      <Dialog open={!!explaining} onOpenChange={(o) => !o && setExplaining(null)}>
        <DialogContent width={504}>
          <DialogHeader title="Mark as explained" />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void explain();
            }}
          >
            <DialogBody className="flex flex-col gap-3">
              <p className="text-body text-ink-secondary">{explaining && `${checkLabels[explaining.check]}: ${explaining.summary}`}</p>
              <Field label="Note" help="Required. It stays on the record with this item.">
                {(f) => <Textarea id={f.id} autoFocus aria-describedby={f.describedBy} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What happened and why it is acceptable" />}
              </Field>
            </DialogBody>
            <DialogFooter>
              <Button size="footer" onClick={() => setExplaining(null)}>
                Cancel
              </Button>
              <Button type="submit" size="footer" variant="primary" disabled={!note.trim() || saving}>
                Mark as explained
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
