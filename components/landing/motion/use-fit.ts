"use client";

import { useLayoutEffect, type RefObject } from "react";

/**
 * A product window keeps its exact layout and is scaled down as a whole whenever its panel is narrower than it, so
 * every edge stays in view. On a phone (`crop`) it is never shrunk: it keeps its true size and its panel shows the
 * part that matters, the way Cursor shows its product on a phone.
 */
export function useFit(ref: RefObject<HTMLElement | null>, width: number, height: number, enabled = true, crop = false) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!enabled) {
      if (el) {
        el.style.transform = "";
        const panel = el.closest<HTMLElement>("[data-cue-trigger]");
        if (panel) panel.style.height = "";
      }
      return;
    }
    const panel = el?.closest<HTMLElement>("[data-cue-trigger]");
    if (!el || !panel) return;
    const mq = window.matchMedia("(max-width: 899px)");
    const fit = () => {
      if (crop && mq.matches) {
        el.style.transform = "";
        el.style.transformOrigin = "";
        panel.style.height = "";
        return;
      }
      const s = Math.min(1, panel.clientWidth / width);
      if (s >= 1) {
        el.style.transform = "";
        el.style.transformOrigin = "";
        panel.style.height = "";
        return;
      }
      el.style.transformOrigin = "0 0";
      el.style.transform = `scale(${s.toFixed(4)})`;
      panel.style.height = `${Math.round(height * s)}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(panel);
    mq.addEventListener("change", fit);
    return () => {
      ro.disconnect();
      mq.removeEventListener("change", fit);
    };
  }, [ref, width, height, enabled, crop]);
}
