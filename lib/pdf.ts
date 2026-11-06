import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFImage, type PDFPage, type RGB } from "pdf-lib";
import { inDemoWindow, showFile } from "./hand-out";

/**
 * Every PDF Warg hands out, drawn the way the app looks: Inter, the app's ink and status colors, the Warg mark and
 * wordmark at the top of each page, and the page count at the bottom. A4 portrait. Callers describe the document
 * (a title, a few key figures, sections of rows or text) and never position anything themselves.
 */

/** How a row's value reads: the default ink, quieter, an open item, or something done or matched. */
export type PdfTone = "ink" | "muted" | "open" | "done";
export type PdfRow = { label: string; value: string; tone?: PdfTone };
export type PdfSection = { heading: string; rows?: PdfRow[]; paragraphs?: string[]; empty?: string };
export type PdfDoc = {
  /** What the document is, shown beside the wordmark on every page: "Audit report", "Evidence pack". */
  kind: string;
  title: string;
  /** Short lines under the title: the workspace, the period, when it was generated. */
  meta?: string[];
  /** Up to four headline figures, in a tinted band under the title. */
  figures?: { value: string; label: string }[];
  sections: PdfSection[];
};

const hex = (h: string): RGB => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
/** The app's light theme (app/globals.css). */
const C = {
  ink: hex("#1c1b19"),
  secondary: hex("#67645e"),
  tertiary: hex("#9c988f"),
  border: hex("#e6e3dd"),
  band: hex("#f7f6f3"),
  accent: hex("#2453e6"),
  open: hex("#9e3326"),
  done: hex("#22663f"),
};
const TONE: Record<PdfTone, RGB> = { ink: C.ink, muted: C.secondary, open: C.open, done: C.done };

const W = 595;
const H = 842;
const M = 56;
const CONTENT = W - 2 * M;
const FOOT = 48;

let assets: Promise<{ regular: ArrayBuffer; medium: ArrayBuffer; mark: ArrayBuffer }> | null = null;
const load = () =>
  (assets ??= Promise.all(["/fonts/Inter-400.ttf", "/fonts/Inter-500.ttf", "/brand/warg-mark.png"].map((u) => fetch(u).then((r) => r.arrayBuffer()))).then(([regular, medium, mark]) => ({
    regular: regular!,
    medium: medium!,
    mark: mark!,
  })));

/** Lines of `text` that fit `width` at `size`, broken at spaces (a word longer than the line is broken too). */
function wrap(text: string, font: PDFFont, size: number, width: number) {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(next, size) <= width) {
        line = next;
        continue;
      }
      if (line) out.push(line);
      let w = word;
      while (font.widthOfTextAtSize(w, size) > width) {
        let i = w.length - 1;
        while (i > 1 && font.widthOfTextAtSize(w.slice(0, i), size) > width) i--;
        out.push(w.slice(0, i));
        w = w.slice(i);
      }
      line = w;
    }
    out.push(line);
  }
  return out;
}

