/**
 * Where a file Warg hands out goes. In the app it downloads. In a window on the marketing site nothing is ever
 * saved to the visitor's computer: a PDF opens as a page inside the window instead, and anything else stays put.
 */
import type { PdfDoc } from "./pdf";

/** True inside a window on the marketing site (set by components/shell/embed-guard before anything runs). */
export const inDemoWindow = () => typeof document !== "undefined" && document.documentElement.dataset.embedded === "true";

export type ShownFile = { filename: string; doc: PdfDoc };

let shown: ShownFile | null = null;
const listeners = new Set<() => void>();

export function showFile(file: ShownFile | null) {
  shown = file;
  listeners.forEach((l) => l());
}

export const shownFile = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  get: () => shown,
  server: () => null,
};
