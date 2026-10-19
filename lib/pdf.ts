/**
 * A tiny text-only PDF writer, so exports are real files without a dependency.
 * Helvetica, A4 portrait, wrapped lines, as many pages as needed.
 */
function esc(s: string) {
  // PDF strings: escape backslash and parentheses, and keep to Latin-1.
  return s.replace(/[\\()]/g, (m) => `\\${m}`).replace(/[^\x20-\xFF]/g, "?");
}

function wrap(text: string, max = 92) {
  const out: string[] = [];
  for (const raw of text.split("\n")) {
    let line = "";
    for (const word of raw.split(" ")) {
      if ((line + " " + word).trim().length > max) {
        out.push(line);
        line = word;
      } else line = line ? `${line} ${word}` : word;
    }
    out.push(line);
  }
  return out;
}

export function buildPdf(title: string, lines: string[]) {
  const all = [...wrap(title, 60).map((t) => ({ t, size: 16 })), { t: "", size: 10 }, ...lines.flatMap((l) => wrap(l)).map((t) => ({ t, size: 10 }))];
  const perPage = 58;
  const pages: (typeof all)[] = [];
  for (let i = 0; i < all.length; i += perPage) pages.push(all.slice(i, i + perPage));

  const objects: string[] = [];
  const add = (s: string) => objects.push(s) - 1 + 1;
  const catalog = add("");
  const pagesObj = add("");
  const font = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  const kids: number[] = [];
  for (const page of pages) {
    let y = 800;
    const ops = page
      .map((l) => {
        const s = `BT /F1 ${l.size} Tf 48 ${y} Td (${esc(l.t)}) Tj ET`;
        y -= l.size === 16 ? 22 : 13;
        return s;
      })
      .join("\n");
    const content = add(`<< /Length ${ops.length} >>\nstream\n${ops}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent ${pagesObj} 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${font} 0 R >> >> /Contents ${content} 0 R >>`));
  }
  objects[catalog - 1] = `<< /Type /Catalog /Pages ${pagesObj} 0 R >>`;
  objects[pagesObj - 1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] /Count ${kids.length} >>`;

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((o, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
  return new Blob([bytes], { type: "application/pdf" });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
