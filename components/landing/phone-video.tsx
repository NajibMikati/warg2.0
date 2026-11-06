"use client";

import { useEffect, useRef, useState } from "react";

/** The tours recorded for phones, in public/landing/phone. A window without one simply stays its still. */
export const PHONE_VIDEOS = new Set<string>(["agents", "agentsList", "approvals", "ask", "assign", "authority", "customers", "dataRequest", "evidence", "hero", "history", "limitEdit", "model", "money", "policies", "policiesList", "policySteps", "queue", "report", "reportSigned", "reportsTab", "shadow", "shadowPeriod", "slackSettings", "spend", "versions", "watchOnly", "ask-rail", "agents-rail", "spend-rail", "dataRequest-rail", "evidence-rail", "report-rail", "history-rail", "health", "customersList"]);

/**
 * A window's tour on a phone: a recording of the real app, in place of running it. It loads only when it comes near the
 * screen and plays only while on screen, so at most a window or two ever costs anything, and scrolling stays smooth. It
 * starts from the still under it, so nothing visibly changes when it begins. It stays a still for anyone who asks for
 * reduced motion or less data. Like the desktop windows, a tour plays once per visit, and the hero loops.
 */
export function PhoneVideo({ tour, loop }: { tour: string; loop: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    let away = true;
    // Whether it should be playing. A play() can lose a race with the clip loading, so this is asked again once it can.
    let wanted = false;
    const load = () => {
      if (v.getAttribute("src")) return;
      const theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
      v.preload = "auto";
      v.src = `/landing/phone/${tour}-${theme}.mp4`;
    };
    const play = () => {
      if (wanted) void v.play().catch(() => undefined);
    };
    // Loading starts a screen ahead, so the decoder is ready and starting a clip never catches a scroll in progress.
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        near.disconnect();
        load();
      },
      { rootMargin: "100% 0px" },
    );
    const inView = new IntersectionObserver(
      ([e]) => {
        if (!e) return;
        wanted = e.isIntersecting;
        if (wanted) {
          load();
          if (away && !loop && v.currentTime > 0) v.currentTime = 0;
          away = false;
          play();
        } else {
          away = true;
          v.pause();
        }
      },
      { threshold: 0.35 },
    );
    v.addEventListener("canplay", play);
    near.observe(v);
    inView.observe(v);
    return () => {
      v.removeEventListener("canplay", play);
      near.disconnect();
      inView.disconnect();
    };
  }, [tour, loop]);
  return <video ref={ref} className="lw-phone__video" data-playing={playing || undefined} muted loop={loop} playsInline preload="none" aria-hidden onPlaying={() => setPlaying(true)} />;
}
