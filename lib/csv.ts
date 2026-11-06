/**
 * Every CSV Warg hands out: plain column names, one header row, quoted only where needed, CRLF line ends and a
 * UTF-8 byte order mark, so Excel, Numbers and Google Sheets all open it with the right characters. A CSV cannot
 * carry fonts or colors; it carries the Warg name in its file name.
 */
import { inDemoWindow } from "./hand-out";

const cell = (v: string | number | null | undefined) => {
  const s = v == null ? "" : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function downloadCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  if (inDemoWindow()) return;
  const body = [headers, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["﻿" + body + "\r\n"], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename.startsWith("warg-") ? filename : `warg-${filename}`;
  a.click();
  URL.revokeObjectURL(url);
}
