"use client";

import { useLayoutEffect, useSyncExternalStore, type RefObject } from "react";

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
        // A phone: drawn smaller from its top left corner, like the live windows, with its panel fitted to it.
        // It plays, but nothing in it can be tapped.
        const s = Math.min(0.65, Math.max(0.45, panel.clientWidth / 620));
        el.style.transformOrigin = "0 0";
        el.style.transform = `translate(12px, 12px) scale(${s.toFixed(4)})`;
        panel.style.height = `${Math.round(height * s + 12)}px`;
        el.inert = true;
        el.style.pointerEvents = "none";
        return;
      }
      el.inert = false;
      el.style.pointerEvents = "";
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

const subscribeNever = () => () => {};
/**
 * True only while the server's HTML is being hydrated: the sizing script is part of that HTML and has already run, so
 * it is dropped after hydration and never rendered on the client, where a script would not run anyway.
 */
export const useServerHtml = () => useSyncExternalStore(subscribeNever, () => false, () => true);
