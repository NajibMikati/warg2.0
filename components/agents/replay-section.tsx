"use client";

import { Download, FileUp, History } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AgentAvatar, Badge, Banner, Button, Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, InlineState, Select, Spinner, TextButton, toast } from "@/components/ui";
import { downloadCsv } from "@/lib/csv";
import { getAgent, getActionType, listActionTypes, listAgents, replaySummary, type ReplayItem } from "@/lib/data";
import { formatLongDate, formatMoney, formatShortDate } from "@/lib/format";
import { readReplayFile, type ReadFile } from "@/lib/replay-file";
import { exportShadowPdf, ReportBody } from "./shadow-report";

const MAX_ACTIONS = 5000;
const SHOWN_STOPPED = 10;

type Run = { id: string; source: "record" | "file"; created_at: string; actions: number; skipped: number; first_at: string | null; last_at: string | null; policies: { id: string; name: string; version: number }[] };
type ServerItem = { seq: number; occurred_at: string; agent_id: string; action: string; amount: number | null; customer: string | null; outcome: string; reason: string; to_name: string | null };

const runLabel = (r: Run) => `${formatShortDate(r.created_at)}, ${r.source === "record" ? "your record" : "uploaded file"}, ${r.actions.toLocaleString("en-US")} ${r.actions === 1 ? "action" : "actions"}`;
const OUTCOME = {
  block: { tone: "rejected", label: "Would block" },
  send_to_person: { tone: "waiting", label: "Would send to a person" },
  safer: { tone: "approved", label: "Would approve a safer version" },
  approve: { tone: "approved", label: "Would approve" },
} as const;

async function send(path: string, init?: RequestInit) {
  const res = await fetch(path, { cache: "no-store", ...init });
  const data = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
  if (!res.ok) throw new Error(data?.error?.message ?? "Warg could not be reached.");
  return data as never;
}

