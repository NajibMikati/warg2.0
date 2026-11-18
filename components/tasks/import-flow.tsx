"use client";

import { Download, FileUp, Lock, TriangleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Badge, Banner, Button, Checkbox, Input, toast } from "@/components/ui";
import { useLive } from "@/components/live/live-provider";
import { cn } from "@/lib/cn";
import { readCaseFile, SAMPLE_CSV, toApiCases, type CaseFile } from "@/lib/case-file";
import { formatCount } from "@/lib/format";
import { MAX_IMPORT_CASES, pct, verdictSentence } from "@/lib/tasks";
import { tallyOf, verdictFromTally, type GradeField } from "@/server/core/grade";
import { KeyFigures, StatusGlyph, statusWord } from "./bits";

/** Files over this are read but not previewed in full: a browser tab should never stall on a drop. */
const MAX_FILE_BYTES = 25 * 1024 * 1024;

async function post(path: string, body: unknown) {
  const r = await fetch(path, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(out?.error?.message ?? "That did not work, and nothing was saved. Try again.");
  return out;
}

/** Under the API's limits on both counts: cases per request, and bytes per request with room to spare. */
const MAX_PART_BYTES = 6 * 1024 * 1024;
function chunks<T>(all: T[]): T[][] {
  const out: T[][] = [];
  let part: T[] = [];
  let bytes = 0;
  for (const c of all) {
    const size = JSON.stringify(c).length + 1;
    if (part.length && (part.length >= MAX_IMPORT_CASES || bytes + size > MAX_PART_BYTES)) {
      out.push(part);
      part = [];
      bytes = 0;
    }
    part.push(c);
    bytes += size;
  }
  if (part.length) out.push(part);
  return out;
}

const titleFrom = (file: string) => {
  const base = file.replace(/\.(csv|json)$/i, "").replace(/[_-]+/g, " ").trim();
  return base ? base.charAt(0).toUpperCase() + base.slice(1) : "New workflow";
};

function sampleHref() {
  return `data:text/csv;charset=utf-8,${encodeURIComponent(SAMPLE_CSV)}`;
}

/**
 * The no-code path to a first verdict: drop last month's cases, see what the task is graded on and the verdict it would
 * get, all in this browser, then create the task and import them in one step. The file is read here; nothing is sent
 * until the person asks, and in the demo nothing is sent at all.
 */
export function ImportFlow({ tasks }: { tasks: { id: string; name: string }[] }) {
  const live = useLive();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<{ name: string; read: CaseFile } | null>(null);
  const [drag, setDrag] = useState(false);
  const [name, setName] = useState("");
  const [bar, setBar] = useState("98");
  const [off, setOff] = useState<Set<string>>(new Set());
  const [target, setTarget] = useState("new");
  const [busy, setBusy] = useState<string | null>(null);

  const load = async (f: File) => {
    if (f.size > MAX_FILE_BYTES) {
      toast("This file is too large to read here.", { body: "Split it into files under 25 MB, or import it with the API." });
      return;
    }
    const read = readCaseFile(await f.text(), f.name);
    setFile({ name: f.name, read });
    setName(titleFrom(f.name));
    setOff(new Set());
  };

  const fields: GradeField[] = useMemo(() => (file ? file.read.fields.filter((f) => !off.has(f.name)) : []), [file, off]);
  const barValue = Math.min(99.9, Math.max(50, Number(bar) || 0)) / 100;
  // Grading reads every case, so it runs when the file or the fields change, not on each key typed into the bar.
  const tally = useMemo(() => (file && fields.length ? tallyOf({ fields }, file.read.cases) : null), [file, fields]);
  const preview = useMemo(() => (tally ? verdictFromTally({ bar: barValue }, tally) : null), [tally, barValue]);

  const run = async () => {
    if (!file || !preview) return;
    if (!live) {
      toast("Your file stayed in this browser.", { body: "This is the demo, so nothing was imported. Sign up to save the report and add live cases." });
      return;
    }
    try {
      let id = target;
      if (target === "new") {
        setBusy("Creating the workflow");
        id = (await post("/v1/tasks", { name: name.trim() || "New workflow", bar: barValue, fields })).id;
      }
      const all = toApiCases(file.read.cases);
      let imported = 0;
      let sent = 0;
      for (const part of chunks(all)) {
        sent += part.length;
        setBusy(`Importing ${formatCount(sent)} of ${formatCount(all.length)}`);
        imported += (await post(`/v1/tasks/${encodeURIComponent(id)}/cases`, { source: "past", cases: part })).imported;
      }
      toast(`${formatCount(imported)} cases imported.`, { body: imported < all.length ? `${formatCount(all.length - imported)} were already there and were skipped.` : "The report is ready." });
      router.push(`/tasks/${encodeURIComponent(id)}`);
    } catch (e) {
      toast((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const pick = (
    <input
      ref={input}
      type="file"
      accept=".csv,.json,text/csv,application/json"
      className="sr-only"
      aria-label="A file of past cases"
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) void load(f);
        e.target.value = "";
      }}
    />
  );

  if (!file)
    return (
      <section
        aria-label="Import past cases"
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const f = e.dataTransfer.files?.[0];
          if (f) void load(f);
        }}
        className={cn("flex flex-col items-start gap-3 rounded-card border border-dashed p-5 transition-colors", drag ? "border-accent bg-accent-soft" : "border-border-strong bg-panel")}
      >
        {pick}
        <div className="flex items-center gap-2">
          <FileUp className="size-4 text-ink-secondary" aria-hidden />
          <h2 className="text-body font-medium text-ink">From a file</h2>
        </div>
        <p className="max-w-2xl text-body text-ink-secondary">
          A CSV or JSON file, one case per row: the team&apos;s answer, the agent&apos;s answer, and what really happened. Warg reads the columns and shows the verdict before anything is imported.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" onClick={() => input.current?.click()}>Choose a file</Button>
          <Button asChild variant="ghost">
            <a href={sampleHref()} download="warg-sample-cases.csv">
              <Download />
              Sample file
            </a>
          </Button>
        </div>
        <p className="flex items-center gap-1.5 text-small text-ink-secondary">
          <Lock className="size-3.5" aria-hidden /> The file is read in this browser. Nothing is sent until you import it.
        </p>
      </section>
    );

  const { read } = file;
  const graded = preview?.graded ?? 0;
  return (
    <section aria-label="Check the import" className="flex flex-col gap-4 rounded-card border border-border bg-panel p-5">
      {pick}
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-heading font-semibold text-ink">{file.name}</h2>
        <Badge>{formatCount(read.cases.length)} cases</Badge>
        <span className="flex-1" />
        <Button variant="ghost" onClick={() => setFile(null)}>Choose another file</Button>
      </div>
      {read.problems.length > 0 && (
        <Banner tone={read.cases.length ? "waiting" : "rejected"} icon={<TriangleAlert aria-hidden />}>
          <span className="flex flex-col gap-0.5">
            {read.problems.slice(0, 5).map((p, i) => (
              <span key={i}>{p.row > 1 ? `Row ${p.row}: ` : ""}{p.message}</span>
            ))}
            {read.problems.length > 5 && <span>And {formatCount(read.problems.length - 5)} more.</span>}
          </span>
        </Banner>
      )}
      {read.fields.length > 0 && (
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-6 max-lg:grid-cols-1">
          <div className="flex flex-col gap-4">
            {live && tasks.length > 0 && (
              <label className="flex flex-col gap-1.5 text-small text-ink-secondary">
                Import into
                <select value={target} onChange={(e) => setTarget(e.target.value)} className="focus-ring h-9 rounded-control border border-border-strong bg-panel px-2 text-body text-ink">
                  <option value="new">A new workflow</option>
                  {tasks.map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </label>
            )}
            {target === "new" && (
              <>
                <label className="flex flex-col gap-1.5 text-small text-ink-secondary">
                  Workflow name
                  <Input value={name} onChange={(e) => setName(e.target.value)} />
                </label>
                <label className="flex flex-col gap-1.5 text-small text-ink-secondary">
                  Accuracy target
                  <Input type="number" min={50} max={99.9} step={0.1} value={bar} onChange={(e) => setBar(e.target.value)} end={<span className="text-ink-secondary">%</span>} />
                </label>
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-1.5 text-small text-ink-secondary">Fields to score, from the file&apos;s outcome columns</legend>
                  {read.fields.map((f) => (
                    <label key={f.name} className="flex items-center gap-2 text-body text-ink">
                      <Checkbox checked={!off.has(f.name)} onCheckedChange={(v) => setOff((s) => { const n = new Set(s); if (v) n.delete(f.name); else n.add(f.name); return n; })} />
                      {f.name.replace(/_/g, " ")}
                      <span className="text-small text-ink-secondary">{f.kind === "amount" ? "an amount, matched exactly" : "matched exactly"}</span>
                    </label>
                  ))}
                </fieldset>
              </>
            )}
          </div>
          <div className="flex flex-col gap-3 rounded-card bg-sunken p-4">
            <div className="flex items-center gap-2">
              <span className="text-body font-medium text-ink">Projected result</span>
              {preview && <span className="flex items-center gap-1.5 text-body text-ink-secondary"><StatusGlyph verdict={preview} />{statusWord(preview)}</span>}
            </div>
            {preview && graded > 0 ? (
              <>
                <p className="text-body text-ink">{verdictSentence({ verdict: preview, noun: "case", name })}</p>
                <KeyFigures className="grid-cols-2 max-md:grid-cols-2" items={[{ label: "Proven accuracy", value: <>{pct(preview.lower)}<span className="text-ink-tertiary"> / {pct(preview.bar, 0)}</span></> }, { label: "Accuracy", value: pct(preview.rate) }]} />
                <p className="mt-4 text-small text-ink-secondary">
                  The team was right on {pct(preview.teamRate)} by the same outcomes. {preview.open ? `${formatCount(preview.open)} cases have no outcome yet and wait.` : ""}
                </p>
              </>
            ) : (
              <p className="text-body text-ink-secondary">{fields.length ? "No case in the file has an outcome yet, so none can be scored." : "Choose at least one field to grade on."}</p>
            )}
          </div>
        </div>
      )}
      <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
        <span className="mr-auto text-small text-ink-secondary">{live ? "Cases already imported are skipped." : "This is the demo: your file stays in this browser."}</span>
        <Button variant="primary" icon={<FileUp />} loading={busy !== null} disabled={!preview || !read.cases.length} onClick={() => void run()}>
          {busy ?? (live ? (target === "new" ? "Create workflow and import" : "Import cases") : "Import")}
        </Button>
      </div>
    </section>
  );
}
