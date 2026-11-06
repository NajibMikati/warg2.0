"use client";

import { useEffect, useRef, useState } from "react";
import { Panel, type PanelTone } from "./motion/panel";

/** The cool panels the landing's windows sit on, taken in turn by the docs' recordings so a long page has some variety. */
const TONES: PanelTone[] = ["petrol", "sage", "clay", "ink"];
const toneFor = (tour: string) => TONES[[...tour].reduce((n, c) => n + c.charCodeAt(0), 0) % TONES.length]!;

/**
 * A workflow in the docs: a recording of the real app, with its first frame as the picture. It loads as it nears the
 * screen and plays only while on screen. It stays a picture for anyone who asks for reduced motion or less data.
 */
export function DocsClip({ tour, label }: { tour: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    let wanted = false;
    const play = () => {
      if (wanted) void v.play().catch(() => undefined);
    };
    const load = () => {
      if (v.getAttribute("src")) return;
      v.preload = "auto";
      v.src = `/docs-clips/${tour}-${document.documentElement.dataset.theme === "dark" ? "dark" : "light"}.mp4`;
    };
    const near = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      near.disconnect();
      load();
    }, { rootMargin: "100% 0px" });
    const inView = new IntersectionObserver(([e]) => {
      wanted = !!e?.isIntersecting;
      if (wanted) {
        // Either observer can answer first, and a play() before there is a source is lost.
        load();
        play();
      } else v.pause();
    }, { threshold: 0.4 });
    v.addEventListener("canplay", play);
    near.observe(v);
    inView.observe(v);
    return () => {
      v.removeEventListener("canplay", play);
      near.disconnect();
      inView.disconnect();
    };
  }, [tour]);
  return (
    <figure className="prose-clip">
      <Panel tone={toneFor(tour)} className="prose-clip__panel">
      <div className="prose-clip__frame" data-nosnippet>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/docs-clips/${tour}-light.webp`} alt={label} loading="lazy" decoding="async" width={1180} height={700} className="dark:hidden" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/docs-clips/${tour}-dark.webp`} alt="" aria-hidden loading="lazy" decoding="async" width={1180} height={700} className="hidden dark:block" />
        <video ref={ref} muted loop playsInline preload="none" aria-hidden data-playing={playing || undefined} onPlaying={() => setPlaying(true)} />
      </div>
      </Panel>
      <figcaption>{label}</figcaption>
    </figure>
  );
}
