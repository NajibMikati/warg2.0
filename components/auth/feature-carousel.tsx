"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { onboarding } from "@/lib/data";
import { ApprovalsSlide } from "./slides/approvals-slide";
import { AuditsSlide } from "./slides/audits-slide";
import { CustomersSlide } from "./slides/customers-slide";
import { LearningSlide } from "./slides/learning-slide";
import { PoliciesSlide } from "./slides/policies-slide";
import { SlackSlide } from "./slides/slack-slide";

const ADVANCE_MS = 7000;
const RESUME_MS = 3000;

type SlideId = (typeof onboarding.slides)[number]["id"];

const mockups: Record<SlideId, () => React.ReactNode> = {
  approvals: ApprovalsSlide,
  customers: CustomersSlide,
  audits: AuditsSlide,
  learning: LearningSlide,
  policies: PoliciesSlide,
  slack: SlackSlide,
};
const backgrounds: Record<SlideId, string> = {
  approvals: "bg-slide-approvals",
  customers: "bg-slide-customers",
  audits: "bg-slide-audits",
  learning: "bg-slide-learning",
  policies: "bg-slide-policies",
  slack: "bg-slide-slack",
};

/**
 * The feature carousel beside sign up, sign in, and the verify code (ADDENDUM-02 A6).
 * Auto-advance is the one approved automatic motion: every 7 seconds, paused on hover, on focus inside,
 * and while the person types in the form, resuming 3 seconds after they stop. Reduced motion turns it off.
 */
export function FeatureCarousel({ photos }: { photos: boolean[] }) {
  const slides = onboarding.slides;
  const [i, setI] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [hover, setHover] = useState(false);
  const [focusInside, setFocusInside] = useState(false);
  const [typing, setTyping] = useState(false);
  const [reduced, setReduced] = useState(false);
  const root = useRef<HTMLElement>(null);
  const swipe = useRef<number | null>(null);

  const go = useCallback((n: number) => setI((n + slides.length) % slides.length), [slides.length]);

  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(m.matches);
    update();
    m.addEventListener("change", update);
    return () => m.removeEventListener("change", update);
  }, []);

  // Typing anywhere outside the carousel pauses it; it resumes 3 seconds after the last key.
  useEffect(() => {
    let t: number | undefined;
    const onType = (e: Event) => {
      if (root.current?.contains(e.target as Node)) return;
      setTyping(true);
      window.clearTimeout(t);
      t = window.setTimeout(() => setTyping(false), RESUME_MS);
    };
    document.addEventListener("input", onType, true);
    document.addEventListener("keydown", onType, true);
    return () => {
      document.removeEventListener("input", onType, true);
      document.removeEventListener("keydown", onType, true);
      window.clearTimeout(t);
    };
  }, []);

  const running = !reduced && !userPaused && !hover && !focusInside && !typing;
  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => go(i + 1), ADVANCE_MS);
    return () => window.clearTimeout(t);
  }, [running, i, go]);

  const s = slides[i]!;
  const light = s.ink === "light";
  const Mock = mockups[s.id];

  return (
    <section
      ref={root}
      role="region"
      aria-roledescription="carousel"
      aria-label="Warg features"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocusInside(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setFocusInside(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(i + 1);
        if (e.key === "ArrowLeft") go(i - 1);
      }}
      onPointerDown={(e) => {
        if (e.pointerType === "touch") swipe.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (swipe.current == null) return;
        const dx = e.clientX - swipe.current;
        swipe.current = null;
        if (Math.abs(dx) > 40) go(dx < 0 ? i + 1 : i - 1);
      }}
      className={cn("relative isolate flex h-full flex-col overflow-hidden rounded-dialog", light ? "text-on-slide-light" : "text-on-slide-dark")}
    >
      {/* Backgrounds crossfade: a solid color, an optional photo under a 55% wash of that color, and one shared grain. */}
      {slides.map((x, n) => (
        <div key={x.id} aria-hidden className={cn("slide-bg absolute inset-0 -z-10", backgrounds[x.id], n === i ? "opacity-100" : "opacity-0")}>
          {photos[n] && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/onboarding/slide-${n + 1}.jpg`} alt="" className="absolute inset-0 size-full object-cover" />
              <div className={cn("absolute inset-0 opacity-55", backgrounds[x.id])} />
            </>
          )}
        </div>
      ))}
      <div aria-hidden className="grain pointer-events-none absolute inset-0 -z-10" />

      {slides.map((x, n) => (
        <div key={x.id} role="group" aria-roledescription="slide" aria-label={`${n + 1} of ${slides.length}, ${x.name}`} inert={n !== i || undefined} hidden={n !== i} className="contents">
          {n === i && (
            <>
              <div className="relative z-10 px-12 pt-12 max-xl:px-10 max-xl:pt-10">
                <h2 className="line-clamp-2 max-w-130 font-serif text-auth font-medium max-xl:text-greeting">{x.headline}</h2>
                <p className="mt-3 max-w-105 text-heading leading-6 opacity-80">{x.line}</p>
              </div>
              <div aria-hidden className="relative min-h-0 flex-1">
                <div data-theme="light" key={x.id} className="slide-enter absolute left-12 top-8 origin-top-left max-xl:left-10 max-xl:scale-85">
                  <Mock />
                </div>
              </div>
            </>
          )}
        </div>
      ))}

      {/* Controls sit on a band of the slide color, so the mockup passes under them to the panel edge. */}
      <div className={cn("slide-bg relative z-10 flex h-18 shrink-0 items-center gap-4 px-12 max-xl:px-10", backgrounds[s.id])}>
        <div aria-hidden className="grain pointer-events-none absolute inset-0 -z-10" />
        <div className="flex items-center gap-1.5">
          {slides.map((x, n) => (
            <button
              key={x.id}
              type="button"
              aria-label={`Show slide ${n + 1}, ${x.name}`}
              aria-current={n === i ? "true" : undefined}
              onClick={() => go(n)}
              className="focus-ring flex h-6 items-center rounded-tiny"
            >
              <span className={cn("block h-0.75 w-6 rounded-full bg-current", n === i ? "opacity-100" : "opacity-30")} />
            </button>
          ))}
        </div>
        <span className="text-small" aria-live="polite">
          {s.name}
        </span>
        <button
          type="button"
          aria-label={userPaused ? "Play the slides" : "Pause the slides"}
          onClick={() => setUserPaused(!userPaused)}
          className="focus-ring flex size-6 items-center justify-center rounded-full opacity-80 hover:opacity-100 [&_svg]:size-3.5"
        >
          {userPaused || reduced ? <Play aria-hidden /> : <Pause aria-hidden />}
        </button>
        <div className="ml-auto flex items-center gap-2">
          <button type="button" aria-label="Previous slide" onClick={() => go(i - 1)} className="focus-ring flex size-8 items-center justify-center rounded-full border border-current/40 hover:border-current [&_svg]:size-4">
            <ChevronLeft aria-hidden />
          </button>
          <button type="button" aria-label="Next slide" onClick={() => go(i + 1)} className="focus-ring flex size-8 items-center justify-center rounded-full border border-current/40 hover:border-current [&_svg]:size-4">
            <ChevronRight aria-hidden />
          </button>
        </div>
      </div>
    </section>
  );
}
