"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { people, type PersonKey } from "@/lib/mock/landing";
import { useFit } from "./motion/use-fit";
import { useReducedMotion } from "./motion/use-reduced-motion";
import { heroPageTours, tours, type TourName } from "./tours";

type Point = { x: number; y: number };

const EASE_MOVE = "cubic-bezier(.65, 0, .35, 1)";
/** A soft ease-in-out: camera moves start and land gently, like a hand on a trackpad. */
const EASE_CAMERA = "cubic-bezier(0.65, 0, 0.35, 1)";
const WIDE = "translate(0px, 0px) scale(1)";
/** The camera's range: gentle zooms only, and none at all when the region would not read as a zoom. */
const MAX_ZOOM = 1.5;
const MIN_ZOOM = 1.15;

function arc(a: Point, b: Point, samples = 16): Point[] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const c = { x: (a.x + b.x) / 2 + (-dy / len) * len * 0.12, y: (a.y + b.y) / 2 + (dx / len) * len * 0.12 };
  return Array.from({ length: samples + 1 }, (_, i) => {
    const t = i / samples;
    const u = 1 - t;
    return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
  });
}

/** The screens are shown as the platform itself: no window or browser bar above them. */
const CHROME = 0;

/** Phones and small tablets: the app runs at the window's own width, so the visitor sees its real mobile layout. */
const NARROW = "(max-width: 899px)";
const subscribeNarrow = (fn: () => void) => {
  const mq = window.matchMedia(NARROW);
  mq.addEventListener("change", fn);
  return () => mq.removeEventListener("change", fn);
};
const subscribeNever = () => () => {};
const useNarrow = () => useSyncExternalStore(subscribeNarrow, () => window.matchMedia(NARROW).matches, () => false);
/** A cropped card sits in the same frame as every drawn card piece (.buy-piece in landing.css): centered, 28px down, off the bottom. */
const CARD_FRAME = { left: "50%", width: "min(319px, calc(100% - 40px))", transform: "translateX(-50%)", top: 28, bottom: -18 } as const;

/** On a phone the desktop app is drawn at about this many of its pixels across the panel, so much of it shows. */
const PHONE_SPAN = 760;

/**
 * Presses an element the way a hand does: pointer and mouse down, up, then click. The app's tabs and menus act on
 * the press, not only the click. These events are not trusted, so they never count as the visitor taking over.
 */
function press(el: Element) {
  const w = el.ownerDocument.defaultView as (Window & typeof globalThis) | null;
  if (!w) return;
  const r = el.getBoundingClientRect();
  const at = { bubbles: true, cancelable: true, composed: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0, view: w };
  el.dispatchEvent(new w.PointerEvent("pointerdown", { ...at, pointerType: "mouse", isPrimary: true, buttons: 1 }));
  el.dispatchEvent(new w.MouseEvent("mousedown", { ...at, buttons: 1 }));
  el.dispatchEvent(new w.PointerEvent("pointerup", { ...at, pointerType: "mouse", isPrimary: true }));
  el.dispatchEvent(new w.MouseEvent("mouseup", at));
  (el as HTMLElement).click();
}

/** Background preloading runs through one queue, starting a little after the page has loaded. */
let bootQueue: Promise<void> =
  typeof window === "undefined"
    ? Promise.resolve()
    : new Promise((r) => {
        const go = () => window.setTimeout(r, 1800);
        if (document.readyState === "complete") go();
        else window.addEventListener("load", go, { once: true });
      });

