"use client";

import { Check, Copy, Plug } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, Input, toast } from "@/components/ui";
import { useLive } from "@/components/live/live-provider";
import { docsHref } from "@/lib/seo";
import type { TaskView } from "@/lib/tasks";
import { PropertyGroup, Property } from "./bits";

type Proxy = { url: string; upstream_url: string; headers: Record<string, string>; reads: string[]; writes: string[] };

/** The demo's agents already reach their systems through Warg. */
const DEMO: Record<string, Pick<Proxy, "upstream_url" | "headers">> = {
  tsk_refunds: { upstream_url: "https://mcp.zendesk.com/fieldstone", headers: { Authorization: "…k4Qe" } },
  tsk_access: { upstream_url: "https://mcp.servicenow.com/fieldstone", headers: { Authorization: "…9fZt" } },
};

function CopyField({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex items-center gap-1.5 rounded-control border border-border bg-sunken py-1 pl-2.5 pr-1">
      <code className="min-w-0 flex-1 truncate font-mono text-small text-ink" title={value}>{value}</code>
      <button
        type="button"
        aria-label={`Copy ${label}`}
        className="focus-ring flex size-7 shrink-0 items-center justify-center rounded-tiny text-ink-secondary hover:bg-hover hover:text-ink"
        onClick={() => {
          void navigator.clipboard?.writeText(value);
          setDone(true);
          setTimeout(() => setDone(false), 1200);
        }}
      >
        {done ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
      </button>
    </div>
  );
}

/**
 * How the agent reaches Warg, in the workflow's panel. The no-code way first: the workflow's MCP address, to put where
 * the agent's MCP server address is today, and the real server behind it. The SDK is one line below for engineers.
 */
export function ConnectPanel({ task }: { task: TaskView }) {
  const live = useLive();
  const [proxy, setProxy] = useState<Proxy | null>(null);
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState("https://trywarg.com");
  useEffect(() => {
    setOrigin(window.location.origin); // eslint-disable-line react-hooks/set-state-in-effect
    if (!live) return;
    let gone = false;
    fetch(`/v1/tasks/${encodeURIComponent(task.id)}/mcp`, { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((b) => !gone && b && setProxy(b as Proxy));
    return () => {
      gone = true;
    };
  }, [live, task.id]);
  const address = `${origin}/v1/mcp/${task.id}`;
  const shown = live ? proxy : DEMO[task.id] ? { url: address, reads: [], writes: [], ...DEMO[task.id]! } : null;
  return (
    <PropertyGroup title="Connect" action={<Button size="sm" variant="ghost" icon={<Plug />} onClick={() => setOpen(true)}>{shown ? "Change" : "Set up"}</Button>}>
      <div className="flex flex-col gap-2">
        <p className="text-small text-ink-secondary">Point your agent&apos;s MCP client here instead of at your MCP server. No code changes.</p>
        <CopyField value={address} label="the workflow's MCP address" />
        {shown ? (
          <Property label="Real server"><span title={shown.upstream_url}>{shown.upstream_url.replace(/^https?:\/\//, "")}</span></Property>
        ) : (
          <p className="text-small text-ink-tertiary">Not connected to an MCP server yet.</p>
        )}
        <a href={`${docsHref}/mcp-proxy`} className="focus-ring self-start rounded-tiny text-small text-ink-secondary underline decoration-border-strong underline-offset-4 hover:text-ink">
          Or wrap your tools with the SDK
        </a>
      </div>
      <ConnectDialog task={task} open={open} onOpenChange={setOpen} current={shown} onSaved={setProxy} live={Boolean(live)} />
    </PropertyGroup>
  );
}

function ConnectDialog({ task, open, onOpenChange, current, onSaved, live }: { task: TaskView; open: boolean; onOpenChange: (o: boolean) => void; current: Pick<Proxy, "upstream_url"> | null; onSaved: (p: Proxy) => void; live: boolean }) {
  const [url, setUrl] = useState(current?.upstream_url ?? "");
  const [header, setHeader] = useState("Authorization");
  const [value, setValue] = useState("");
  const [reads, setReads] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (!live) {
      toast("This is the demo, so nothing was saved.", { body: "In your workspace, Warg seals the header and starts answering at the workflow's address." });
      onOpenChange(false);
      return;
    }
    setBusy(true);
    const r = await fetch(`/v1/tasks/${encodeURIComponent(task.id)}/mcp`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ upstream_url: url.trim(), ...(value ? { headers: { [header.trim()]: value } } : {}), reads: reads.split(",").map((x) => x.trim()).filter(Boolean) }),
    });
    const out = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) {
      toast(out?.error?.message ?? "That did not work, and nothing was saved.");
      return;
    }
    onSaved(out as Proxy);
    setValue("");
    toast(`${task.name} is connected.`, { body: "Point your agent's MCP client at the workflow's address." });
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent width={520}>
        <DialogHeader title="Connect your MCP server" description="Warg passes reads through to it, and answers writes by the workflow's autonomy level." />
        <DialogBody className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-small text-ink-secondary">
            Your MCP server&apos;s address
            <Input placeholder="https://mcp.example.com/mcp" value={url} onChange={(e) => setUrl(e.target.value)} />
          </label>
          <div className="grid grid-cols-[10rem_minmax(0,1fr)] gap-2">
            <label className="flex flex-col gap-1.5 text-small text-ink-secondary">
              Header
              <Input value={header} onChange={(e) => setHeader(e.target.value)} />
            </label>
            <label className="flex flex-col gap-1.5 text-small text-ink-secondary">
              Value
              <Input type="password" autoComplete="off" placeholder={current ? "Unchanged unless you enter one" : "Bearer ..."} value={value} onChange={(e) => setValue(e.target.value)} />
            </label>
          </div>
          <label className="flex flex-col gap-1.5 text-small text-ink-secondary">
            Tools that only read, if your server does not mark them
            <Input placeholder="look_up_order, search_tickets" value={reads} onChange={(e) => setReads(e.target.value)} />
          </label>
          <p className="text-small text-ink-tertiary">The header is sealed before it is stored, and only its last characters are shown afterwards. Every other tool is treated as a write.</p>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" size="footer" block onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="primary" size="footer" block loading={busy} disabled={!url.trim()} onClick={() => void save()}>Connect</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