export async function buildPdf(doc: PdfDoc): Promise<Blob> {
  const { regular, medium, mark } = await load();
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(doc.title);
  pdf.setAuthor("Warg");
  pdf.setCreator("Warg");
  pdf.setProducer("Warg");
  const R = await pdf.embedFont(regular, { subset: true });
  const B = await pdf.embedFont(medium, { subset: true });
  const logo: PDFImage = await pdf.embedPng(mark);

  let page: PDFPage = pdf.addPage([W, H]);
  let y = 0;

  const text = (s: string, x: number, yy: number, size: number, font: PDFFont, color: RGB) => page.drawText(s, { x, y: yy, size, font, color });
  const rule = (yy: number, color = C.border, x0 = M, x1 = W - M) => page.drawLine({ start: { x: x0, y: yy }, end: { x: x1, y: yy }, thickness: 0.6, color });

  /** The band every page starts with: the mark, the wordmark and what the document is. */
  const header = () => {
    // A petrol strip along the top edge of every page: the document is Warg's at a glance.
    page.drawRectangle({ x: 0, y: H - 5, width: W, height: 5, color: C.accent });
    const top = H - M;
    page.drawImage(logo, { x: M, y: top - 16, width: 16 * (logo.width / logo.height), height: 16 });
    text("Warg", M + 16 * (logo.width / logo.height) + 7, top - 13, 13, B, C.ink);
    const kw = R.widthOfTextAtSize(doc.kind, 9);
    text(doc.kind, W - M - kw, top - 12, 9, R, C.secondary);
    rule(top - 28);
    y = top - 56;
  };
  /** The section being drawn, so a page that starts in its middle says which section continues. */
  let current: string | null = null;
  let fresh = false;
  const newPage = () => {
    page = pdf.addPage([W, H]);
    header();
    if (current) {
      text(`${current}, continued`, M, y, 9.5, R, C.tertiary);
      y -= 22;
    }
    fresh = true;
  };
  /** Room for `h` points of content on this page, or a new page. */
  const room = (h: number) => {
    if (y - h < M + FOOT) newPage();
  };

  header();

  // Title and the lines under it.
  for (const line of wrap(doc.title, B, 22, CONTENT)) {
    room(28);
    text(line, M, y, 22, B, C.ink);
    y -= 28;
  }
  y -= 2;
  for (const m of doc.meta ?? []) {
    for (const line of wrap(m, R, 10, CONTENT)) {
      room(15);
      text(line, M, y, 10, R, C.secondary);
      y -= 15;
    }
  }

  // Headline figures, in a tinted band.
  if (doc.figures?.length) {
    const figs = doc.figures.slice(0, 4);
    const bandH = 62;
    y -= 14;
    room(bandH);
    page.drawRectangle({ x: M, y: y - bandH, width: CONTENT, height: bandH, color: C.band, borderColor: C.border, borderWidth: 0.6 });
    const cw = CONTENT / figs.length;
    figs.forEach((f, i) => {
      const x = M + 16 + i * cw;
      // A long figure shrinks to fit its cell rather than running into the next one.
      let size = 16;
      while (size > 10 && B.widthOfTextAtSize(f.value, size) > cw - 28) size -= 0.5;
      text(f.value, x, y - 28, size, B, C.ink);
      const label = wrap(f.label, R, 8.5, cw - 24)[0] ?? "";
      text(label, x, y - 44, 8.5, R, C.secondary);
      if (i > 0) page.drawLine({ start: { x: M + i * cw, y: y - 12 }, end: { x: M + i * cw, y: y - bandH + 12 }, thickness: 0.6, color: C.border });
    });
    y -= bandH;
  }

  // Sections.
  const labelW = CONTENT * 0.36;
  const valueX = M + labelW + 16;
  const valueW = CONTENT - labelW - 16;
  for (const s of doc.sections) {
    current = null;
    y -= 26;
    room(40);
    text(s.heading, M, y, 11.5, B, C.ink);
    page.drawRectangle({ x: M, y: y - 9, width: 18, height: 1.6, color: C.accent });
    y -= 22;
    current = s.heading;
    fresh = false;
    const rows = s.rows ?? [];
    if (!rows.length && !s.paragraphs?.length && s.empty) {
      room(16);
      text(s.empty, M, y, 9.5, R, C.secondary);
      y -= 16;
    }
    rows.forEach((r, i) => {
      const ls = wrap(r.label, R, 9.5, labelW);
      const vs = wrap(r.value, R, 9.5, valueW);
      const h = Math.max(ls.length, vs.length) * 13 + 10;
      room(h);
      if (i > 0 && !fresh) rule(y + 13);
      fresh = false;
      ls.forEach((l, k) => text(l, M, y - k * 13, 9.5, R, C.secondary));
      vs.forEach((v, k) => text(v, valueX, y - k * 13, 9.5, R, TONE[r.tone ?? "ink"]));
      y -= h;
    });
    for (const p of s.paragraphs ?? []) {
      for (const line of wrap(p, R, 9.5, CONTENT)) {
        room(14);
        text(line, M, y, 9.5, R, C.ink);
        y -= 14;
      }
      y -= 6;
    }
  }

  // The footer on every page, once the page count is known.
  const pages = pdf.getPages();
  pages.forEach((p, i) => {
    page = p;
    rule(M + 14);
    text("Generated by Warg. Every action your agents take, on the record.", M, M, 8, R, C.tertiary);
    const n = `Page ${i + 1} of ${pages.length}`;
    text(n, W - M - R.widthOfTextAtSize(n, 8), M, 8, R, C.tertiary);
  });

  const bytes = await pdf.save();
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}

/** Hands out a PDF: downloaded in the app, shown as a page in a window on the marketing site. True when it was saved. */
export async function savePdf(doc: PdfDoc, filename: string) {
  if (inDemoWindow()) {
    showFile({ filename, doc });
    return false;
  }
  downloadBlob(await buildPdf(doc), filename);
  return true;
}

export function downloadBlob(blob: Blob, filename: string) {
  if (inDemoWindow()) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