export type LiveWindowProps = {
  src: string;
  /**
   * The width the app is laid out at, like a desktop browser window. The screen is then scaled down to fit the
   * window, so it looks exactly like the product on a laptop instead of a squeezed layout.
   */
  viewport?: number;
  /** Which tour from tours.ts walks this window. */
  tour: TourName;
  /** The still shown while the app loads (public/landing/screens/<poster>-light|dark.webp). Defaults to the tour's. */
  poster?: string;
  person: PersonKey;
  label: string;
  /** The window's size and place inside its frame, and the frame's size. */
  frame?: { width: number; height: number };
  place?: { left: number; top: number; width: number; height: number };
  /** Under 900px the frame keeps its size and slides to show this point. */
  focus?: { x: number; y: number };
  /** "compact" starts the app's sidebar as a rail, for feature windows. */
  compact?: boolean;
  /** Loop the tour (the hero); otherwise it plays once per visit to the section. */
  loop?: boolean;
  /**
   * Zoom the camera to each step, smartly: at most MAX_ZOOM, only when the whole region fits, and always showing an
   * open dialog or drawer whole. Off in the hero (the visitor can use it) and on phones (the window holds still).
   */
  camera?: boolean;
  /**
   * A small card: the app is drawn at this fixed scale and the card is a window onto it that follows the action,
   * as on a phone. The screen sits like every card's piece: 14px in, 30px down, running off the bottom.
   */
  crop?: number;
  dark?: boolean;
};

/**
 * A window running the real Warg app. A person's pointer walks a tour through it, and in feature windows a camera
 * zooms to the part that matters. The moment the visitor clicks, scrolls or types inside, the tour stops and the
 * product is theirs. Each load is a fresh private demo (lib/store.tsx). Leaving the section and coming back
 * reloads the page and plays the tour again.
 */
