"use client";

import { useEffect, useRef } from "react";

/**
 * A product recording that plays while it is on screen and pauses when it leaves, muted and looping, with its first
 * frame as the poster. It loads only when it comes near the viewport, so a long page of them stays light.
 */
export function AutoVideo({ src, poster, label, className }: { src: string; poster: string; label: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e) return;
        if (e.isIntersecting) {
          if (!v.src) v.src = src;
          if (!reduced) void v.play().catch(() => undefined);
        } else v.pause();
      },
      { rootMargin: "200px 0px", threshold: 0.25 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [src]);
  return <video ref={ref} className={className} poster={poster} muted loop playsInline preload="none" aria-label={label} />;
}
