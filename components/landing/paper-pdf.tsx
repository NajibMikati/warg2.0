"use client";

import type { Block } from "./prose";
import { buildPdf, downloadBlob, type PdfSection } from "@/lib/pdf";

const keep = (_: string, inner: string) => inner;
const plain = (s: string) => s.replace(/\*\*([^*]+)\*\*/g, keep).replace(/`([^`]+)`/g, keep).replace(/\[([^\]]+)\]\([^)]+\)/g, keep);

/** The paper as a branded PDF: its abstract, then each numbered section with its text, lists and tables. */
export function PaperPdf({ slug, title, kind, date, abstract, blocks }: { slug: string; title: string; kind: string; date: string; abstract: string; blocks: Block[] }) {
  return (
    <button
      type="button"
      className="pill pill--soft pill--lg"
      onClick={async () => {
        const sections: PdfSection[] = [{ heading: "Abstract", paragraphs: [abstract] }];
        let cur: PdfSection | null = null;
        for (const b of blocks) {
          if ("h2" in b) sections.push((cur = { heading: b.h2, paragraphs: [], rows: [] }));
          else if (!cur) continue;
          else if ("h3" in b) cur.paragraphs!.push(b.h3);
          else if ("p" in b) cur.paragraphs!.push(plain(b.p));
          else if ("note" in b) cur.paragraphs!.push(plain(b.note));
          else if ("list" in b) cur.paragraphs!.push(...b.list.map((x) => `- ${plain(x)}`));
          else if ("steps" in b) cur.paragraphs!.push(...b.steps.map((x, i) => `${i + 1}. ${x.title}. ${plain(x.body)}`));
          else if ("table" in b) cur.rows!.push(...b.table.rows.map((r) => ({ label: plain(r[0] ?? ""), value: r.slice(1).map(plain).join(" ") })));
        }
        downloadBlob(await buildPdf({ kind, title, meta: ["Warg Research", date], sections }), `warg-research-${slug}.pdf`);
      }}
    >
      Download PDF
    </button>
  );
}