export function LiveWindow({
  src,
  tour: tourName,
  poster = tourName,
  person,
  label,
  frame = { width: 840, height: 680 },
  place = { left: 36, top: 36, width: 768, height: 608 },
  viewport = 1280,
  focus,
  compact = true,
  loop = false,
  camera = true,
  crop,
  dark = false,
}: LiveWindowProps) {
  const who = people[person];
  const tour = tours[tourName];
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const mover = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [visit, setVisit] = useState(0);
  const [visitor, setVisitor] = useState(false);
  /** The live app is shown only once it has fully laid out; until then the screenshot of the same screen shows. */
  const [ready, setReady] = useState(false);
  /**
   * Feature apps start only when their own section reaches the screen. Starting a whole app is heavy work, and if
   * the neighbours started early they would steal frames from the camera move of the section being watched.
   */
  const [boot, setBoot] = useState(loop);
  const loadedAt = useRef<number | null>(null);
  // Preload in the background, one app at a time, once the hero has settled, so each feature is ready before the
  // visitor reaches it, and no two apps start up together (that would steal frames from a camera move).
  useEffect(() => {
    if (boot) return;
    let cancelled = false;
    const turn = (bootQueue = bootQueue.then(
      () =>
        new Promise<void>((done) => {
          if (cancelled) return done();
          setBoot(true);
          const iframe = iframeRef.current;
          const finish = () => window.setTimeout(done, 700);
          if (!iframe) return finish();
          iframe.addEventListener("load", finish, { once: true });
          window.setTimeout(done, 8000);
        }),
    ));
    void turn;
    return () => {
      cancelled = true;
    };
  }, [boot]);
  useEffect(() => {
    if (boot) return;
    const el = root.current?.closest<HTMLElement>("[data-cue-trigger]") ?? root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) {
        setBoot(true);
        io.disconnect();
      }
    }, { rootMargin: "900px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [boot]);
  const phone = useNarrow();
  // A cropped card behaves like a phone at every width.
  const narrow = phone || crop !== undefined;
  // The panel's width on a phone, so the desktop app can be drawn at a scale that shows a real piece of it.
  const [boxW, setBoxW] = useState(360);
  useEffect(() => {
    const el = root.current;
    if (!phone || !el) return;
    const ro = new ResizeObserver(() => setBoxW(el.clientWidth || 360));
    ro.observe(el);
    return () => ro.disconnect();
  }, [phone]);
  // Phones see the desktop app, smaller and cropped at the right and bottom; desktops see it fitted to its frame.
  const k = crop ?? (phone ? Math.min(0.6, Math.max(0.38, boxW / PHONE_SPAN)) : place.width / viewport);
  // The sidebar folds to its rail on a phone, so the part of the app that matters is in view.
  const railed = compact || phone;
  // The app loads only after the page knows whether it is on a phone, so it starts with the right sidebar.
  const hydrated = useSyncExternalStore(subscribeNever, () => true, () => false);
  const at = narrow ? { left: 0, top: 0 } : { left: place.left, top: place.top };
  // The app is always laid out at its desktop size; on a phone it is shown at that size, not shrunk.
  const vh = Math.round((place.height - CHROME) / (place.width / viewport));
  const panRef = useRef<HTMLDivElement>(null);
  // On a phone the panel is exactly as tall as the app drawn in it (16px of panel above, the app running to the
  // bottom edge), so no empty panel shows under a smaller screen.
  useEffect(() => {
    const panel = root.current?.closest<HTMLElement>("[data-cue-trigger]");
    if (!phone || crop !== undefined || !panel) return;
    panel.style.height = `${Math.round(16 + vh * k)}px`;
    return () => {
      panel.style.height = "";
    };
  }, [phone, crop, vh, k]);
  /** Whether the point the pointer would rest on (an element's rect, in the app's pixels) is outside the window. */
  const outside = (r: DOMRect) => {
    const box = panRef.current?.parentElement;
    if (!box) return false;
    const x = (r.left + Math.min(r.width * 0.45, 120)) * k;
    const y = (r.top + r.height * 0.6) * k;
    return x < 8 || y < 8 || x > box.clientWidth - 24 || y > box.clientHeight - 24;
  };
  useFit(root, frame.width, frame.height, !narrow);

  // Each new visit to the section remounts the app (a fresh demo) and plays the tour from the start.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const watched = el.closest<HTMLElement>("[data-cue-trigger]") ?? el;
    // A visit counts as "came back" only after the section was seen once and then fully left the screen.
    let seen = false;
    let left = false;
    const io = new IntersectionObserver(
      ([e]) => {
        const ratio = e?.intersectionRatio ?? 0;
        if (ratio >= 0.4 && !seen) seen = true;
        if (ratio === 0 && seen) left = true;
        else if (ratio >= 0.4 && left) {
          left = false;
          setVisitor(false);
          setReady(false);
          setVisit((v) => v + 1);
        }
      },
      { threshold: [0, 0.4] },
    );
    io.observe(watched);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const iframe = iframeRef.current;
    const st = stage.current;
    const m = mover.current;
    const r0 = root.current;
    if (!iframe || !st || !m || !r0 || reduced || visitor) return;
    const watched = r0.closest<HTMLElement>("[data-cue-trigger]") ?? r0;
    let stopped = false;
    let visible = false;
    let started = false;
    let pos: Point | null = null;
    let timer: number | undefined;
    let shot = "translate(0px, 0px) scale(1)";
    /** Whether the camera is framing an open dialog or drawer. */
    let onOverlay = false;

    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        timer = window.setTimeout(resolve, ms);
      });
    const narrow = () => crop !== undefined || window.matchMedia("(max-width: 899px)").matches;

    const moveCamera = async (to: string, ms: number) => {
      if (to === shot) return;
      // Promote the stage to its own layer a frame before moving, so the move runs on the compositor.
      st.style.willChange = "transform";
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const a = st.animate([{ transform: shot }, { transform: to }], { duration: ms, easing: EASE_CAMERA, fill: "forwards" });
      shot = to;
      await a.finished.catch(() => undefined);
      // Back to a normal layer at rest, so the zoomed screen is redrawn sharp.
      st.style.willChange = "";
    };
    /**
     * Frames the region `r` (in the app's pixels) smartly: a gentle zoom, at most MAX_ZOOM, and only as far as the
     * whole region still fits with room around it. If it cannot be shown whole at a real zoom, the shot stays wide;
     * the camera never cuts the thing being read to follow the pointer.
     */
    const shotFor = (r: DOMRect, want: number) => {
      const W = frame.width;
      const H = frame.height;
      const fit = Math.min((W * 0.86) / (r.width * k), (H * 0.8) / (r.height * k));
      const s = Math.min(want, MAX_ZOOM, fit);
      if (s < MIN_ZOOM) return WIDE;
      const toStage = (x: number, y: number) => ({ x: place.left + x * k, y: place.top + CHROME + y * k });
      const c = toStage(r.left + r.width / 2, r.top + r.height / 2);
      const tx = Math.min(0, Math.max(W - W * s, W / 2 - c.x * s));
      const ty = Math.min(0, Math.max(H - H * s, H / 2 - c.y * s));
      return `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${s.toFixed(3)})`;
    };
    /**
     * The open dialog or drawer in the app, if any: it outranks the step's own region, so it is never cut. With a
     * popover open inside a drawer, the drawer is the one framed: the largest overlay on screen.
     */
    const overlay = (doc: Document | null | undefined) => {
      const area = (e: Element) => e.getBoundingClientRect().width * e.getBoundingClientRect().height;
      return [...(doc?.querySelectorAll('[role="dialog"], [role="alertdialog"]') ?? [])].filter((e) => (e as HTMLElement).getClientRects().length).sort((a, b) => area(b) - area(a))[0];
    };
    /**
     * What a shot frames. An open dialog or drawer, whole. Otherwise the largest card, row or section around the
     * element that can still be shown whole at a real zoom: as much context as fits, never a cut card.
     */
    const fitOf = (r: DOMRect) => Math.min((frame.width * 0.88) / (r.width * k), (frame.height * 0.84) / (r.height * k));
    const regionFor = (doc: Document | null | undefined, region: Element) => {
      const o = overlay(doc);
      if (o) return o;
      let best: Element | null = null;
      for (let n: Element | null = region; n && n.tagName !== "BODY" && n.id !== "main"; n = n.parentElement) {
        const r = n.getBoundingClientRect();
        const cls = typeof n.className === "string" ? n.className : "";
        const framed = n === region || n.tagName === "TR" || n.tagName === "SECTION" || (r.width >= 160 && r.height >= 36 && /rounded-(card|panel|dialog|control)|border/.test(cls));
        if (framed && fitOf(r) >= MIN_ZOOM) best = n;
      }
      return best ?? region;
    };
    /** The shot for an open overlay: a drawer runs to the screen's edge, so it is shown wide; a dialog may zoom. */
    const overlayShot = (o: Element) => {
      const r = o.getBoundingClientRect();
      return r.top <= 4 || r.bottom >= vh - 4 ? WIDE : shotFor(r, MAX_ZOOM);
    };

    const takeOver = (e: Event) => {
      if (stopped || !e.isTrusted) return;
      stopped = true;
      window.clearTimeout(timer);
      m.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" });
      void moveCamera(WIDE, 700);
      setVisitor(true);
    };
    const attach = () => {
      const w = iframe.contentWindow;
      // Only the hero can be taken over; feature windows play their tour and take no input.
      if (!w || !loop) return;
      for (const type of ["pointerdown", "wheel", "keydown", "touchstart"] as const) w.addEventListener(type, takeOver, { passive: true });
    };

    const type = async (el: Element, text: string) => {
      const w = iframe.contentWindow as (Window & typeof globalThis) | null;
      if (!w) return;
      const proto = el instanceof w.HTMLTextAreaElement ? w.HTMLTextAreaElement.prototype : w.HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
      (el as HTMLElement).focus();
      await sleep(350);
      for (let i = 1; i <= text.length && !stopped; i++) {
        setter?.call(el, text.slice(0, i));
        el.dispatchEvent(new w.Event("input", { bubbles: true }));
        await sleep(44);
      }
      await sleep(250);
    };

    const run = async () => {
      // Wait until the section is in view and the app has loaded, fonts are in, and its layout has settled.
      while (!stopped && (!visible || !iframe.getAttribute("src") || iframe.contentDocument?.readyState !== "complete" || iframe.contentDocument?.URL === "about:blank")) await sleep(200);
      await iframe.contentDocument?.fonts?.ready.catch(() => undefined);
      // Wait until the app has finished its start-up work, so nothing competes with the first camera move.
      // An app that loaded in the background a while ago is already settled; one that just loaded gets a moment.
      const age = performance.now() - (loadedAt.current ?? performance.now());
      if (age < 1200) {
        const w = iframe.contentWindow as (Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }) | null;
        await new Promise<void>((r) => (w?.requestIdleCallback ? w.requestIdleCallback(() => r(), { timeout: 500 }) : window.setTimeout(r, 500)));
      }
      if (stopped) return;
      setReady(true);
      await sleep(250);
      let i = 0;
      while (!stopped) {
        while (!stopped && (!visible || document.hidden)) await sleep(250);
        if (i >= tour.length) {
          if (!loop) break;
          i = 0;
        }
        const s = tour[i++]!;
        const doc = iframe.contentDocument;
        let el = doc ? s.find(doc) : null;
        // Wait for the app's layout to settle (fonts, the sidebar rail, data) before aiming at anything.
        for (let k = 0, last = ""; el && k < 12 && !stopped; k++) {
          const r = el.getBoundingClientRect();
          const now = `${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.width)},${Math.round(r.height)}`;
          if (now === last) break;
          last = now;
          await sleep(120);
          el = (doc ? s.find(doc) : null) ?? el;
        }
        if ((window as { __tourDebug?: boolean }).__tourDebug) {
          const rr = el?.getBoundingClientRect();
          console.log(`tour ${tourName} step ${i - 1}: ${el ? `${Math.round(rr!.left)},${Math.round(rr!.top)} ${Math.round(rr!.width)}x${Math.round(rr!.height)}` : "NOT FOUND"}`);
        }
        if (!el) {
          await sleep(300);
          continue;
        }
        if (s.act === "scroll") {
          el.scrollIntoView({ block: "center" });
          await sleep(s.wait ?? 500);
          continue;
        }
        if (s.scroll) {
          el.scrollIntoView({ block: "center" });
          await sleep(350);
          el = (doc ? s.find(doc) : null) ?? el;
        }
        if (stopped) return;
        // Where the camera goes: a named region, the element itself, or back to the wide shot. Same shot: stay.
        let nextShot = shot;
        if (camera && !narrow()) {
          if (s.shot === "wide") nextShot = WIDE;
          else if (overlay(doc)) nextShot = overlayShot(overlay(doc)!);
          else if (s.shot) {
            // Search outward from what the pointer acts on; a region named by the story is used when it is an
            // overlay-free card that fits, since it lies on the same path or is the element itself.
            const named = doc && s.shot.find ? s.shot.find(doc) : null;
            const start = named && named.contains(el) ? el : named ?? el;
            const region = regionFor(doc, start);
            nextShot = shotFor(region.getBoundingClientRect(), s.shot.zoom);
          }
        }
        // Something the layout hides (a sidebar link on a phone): act on it without a pointer to show.
        if (el.getClientRects().length === 0) {
          if (s.act === "click") press(el);
          await sleep(s.wait ?? 900);
          continue;
        }
        // On a phone the window never moves. A step whose target is outside it still happens, without the pointer.
        if (narrow() && outside(el.getBoundingClientRect())) {
          if (s.act === "click") press(el);
          if (typeof s.act === "object" && s.act) await type(el, s.act.type);
          await sleep(s.wait ?? 900);
          continue;
        }
        if (stopped) return;
        // Where the pointer goes, in the window's own coordinates (the camera moves both together).
        const r = el.getBoundingClientRect();
        const to = { x: at.left + (r.left + Math.min(r.width * 0.45, 120)) * k, y: at.top + CHROME + (r.top + r.height * 0.6) * k };
        const from = pos ?? { x: (root.current?.clientWidth ?? frame.width) * 0.86, y: (root.current?.clientHeight ?? frame.height) + 24 };
        const dist = Math.hypot(to.x - from.x, to.y - from.y);
        const duration = Math.min(760, Math.max(420, dist * 0.95));
        // Camera and pointer move at the same time, so it reads as one gesture.
        await Promise.all([
          moveCamera(nextShot, nextShot === shot ? 0 : 850),
          m
            .animate(
              arc(from, to).map((p, n, all) => ({ transform: `translate3d(${p.x}px, ${p.y}px, 0)`, opacity: pos ? 1 : Math.min(1, (n / all.length) * 4) })),
              { duration, easing: EASE_MOVE, fill: "forwards" },
            )
            .finished.catch(() => undefined),
        ]);
        pos = to;
        if (stopped) return;
        await sleep(220);
        if (s.act === "click" || (typeof s.act === "object" && s.act)) {
          body.current?.animate([{ transform: "scale(1)" }, { transform: "scale(0.88)", offset: 0.4 }, { transform: "scale(1)" }], { duration: 180 });
          await sleep(90);
          if (stopped) return;
          press(el);
        }
        if (typeof s.act === "object" && s.act) await type(el, s.act.type);
        // A press that opened a dialog or a drawer: the shot moves to show all of it before anything else happens.
        // A press that closed one: back to the wide shot, so the page it returns to is seen whole.
        if (camera && !narrow() && s.act === "click") {
          await sleep(260);
          const o = overlay(iframe.contentDocument);
          if (o) {
            await moveCamera(overlayShot(o), 700);
            onOverlay = true;
          } else if (onOverlay) {
            await moveCamera(WIDE, 700);
            onOverlay = false;
          }
        }
        await sleep(s.wait ?? 900);
      }
      // The tour is done: the pointer steps aside and the window rests on the wide shot.
      if (!stopped && pos) {
        await moveCamera(WIDE, 900);
        m.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" });
      }
    };

    const io = new IntersectionObserver(
      ([e]) => {
        visible = !!e && e.intersectionRatio >= 0.4;
        if (visible && !started) {
          started = true;
          void run();
        }
      },
      { threshold: [0, 0.4] },
    );
    io.observe(watched);
    const onLoad = () => attach();
    iframe.addEventListener("load", onLoad);
    if (iframe.contentDocument?.readyState === "complete") attach();

    return () => {
      stopped = true;
      window.clearTimeout(timer);
      io.disconnect();
      iframe.removeEventListener("load", onLoad);
      const w = iframe.contentWindow;
      if (w) for (const type of ["pointerdown", "wheel", "keydown", "touchstart"] as const) w.removeEventListener(type, takeOver);
      st.getAnimations().forEach((a) => a.cancel());
      m.getAnimations().forEach((a) => a.cancel());
      m.style.opacity = "0";
    };
    // `tour`, `frame`, `place` and the scale are fixed per window.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, visitor, visit, loop, camera, railed]);

  // Hero, once the visitor has taken over: each page they open plays its own short walk-through after they rest
  // for a moment, and again each time they come back to it. Any movement from them stops it at once.
  useEffect(() => {
    if (!loop || !visitor || reduced) return;
    const iframe = iframeRef.current;
    const m = mover.current;
    if (!iframe || !m) return;
    let lastInput = performance.now();
    // The visitor just took over on this page: it is theirs. Its demo plays again only when they come back to it.
    let path = iframe.contentWindow?.location.pathname ?? "";
    let arrived = 0;
    let played = path;
    let playing = 0;
    let pos: Point | null = null;
    let shown = false;
    let timer: number | undefined;
    const sleep = (ms: number) => new Promise<void>((r) => { timer = window.setTimeout(r, ms); });
    const hide = (ms = 160) => {
      if (!shown) return;
      shown = false;
      const at = getComputedStyle(m).transform;
      m.getAnimations().forEach((a) => a.cancel());
      m.animate([{ transform: at, opacity: 1 }, { transform: at, opacity: 0 }], { duration: ms, fill: "forwards" });
      pos = null;
    };
    const onInput = (e: Event) => {
      if (!e.isTrusted) return;
      lastInput = performance.now();
      playing++;
      hide();
    };
    const listen = () => {
      const w = iframe.contentWindow;
      if (!w) return;
      // Moving the mouse is not a request to stop; a click, scroll or key is.
      for (const t of ["pointerdown", "wheel", "keydown", "touchstart"] as const) w.addEventListener(t, onInput, { passive: true });
    };
    const play = async (p: string) => {
      const run = ++playing;
      const doc = iframe.contentDocument;
      const steps = heroPageTours.find((t) => t.match.test(p))?.steps ?? [];
      const here = () => run === playing && iframe.contentWindow?.location.pathname === p;
      for (const s of steps) {
        if (!here() || !doc) return;
        // The page may still be drawing its data: wait for the step's element rather than skip it.
        let el = s.find(doc);
        for (let t = 0; !el && t < 25 && here(); t++) {
          await sleep(100);
          el = s.find(doc);
        }
        if ((window as { __tourDebug?: boolean }).__tourDebug) console.log(`hero page ${p}: ${el ? "found" : "NOT FOUND"}`);
        if (!el || !here()) continue;
        // A section below the fold is brought into view first, the way a person would scroll to it.
        const vr = el.getBoundingClientRect();
        if (vr.top < 0 || vr.bottom > (iframe.contentWindow?.innerHeight ?? 0)) {
          el.scrollIntoView({ block: "center" });
          await sleep(320);
          if (run !== playing) return;
        }
        if (window.matchMedia(NARROW).matches && outside(el.getBoundingClientRect())) {
          if (s.act === "click" && here()) press(el);
          await sleep(s.wait ?? 1000);
          continue;
        }
        if (run !== playing) return;
        const r = el.getBoundingClientRect();
        const to = { x: at.left + (r.left + Math.min(r.width * 0.45, 120)) * k, y: at.top + CHROME + (r.top + r.height * 0.6) * k };
        const from = pos ?? { x: (root.current?.clientWidth ?? frame.width) * 0.86, y: (root.current?.clientHeight ?? frame.height) + 24 };
        await m.animate(arc(from, to).map((q, n, all) => ({ transform: `translate3d(${q.x}px, ${q.y}px, 0)`, opacity: pos ? 1 : Math.min(1, (n / all.length) * 4) })), { duration: Math.min(650, Math.max(380, Math.hypot(to.x - from.x, to.y - from.y) * 0.9)), easing: EASE_MOVE, fill: "forwards" }).finished.catch(() => undefined);
        if (run !== playing) return;
        pos = to;
        shown = true;
        await sleep(160);
        if (s.act === "click" && here()) {
          body.current?.animate([{ transform: "scale(1)" }, { transform: "scale(0.88)", offset: 0.4 }, { transform: "scale(1)" }], { duration: 180 });
          await sleep(90);
          if (here()) press(el);
        }
        await sleep(s.wait ?? 1000);
      }
      // Done: the cursor steps away. It comes back on the next page the visitor opens, or when they return here.
      if (run === playing) {
        await sleep(500);
        if (run === playing) hide(300);
      }
    };
    const tick = window.setInterval(() => {
      const p = iframe.contentWindow?.location.pathname ?? "";
      if (p !== path) {
        path = p;
        played = "";
        arrived = performance.now();
        listen();
      }
      // Each page's tour starts as soon as the page has drawn after you arrive on it (and again whenever you return).
      if (path && played !== path && performance.now() - arrived > 450 && performance.now() - lastInput > 450 && iframe.contentDocument?.readyState === "complete") {
        played = path;
        void play(path);
      }
    }, 300);
    listen();
    return () => {
      window.clearInterval(tick);
      window.clearTimeout(timer);
      playing++;
      const w = iframe.contentWindow;
      if (w) for (const t of ["pointerdown", "wheel", "keydown", "touchstart"] as const) w.removeEventListener(t, onInput);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loop, visitor, reduced, railed]);

  // Reduced motion: no tour, but the live app still replaces the screenshot once it is ready.
  useEffect(() => {
    if (!reduced) return;
    const iframe = iframeRef.current;
    if (!iframe) return;
    const show = () => window.setTimeout(() => setReady(true), 400);
    iframe.addEventListener("load", show);
    return () => iframe.removeEventListener("load", show);
  }, [reduced, visit, railed]);

  const pointer = (
          <div ref={mover} aria-hidden className="pointer-events-none absolute left-0 top-0 z-10" style={{ opacity: 0 }}>
              <div ref={body} style={{ transformOrigin: "2px 2px" }}>
                <svg width="18" height="18" viewBox="0 0 18 18" style={{ display: "block", filter: "drop-shadow(0 1px 2px rgba(0,0,0,.18))" }}>
                  <path d="M2.2 1.6 15.4 8.4c.6.3.5 1.2-.1 1.4l-5.3 1.5-2.4 5c-.3.6-1.2.6-1.4-.1L1.2 2.6c-.2-.7.4-1.3 1-1Z" fill={who.tone} stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
                </svg>
                <span className="absolute left-3.5 top-[18px] whitespace-nowrap rounded-full px-1.5 py-0.5 text-[11px] font-medium leading-[14px]" style={{ background: who.tone, color: "var(--on-solid)" }}>
                  {who.first}
                </span>
              </div>
            </div>
  );
  const shift = focus ? { ["--mx" as string]: `${-focus.x}px`, ["--my" as string]: `${-focus.y}px` } : undefined;
  return (
    <div ref={root} className={narrow ? "absolute inset-0" : "mockup-anchor"} style={narrow ? undefined : { width: frame.width, height: frame.height, ...shift }}>
      <div className="relative size-full overflow-hidden">
        <div ref={stage} className="relative size-full" style={{ transformOrigin: "0 0" }}>
          <div
            className="screen absolute overflow-hidden"
            style={{ ...(crop !== undefined ? CARD_FRAME : narrow ? { left: 16, top: 16, right: -40, bottom: -40 } : place), boxShadow: dark ? "var(--window-shadow-dark)" : "var(--window-shadow-light)" }}
          >
            <div className="relative overflow-hidden bg-app" style={{ height: narrow ? "100%" : place.height - CHROME }}>
              <div ref={panRef} className="absolute left-0 top-0" style={{ width: viewport * k, height: vh * k }}>
                {/* The same screen as a picture, so the window is never blank while the app loads. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/landing/screens/${poster}-light.webp`} alt="" aria-hidden className="browser__poster dark:hidden" style={{ width: viewport * k }} />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/landing/screens/${poster}-dark.webp`} alt="" aria-hidden className="browser__poster hidden dark:block" style={{ width: viewport * k }} />
                <iframe
                  key={`${visit}-${railed}`}
                  ref={iframeRef}
                  src={boot && hydrated ? src : undefined}
                  name={railed ? "warg-compact" : undefined}
                  title={label}
                  className="live-frame absolute left-0 top-0 border-0"
                  tabIndex={loop ? undefined : -1}
                  data-ready={ready || undefined}
                  onLoad={() => {
                    loadedAt.current = performance.now();
                  }}
                  style={{ width: viewport, height: vh, transform: `scale(${k})`, transformOrigin: "0 0", pointerEvents: loop && !narrow ? undefined : "none" }}
                />
                {narrow && pointer}
              </div>
            </div>
          </div>
          {!narrow && pointer}
        </div>
      </div>
    </div>
  );
}
