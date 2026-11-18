"use client";

import { useEffect, useRef, useState } from "react";
import { isTyping, overlayOpen } from "@/lib/keyboard";

/**
 * J and K move through a list, Enter opens the row, / jumps to the search field. Instant, never animated: these keys are
 * pressed many times a minute. The selected row scrolls into view only as far as it must.
 *
 * The position lives in a ref as well as in state, so a held key, which repeats faster than React re-renders, still
 * moves one row per press instead of reading a stale position.
 */
export function useRowKeys<T>(rows: T[], open: (row: T) => void, opts: { search?: React.RefObject<HTMLInputElement | null>; rowId: (row: T) => string }) {
  const [selected, setSelected] = useState<string | null>(null);
  const current = useRef<string | null>(null);
  const latest = useRef({ rows, open, opts });
  useEffect(() => {
    latest.current = { rows, open, opts };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || overlayOpen()) return;
      const { rows, open, opts } = latest.current;
      if (e.key === "/" && !isTyping(e) && opts.search?.current) {
        e.preventDefault();
        opts.search.current.focus();
        return;
      }
      if (isTyping(e) || !rows.length) return;
      const index = current.current === null ? -1 : rows.findIndex((r) => opts.rowId(r) === current.current);
      const key = e.key.toLowerCase();
      if (key === "j" || key === "k" || e.key === "ArrowDown" || e.key === "ArrowUp") {
        const down = key === "j" || e.key === "ArrowDown";
        const next = index < 0 ? 0 : Math.max(0, Math.min(rows.length - 1, index + (down ? 1 : -1)));
        const id = opts.rowId(rows[next]!);
        current.current = id;
        setSelected(id);
        document.querySelector(`[data-row="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "nearest" });
        e.preventDefault();
      } else if (e.key === "Enter" && index >= 0) {
        e.preventDefault();
        open(rows[index]!);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  // A filter can remove the selected row; then nothing is selected.
  const visible = selected !== null && rows.some((r) => opts.rowId(r) === selected);
  return { selected: visible ? selected : null, select: setSelected };
}