/** A person chooses a history file, sees what can and cannot be read, and only then replays it. */
function UploadDialog({ open, onOpenChange, onDone }: { open: boolean; onOpenChange: (o: boolean) => void; onDone: (id: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [file, setFile] = useState<ReadFile | null>(null);
  const [busy, setBusy] = useState(false);
  const tooMany = (file?.actions.length ?? 0) > MAX_ACTIONS;
  const reset = () => {
    setName("");
    setFile(null);
    if (input.current) input.current.value = "";
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) reset();
        onOpenChange(o);
      }}
    >
      <DialogContent width={560}>
        <DialogHeader title="Replay a history file" />
        <DialogBody className="flex flex-col gap-4">
          <p className="text-body text-ink-secondary">A CSV of what your agents did, one action per line. Warg asks what today&apos;s rules would have decided. Nothing runs, and nothing changes.</p>
          <p className="text-small text-ink-secondary">
            It needs <code>occurred_at</code>, <code>agent</code> and <code>action</code>, plus <code>amount</code> in dollars for money. Add <code>customer</code>, and any fact your policies use, such as <code>customer_tenure_years</code>, as its own column. Warg decides with those facts and does not keep them.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={input}
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              aria-label="Choose a CSV file"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setName(f.name);
                setFile(readReplayFile(await f.text(), listAgents(), listActionTypes()));
              }}
            />
            <Button icon={<FileUp />} onClick={() => input.current?.click()}>
              {name ? "Choose another file" : "Choose a CSV file"}
            </Button>
            <TextButton
              onClick={() => {
                const a = listAgents()[0];
                downloadCsv("warg-replay-template.csv", ["occurred_at", "agent", "action", "amount", "customer", "customer_tenure_years"], [["2026-09-14 15:30", a?.name ?? "Support agent", "refund", "860.00", "cus_7HX2Q", "3"]]);
              }}
            >
              Download a template
            </TextButton>
          </div>
          {file && (
            <div className="flex flex-col gap-3" aria-live="polite">
              <p className="text-body text-ink">
                <span className="font-medium">{name}:</span> {file.actions.length.toLocaleString("en-US")} of {file.total.toLocaleString("en-US")} {file.total === 1 ? "action" : "actions"} can be replayed.
              </p>
              {tooMany && <Banner tone="waiting">One replay holds up to {MAX_ACTIONS.toLocaleString("en-US")} actions. Split the file and replay each part.</Banner>}
              {file.problems.length > 0 && (
                <Banner tone="waiting">
                  <span className="block">
                    {file.problems.length === 1 ? "One line" : `${file.problems.length.toLocaleString("en-US")} lines`} will be left out.
                  </span>
                  {file.problems.slice(0, 5).map((p) => (
                    <span key={p.line} className="block text-small">
                      Line {p.line}: {p.message}
                    </span>
                  ))}
                </Banner>
              )}
            </div>
          )}
        </DialogBody>
        <DialogFooter>
          <Button size="footer" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            size="footer"
            variant="primary"
            disabled={busy || !file?.actions.length || tooMany}
            onClick={async () => {
              setBusy(true);
              try {
                const r = await send("/v1/replays", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ source: "file", actions: file!.actions }) });
                reset();
                onDone((r as { id: string }).id);
              } catch (e) {
                toast("Not replayed.", { tone: "neutral", body: (e as Error).message });
              } finally {
                setBusy(false);
              }
            }}
          >
            {file?.actions.length ? `Replay ${file.actions.length.toLocaleString("en-US")} ${file.actions.length === 1 ? "action" : "actions"}` : "Replay"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Replay: what today's rules would have done over past actions, from the record or an uploaded history. */
export function ReplaySection() {
  const [runs, setRuns] = useState<Run[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [items, setItems] = useState<ServerItem[] | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [running, setRunning] = useState(false);

  const loadRuns = useCallback(async (select?: string) => {
    try {
      const { data } = (await send("/v1/replays")) as { data: Run[] };
      setRuns(data);
      setSelected((had) => select ?? had ?? data[0]?.id ?? null);
      setFailed(null);
    } catch (e) {
      setFailed((e as Error).message);
    }
  }, []);
  useEffect(() => {
    void loadRuns(); // eslint-disable-line react-hooks/set-state-in-effect
  }, [loadRuns]);
  useEffect(() => {
    if (!selected) return;
    let stale = false;
    void (async () => {
      setItems(null);
      try {
        const run = (await send(`/v1/replays/${selected}`)) as { items: ServerItem[] };
        if (!stale) setItems(run.items);
      } catch (e) {
        if (!stale) setFailed((e as Error).message);
      }
    })();
    return () => {
      stale = true;
    };
  }, [selected]);

  const replayRecord = async () => {
    setRunning(true);
    try {
      const r = (await send("/v1/replays", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ source: "record" }) })) as { id: string };
      await loadRuns(r.id);
    } catch (e) {
      toast("Not replayed.", { tone: "neutral", body: (e as Error).message });
    } finally {
      setRunning(false);
    }
  };

  const run = runs?.find((r) => r.id === selected);
  const asItems = useMemo<ReplayItem[]>(() => (items ?? []).map((i) => ({ agentId: i.agent_id, type: i.action, amount: i.amount === null ? undefined : i.amount / 100, outcome: i.outcome })), [items]);
  const report = useMemo(() => replaySummary(asItems), [asItems]);
  const stopped = useMemo(() => (items ?? []).filter((i) => i.outcome === "block" || i.outcome === "send_to_person").sort((a, b) => (b.amount ?? 0) - (a.amount ?? 0)).slice(0, SHOWN_STOPPED), [items]);

  const actions = (
    <>
      <Button icon={<History />} disabled={running} onClick={() => void replayRecord()}>
        Replay your record
      </Button>
      <Button icon={<FileUp />} onClick={() => setUploading(true)}>
        Upload history
      </Button>
    </>
  );
  const dialog = (
    <UploadDialog
      open={uploading}
      onOpenChange={setUploading}
      onDone={(id) => {
        setUploading(false);
        void loadRuns(id);
      }}
    />
  );

  if (failed && !runs) return <InlineState className="py-16" title="Replays could not be loaded." description={failed} action={<Button onClick={() => void loadRuns()}>Try again</Button>} />;
  if (!runs) return <div role="status" aria-label="Loading replays" className="flex justify-center py-16"><Spinner /></div>;
  if (!runs.length)
    return (
      <>
        <InlineState
          className="px-4 py-16"
          title="See what today's rules would have done."
          description="Replay the actions already on your record, up to the last 90 days, or upload what your agents did before Warg. Nothing runs, and nothing changes."
          action={<div className="flex flex-wrap justify-center gap-2">{actions}</div>}
        />
        {dialog}
      </>
    );

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 px-8 pb-2 pt-5 max-md:px-4">
        <div className="w-96 max-w-full">
          <Select aria-label="Which replay" value={selected ?? undefined} onValueChange={setSelected} options={runs.map((r) => ({ value: r.id, label: runLabel(r) }))} />
        </div>
        <div className="flex-1 max-md:hidden" />
        {actions}
        <Button
          icon={<Download />}
          disabled={!items}
          onClick={async () => {
            if (run) await exportShadowPdf(report, `Replay, ${formatLongDate(run.created_at)}`, "What today's rules would have decided over these past actions. Nothing ran, and nothing changed.", "warg-replay-report.pdf");
          }}
        >
          Export PDF
        </Button>
      </div>
      {run && (
        <div className="px-8 pb-2 pt-3 max-md:px-4">
          <Banner tone="info" icon={<History aria-hidden />}>
            {run.first_at && run.last_at ? `Actions from ${formatShortDate(run.first_at)} to ${formatShortDate(run.last_at)}. ` : ""}
            Decided by the rules in force when this ran{run.policies.length ? `: ${run.policies.map((p) => `${p.name}, version ${p.version}`).join("; ")}` : ", with no policy covering these actions"}. Agents might have acted differently under these rules, so read this as a good estimate and not a certainty.
            {run.skipped > 0 && ` ${run.skipped.toLocaleString("en-US")} could not be replayed and are left out.`}
          </Banner>
        </div>
      )}
      {!items ? (
        <div role="status" aria-label="Loading this replay" className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : (
        <>
          <ReportBody r={report} watchedLabel="actions replayed" />
          {stopped.length > 0 && (
            <section className="px-8 pb-8 max-md:px-4">
              <h2 className="mb-3 text-heading font-semibold text-ink">What a person would have seen first</h2>
              <ul className="flex flex-col gap-2">
                {stopped.map((i) => {
                  const o = OUTCOME[i.outcome as keyof typeof OUTCOME] ?? OUTCOME.send_to_person;
                  return (
                    <li key={i.seq} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-card border border-border px-4 py-3">
                      <AgentAvatar id={i.agent_id} name={getAgent(i.agent_id)?.name ?? ""} size={24} />
                      <div className="min-w-0 flex-1 basis-60">
                        <p className="text-body font-medium text-ink">
                          {getActionType(i.action)?.label ?? i.action}
                          {i.amount !== null && `, ${formatMoney(i.amount / 100)}`}
                          {i.customer && <span className="font-normal text-ink-secondary"> for {i.customer}</span>}
                        </p>
                        <p className="text-small text-ink-secondary">
                          {getAgent(i.agent_id)?.name}, {formatShortDate(i.occurred_at)}. {i.reason}
                          {i.to_name && ` To ${i.to_name}.`}
                        </p>
                      </div>
                      <Badge tone={o.tone}>{o.label}</Badge>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </>
      )}
      {dialog}
    </>
  );
}
