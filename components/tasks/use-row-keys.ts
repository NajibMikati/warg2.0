"use client";

import { useEffect, useState } from "react";
import { isTyping, overlayOpen } from "@/lib/keyboard";

/**
 * J and K move through a list, Enter opens the row, / jumps to the search field. Instant, never animated: these keys are
 * pressed many times a minute. The selected row scrolls into view only as far as it must.
 */
export function useRowKeys<T>(rows: T[], open: (row: T) => void, opts: { search?: React.RefObject<HTMLInputElement | null>; rowId: (row: T) => string }) {
  const [selected, setSelected] = useState<string | null>(null);
  const index = selected === null ? -1 : rows.findIndex((r) => opts.rowId(r) === selected);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || overlayOpen()) return;
      if (e.key === "/" && !isTyping(e) && opts.search?.current) {
        e.preventDefault();
        opts.search.current.focus();
        return;
      }
      if (isTyping(e) || !rows.length) return;
      const key = e.key.toLowerCase();
      if (key === "j" || key === "k" || e.key === "ArrowDown" || e.key === "ArrowUp") {
        const down = key === "j" || e.key === "ArrowDown";
        const next = index < 0 ? 0 : Math.max(0, Math.min(rows.length - 1, index + (down ? 1 : -1)));
        const id = opts.rowId(rows[next]!);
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
  }, [rows, index, open, opts]);
  return { selected: index >= 0 ? selected : null, select: setSelected };
}
