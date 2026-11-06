"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "./use-reduced-motion";
import type { Cue } from "./timing";

export type { Cue };

export type CueTimelineOptions = {
  /** "in-view": start when `threshold` of the root is visible. "mount": start after fonts are ready. */
  trigger?: "in-view" | "mount";
  /** Hero only. After the last cue, hold `holdMs`, then restart from the first cue as an instant view swap. */
  loop?: boolean;
  holdMs?: number;
  /** Fraction of the root that must be visible to start. Cursor-feel default: 0.4. */
  threshold?: number;
  /**
   * Loops only. The last `fadeMs` of the hold set `leaving`, and it stays set for a moment after the restart, so the
   * mockup can fade out on its final state and back in on its first instead of jumping between them.
   */
  fadeMs?: number;
};

/** How long after a loop restarts the mockup stays faded, so the swap to the first state is never seen. */
const FADE_IN_AFTER = 160;

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function prefersReducedMotionNow(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Drives a scripted mockup. The mockup renders purely from has(cueId).
 *
 * Server render and reduced motion: every cue has fired, so the final state is in the HTML.
 * Client, motion allowed: resets to "nothing fired" before first paint (unless the mockup is
 * already scrolled past), then plays once when it becomes visible. Pauses while the tab is hidden.
 */
export function useCueTimeline<const C extends readonly Cue[]>(cues: C, options: CueTimelineOptions = {}) {
  const { trigger = "in-view", loop = false, holdMs = 2500, threshold = 0.4, fadeMs = 0 } = options;
  type Id = C[number]["id"];

  const sorted = useMemo(() => [...cues].sort((a, b) => a.at - b.at), [cues]);
  const indexOf = useMemo(() => {
    const map = new Map<string, number>();
    sorted.forEach((c, i) => map.set(c.id, i));
    return map;
  }, [sorted]);
  const lastAt = sorted.at(-1)?.at ?? 0;

  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const [fired, setFired] = useState<number>(sorted.length);
  /** True once the visitor has clicked something in the mockup: the pointer and camera step aside for them. */
  const [visitor, setVisitor] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const clock = useRef({
    started: false,
    running: false,
    origin: 0,
    pausedElapsed: 0,
    raf: 0,
    lastFired: sorted.length,
    visibleEnough: false,
    visitor: false,
    /** Index of the last input cue the visitor has performed. */
    allowedUpTo: -1,
    /** Restarts since the loop began, and whether the mockup is fading between two runs. */
    cycle: 0,
    leaving: false,
  });

  const setFade = useCallback((on: boolean) => {
    if (clock.current.leaving !== on) {
      clock.current.leaving = on;
      setLeaving(on);
    }
  }, []);

  const toAuto = useCallback(() => {
    clock.current.visitor = false;
    clock.current.allowedUpTo = -1;
    setVisitor(false);
  }, []);

  const markInstant = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.dataset.instant = "true";
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (ref.current) delete ref.current.dataset.instant;
    }));
  }, []);

  const commit = useCallback((count: number) => {
    if (clock.current.lastFired !== count) {
      clock.current.lastFired = count;
      setFired(count);
    }
  }, []);

  /** Starts the rAF loop. The clock origin must already be set. */
  const run = useCallback(() => {
    const c = clock.current;
    function frame() {
      if (!c.running) return;
      const elapsed = performance.now() - c.origin;

      let count = 0;
      while (count < sorted.length && sorted[count]!.at <= elapsed) {
        // With the visitor in charge, the script stops at the next thing a person would do and waits for them.
        if (c.visitor && sorted[count]!.input && count > c.allowedUpTo) break;
        count++;
      }
      commit(count);
      const next = sorted[count];
      if (c.visitor && next?.input && count > c.allowedUpTo && elapsed >= next.at) {
        c.running = false;
        c.pausedElapsed = next.at - 1;
        return;
      }

      // Out over the end of the hold; back in once the restart's instant swap has painted.
      if (loop && fadeMs) setFade(elapsed >= lastAt + holdMs - fadeMs || (c.cycle > 0 && elapsed < FADE_IN_AFTER));

      if (elapsed >= lastAt) {
        if (!loop) {
          c.running = false;
          return;
        }
        if (elapsed >= lastAt + holdMs) {
          markInstant();
          c.origin = performance.now();
          c.cycle++;
          if (c.visitor) toAuto();
          commit(0);
        }
      }
      c.raf = requestAnimationFrame(frame);
    }
    c.raf = requestAnimationFrame(frame);
  }, [sorted, lastAt, loop, holdMs, fadeMs, commit, markInstant, toAuto, setFade]);

  const start = useCallback(() => {
    const c = clock.current;
    if (c.started) return;
    c.started = true;
    c.running = true;
    c.origin = performance.now();
    run();
  }, [run]);

  const pause = useCallback(() => {
    const c = clock.current;
    if (!c.running) return;
    c.running = false;
    c.pausedElapsed = performance.now() - c.origin;
    cancelAnimationFrame(c.raf);
  }, []);

  const resume = useCallback(() => {
    const c = clock.current;
    if (!c.started || c.running) return;
    const done = !loop && c.lastFired >= sorted.length;
    if (done) return;
    c.running = true;
    c.origin = performance.now() - c.pausedElapsed;
    run();
  }, [loop, sorted.length, run]);

  // Reset before first paint so the visitor never sees the final state flash and rewind.
  // Reads matchMedia directly: during hydration `reduced` still holds the server value (true).
  useIsoLayoutEffect(() => {
    if (prefersReducedMotionNow()) {
      commit(sorted.length);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const alreadyPassed = rect.bottom < 0;
    if (alreadyPassed && !loop) {
      clock.current.started = true; // stays on its final state
      return;
    }
    markInstant();
    commit(0);
  }, [reduced, commit, loop, markInstant, sorted.length]);

  useEffect(() => {
    if (prefersReducedMotionNow()) return;
    const el = ref.current;
    if (!el) return;
    const c = clock.current;

    let io: IntersectionObserver | undefined;
    if (trigger === "in-view") {
      // Visibility is measured on the mockup's panel, not its frame: on a phone the frame is wider than the screen
      // and cropped, so its own visible share never reaches the threshold even when the panel is fully in view.
      const watched = el.closest<HTMLElement>("[data-cue-trigger]") ?? el;
      io = new IntersectionObserver(
        ([entry]) => {
          const ratio = entry?.intersectionRatio ?? 0;
          c.visibleEnough = ratio >= threshold;
          if (ratio >= threshold) {
            if (!c.started) start();
            else resume();
          } else if (ratio === 0 && c.started) {
            // Fully off screen: rewind while nobody is watching, so it plays again from the start on the way back.
            cancelAnimationFrame(c.raf);
            c.running = false;
            c.started = false;
            c.pausedElapsed = 0;
            c.cycle = 0;
            setFade(false);
            markInstant();
            toAuto();
            commit(0);
          } else if (loop && ratio < 0.1) {
            pause();
          }
        },
        { threshold: [0, 0.1, threshold] },
      );
      io.observe(watched);
    } else {
      const fonts = document.fonts?.ready ?? Promise.resolve();
      fonts.then(() => start());
    }

    const onVisibility = () => {
      if (document.hidden) pause();
      else if (trigger === "mount" || c.visibleEnough || !loop) resume();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      cancelAnimationFrame(c.raf);
      c.running = false;
    };
  }, [reduced, trigger, threshold, loop, start, pause, resume, commit, markInstant, toAuto, setFade]);

  const has = useCallback(
    (id: Id) => {
      const i = indexOf.get(id);
      return i !== undefined && i < fired;
    },
    [indexOf, fired],
  );

  /** The most recent cue that has fired, useful for "current step" switches. */
  const current = (fired > 0 ? sorted[fired - 1]!.id : null) as Id | null;

  const replay = useCallback(() => {
    const c = clock.current;
    cancelAnimationFrame(c.raf);
    markInstant();
    commit(0);
    c.started = false;
    c.running = false;
    start();
  }, [commit, markInstant, start]);

  /**
   * The visitor performs an input cue themselves (clicks the button the pointer would have clicked). The mockup
   * becomes theirs: the script jumps to that moment and plays on until the next thing a person would do.
   * Only the next pending input can be performed, so the story always happens in order.
   */
  const act = useCallback(
    (id: Id) => {
      const c = clock.current;
      const idx = indexOf.get(id);
      if (idx === undefined || idx < c.lastFired) return false;
      for (let k = c.lastFired; k < idx; k++) if (sorted[k]!.input && k > c.allowedUpTo) return false;
      cancelAnimationFrame(c.raf);
      c.visitor = true;
      c.allowedUpTo = idx;
      setVisitor(true);
      c.started = true;
      c.running = true;
      c.origin = performance.now() - sorted[idx]!.at;
      commit(idx + 1);
      run();
      return true;
    },
    [indexOf, sorted, commit, run],
  );

  return { ref, has, current, fired, done: fired >= sorted.length, reduced, replay, act, visitor, leaving };
}
