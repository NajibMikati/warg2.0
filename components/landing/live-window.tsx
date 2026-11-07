"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { people, type PersonKey } from "@/lib/mock/landing";
import { FIT_NOW } from "./motion/fit-script";
import { hitsCursor, poof } from "./motion/poof";
import { PHONE_VIDEOS, PhoneVideo } from "./phone-video";
import { useFit, useServerHtml } from "./motion/use-fit";
import { useReducedMotion } from "./motion/use-reduced-motion";
import { heroPageTours, phoneTours, tours, type TourName } from "./tours";

type Point = { x: number; y: number };

const EASE_MOVE = "cubic-bezier(.35, 0, .45, 1)";
/** How long a pointer takes over a distance: unhurried across a screen, never a dart, and a short move still reads as a move. */
const moveMs = (distance: number) => Math.min(1050, Math.max(520, 360 + distance * 0.75));
/** A soft ease-in-out: camera moves start and land gently, like a hand on a trackpad. */
const EASE_CAMERA = "cubic-bezier(0.65, 0, 0.35, 1)";
const WIDE = "translate(0px, 0px) scale(1)";
/** The camera's range: gentle zooms only, and none at all when the region would not read as a zoom. */
const MAX_ZOOM = 1.5;
const MIN_ZOOM = 1.15;
/** The most a gentle shot zooms: the Slack window's camera. */
const GENTLE_ZOOM = 1.25;
/** A zoomed shot's edge must fall in a real gap: this much empty space either side of it, in the app's pixels. */
const GAP_X = 10;
/**
 * How large the pointer and its name are drawn. A phone shows the stage's pixels at under half size, so there they
 * are drawn far larger, to read at the size of a real pointer on a phone screen.
 */
const DESK_POINTER = 1.25;
const PHONE_POINTER = 2.8;
/** What the pointer can land on, for the hover it shows: the control itself, not the text inside it. */
const HOVERABLE = 'button, a, [role="tab"], [role="menuitem"], [role="option"], [role="switch"], [role="checkbox"], [role="radio"], summary, label, tr, li';
/**
 * Inside a window the app's own hover never fires, because the pointer is drawn and not real. These do it instead,
 * the way the Slack window's button answers its pointer: a control darkens a touch under it, and dips when pressed.
 */
const DEMO_HOVER_CSS = `
[data-demo-hover]{transition:filter 120ms ease,background-color 120ms ease,transform 120ms ease}
:is(button,a,[role=tab],[role=menuitem],[role=option],[role=switch],[role=checkbox],[role=radio],summary,label)[data-demo-hover]{filter:brightness(.94)}
:is(tr,li)[data-demo-hover]{background-color:var(--hover)}
html[data-theme=dark] :is(button,a,[role=tab],[role=menuitem],[role=option],[role=switch],[role=checkbox],[role=radio],summary,label)[data-demo-hover]{filter:brightness(1.15)}
[data-demo-press]{transform:scale(.97);filter:brightness(.88)!important}
html[data-theme=dark] [data-demo-press]{filter:brightness(1.25)!important}`;
const GAP_Y = 6;

function arc(a: Point, b: Point, samples = 40): Point[] {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const c = { x: (a.x + b.x) / 2 + (-dy / len) * len * 0.05, y: (a.y + b.y) / 2 + (dx / len) * len * 0.05 };
  return Array.from({ length: samples + 1 }, (_, i) => {
    const t = i / samples;
    const u = 1 - t;
    return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
  });
}

/** The screens are shown as the platform itself: no window or browser bar above them. */
const CHROME = 0;

/** Phones and small tablets see a picture of the app (PhoneStill) instead of running it. */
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


/** The cursor goes in a puff and stays hidden, ready to be shown again as it was. */
async function vanish(mover: HTMLElement, body: HTMLElement | null, tone: string) {
  if (Number(getComputedStyle(mover).opacity) < 0.1 || !body) return;
  await poof(body, body.parentElement ?? mover, tone);
  mover.getAnimations().forEach((a) => a.cancel());
  mover.style.opacity = "0";
  body.getAnimations().forEach((a) => a.cancel());
}

/**
 * Brings an element to the middle of its scrolling box, up or down only, smoothly, as a person scrolls. Unlike
 * scrollIntoView it never moves anything sideways, so a box that is a little too wide cannot slide the page across.
 */
function scrollToCenter(el: Element) {
  const w = el.ownerDocument.defaultView;
  let box = el.parentElement;
  while (box && w) {
    const oy = w.getComputedStyle(box).overflowY;
    if ((oy === "auto" || oy === "scroll") && box.scrollHeight > box.clientHeight) break;
    box = box.parentElement;
  }
  const scroller = box ?? el.ownerDocument.scrollingElement;
  if (!scroller) return;
  const r = el.getBoundingClientRect();
  const b = box ? box.getBoundingClientRect() : { top: 0, height: w?.innerHeight ?? 0 };
  scroller.scrollTo({ top: scroller.scrollTop + (r.top + r.height / 2) - (b.top + b.height / 2), behavior: "smooth" });
}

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
  /** Where the frame slides to if a panel is too small for it. */
  focus?: { x: number; y: number };
  /** Shows a screen without the app's sidebar, for feature windows. */
  compact?: boolean;
  /** Keeps the app's sidebar minimized to its rail of icons from the first frame, for product page heroes. */
  rail?: boolean;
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
  /** The stage the phone clips are recorded on: the part of the desktop app a phone shows. The pointer stays inside it. */
  view?: { x: number; width: number };
  dark?: boolean;
};

const DEFAULT_PLACE = { left: 36, top: 36, width: 768, height: 608 };

/** A transparent pixel, so a <picture> fetches nothing at the width it does not show at. */
const NOTHING = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

/**
 * A phone gets the full desktop app, a crop of it at a readable scale, from the very first paint: no app to start and
 * nothing to swap in. CSS sizes it (landing.css, .lw-phone), so it is right before any code loads. Motion comes from
 * PhoneVideo on top, a recording whose workflow stays inside the crop, and the still is its first frame.
 */
function PhoneStill({ tour, crop, loop, dark, rail }: { tour: string; crop?: number; loop: boolean; dark: boolean; rail: boolean }) {
  const clip = rail ? `${tour}-rail` : tour;
  const eager = loop ? ({ fetchPriority: "high", loading: "eager" } as const) : ({ loading: "lazy" } as const);
  return (
    <div aria-hidden data-nosnippet className={crop === undefined ? "lw-phone" : "lw-phone lw-phone--card"}>
      <div className="lw-phone__screen bg-app" style={{ boxShadow: dark ? "var(--window-shadow-dark)" : "var(--window-shadow-light)" }}>
        <picture className="dark:hidden">
          <source media="(min-width: 900px)" srcSet={NOTHING} />
          <img src={`/landing/phone/${clip}-light.webp`} alt="" decoding="async" {...eager} />
        </picture>
        <picture className="hidden dark:block">
          <source media="(min-width: 900px)" srcSet={NOTHING} />
          <img src={`/landing/phone/${clip}-dark.webp`} alt="" decoding="async" loading="lazy" />
        </picture>
        {PHONE_VIDEOS.has(clip) && <PhoneVideo tour={clip} loop={loop} />}
      </div>
    </div>
  );
}

/** The real app on a desktop, its picture on a phone. CSS chooses before the first paint; the code only drops the other. */
export function LiveWindow(props: LiveWindowProps) {
  const phone = useNarrow();
  const { tour, crop, loop = false, dark = false, rail = false } = props;
  return (
    <>
      {!phone && (
        <div className="lw-desk">
          <DesktopWindow {...props} />
        </div>
      )}
      <PhoneStill tour={tour} crop={crop} loop={loop} dark={dark} rail={rail} />
    </>
  );
}

/**
 * A window running the real Warg app. A person's pointer walks a tour through it, and in feature windows a camera
 * zooms to the part that matters. The moment the visitor clicks, scrolls or types inside, the tour stops and the
 * product is theirs. Each load is a fresh private demo (lib/store.tsx). Leaving the section and coming back
 * reloads the page and plays the tour again.
 */
function DesktopWindow({
  src,
  tour: tourName,
  poster = tourName,
  person,
  label,
  frame = { width: 840, height: 680 },
  place = DEFAULT_PLACE,
  viewport = 1280,
  focus,
  compact = true,
  rail = false,
  loop = false,
  camera = true,
  crop,
  view,
  dark = false,
}: LiveWindowProps) {
  const who = people[person];
  // On the stage the phone clips are recorded on, the workflow is written for the part of the desktop app a phone shows.
  const phoneStage = view !== undefined;
  const pointerScale = phoneStage ? PHONE_POINTER : DESK_POINTER;
  const tour = (phoneStage && phoneTours[tourName]) || tours[tourName];
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const mover = useRef<HTMLDivElement>(null);
  /** Stops the running tour with the cursor's puff; set while a tour runs. */
  const dismissRef = useRef<(() => Promise<void>) | null>(null);
  const body = useRef<HTMLDivElement>(null);
  /** Undoes the camera's zoom on the pointer, so it stays one size as the shot moves, as a real one does on screen. */
  const counter = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [visit, setVisit] = useState(0);
  const [visitor, setVisitor] = useState(false);
  /** The live app is shown only once it has fully laid out; until then the screenshot of the same screen shows. */
  const [ready, setReady] = useState(false);
  /**
   * A feature window runs its app only while its section is near the screen: it starts a screen ahead, so it is ready
   * when the visitor arrives, and stops once they are far away. Each running window is a whole copy of the app, and
   * five of them idling below would take memory and frames from the hero the visitor is using. While stopped, its
   * picture shows, and coming back plays the tour from the start, as it always has.
   */
  const [boot, setBoot] = useState(loop);
  const loadedAt = useRef<number | null>(null);
  useEffect(() => {
    if (loop) return;
    const el = root.current?.closest<HTMLElement>("[data-cue-trigger]") ?? root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        const near = !!e?.isIntersecting;
        setBoot(near);
        if (!near) setReady(false);
      },
      { rootMargin: "100% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [loop]);
  // A cropped card is a small window onto the app, at every width.
  const narrow = crop !== undefined;
  // Only the landing's hero can be used; every other window only plays. Phones get a picture instead (PhoneStill).
  const interactive = loop && !narrow;
  const k = crop ?? place.width / viewport;
  const shell = rail ? "warg-rail" : compact ? "warg-compact" : undefined;
  const still = poster;
  // The app loads only once the page is running in the browser.
  const hydrated = useSyncExternalStore(subscribeNever, () => true, () => false);
  const serverHtml = useServerHtml();
  const at = narrow ? { left: 0, top: 0 } : { left: place.left, top: place.top };
  // The app is always laid out at its desktop size.
  const vh = Math.round((place.height - CHROME) / (place.width / viewport));
  // The app's own size: the desktop window it is laid out in, on every screen.
  const appW = viewport;
  const appH = vh;
  const panRef = useRef<HTMLDivElement>(null);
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
    /** Gentle shots, like the Slack window's camera: they crop what is around the region on purpose. */
    const gentle = new Set<string>();
    /** Whether the camera is framing an open dialog or drawer. */
    let onOverlay = false;

    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        timer = window.setTimeout(resolve, ms);
      });
    const narrow = () => crop !== undefined || window.matchMedia("(max-width: 899px)").matches;

    const zoomOf = (t: string) => Number(/scale\(([\d.]+)\)/.exec(t)?.[1] ?? 1);
    /** The pointer shrinks as the camera zooms in, by the same curve, so on screen it never changes size. */
    const keepPointerSize = (from: string, to: string, ms: number) =>
      counter.current?.animate([{ transform: `scale(${pointerScale / zoomOf(from)})` }, { transform: `scale(${pointerScale / zoomOf(to)})` }], { duration: ms, easing: EASE_CAMERA, fill: "forwards" });
    /** The control under the pointer, shown hovered until the pointer moves on. */
    let hovered: Element | null = null;
    const hoverOn = (el: Element | null) => {
      hovered?.removeAttribute("data-demo-hover");
      hovered = el ? (el.closest(HOVERABLE) ?? el) : null;
      hovered?.setAttribute("data-demo-hover", "");
    };
    const moveCamera = async (to: string, ms: number) => {
      if (to === shot) return;
      // Promote the stage to its own layer a frame before moving, so the move runs on the compositor.
      st.style.willChange = "transform";
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const a = st.animate([{ transform: shot }, { transform: to }], { duration: ms, easing: EASE_CAMERA, fill: "forwards" });
      keepPointerSize(shot, to, ms);
      shot = to;
      await a.finished.catch(() => undefined);
      // The shot is checked where it really landed: if it cuts any text, it goes back to wide.
      if (to !== WIDE && !gentle.has(to) && !clean()) {
        const back = st.animate([{ transform: to }, { transform: WIDE }], { duration: 420, easing: EASE_CAMERA, fill: "forwards" });
        keepPointerSize(to, WIDE, 420);
        shot = WIDE;
        await back.finished.catch(() => undefined);
      }
      // Back to a normal layer at rest, so the zoomed screen is redrawn sharp.
      st.style.willChange = "";
    };
    /** Every line of text in the app, as rects in its pixels: a shot's edges must not cross one. */
    const textRects = () => {
      const d = iframe.contentDocument;
      const out: { l: number; r: number; t: number; b: number }[] = [];
      if (!d?.body) return out;
      const walker = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent?.trim()) continue;
        const range = d.createRange();
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) if (r.width > 1 && r.height > 1) out.push({ l: r.left, r: r.right, t: r.top, b: r.bottom });
      }
      return out;
    };
    /**
     * Frames the region `r` (in the app's pixels) so no text is cut: a gentle zoom, at most MAX_ZOOM, with all four
     * edges of the shot falling in the gaps between columns and rows. Tries smaller zooms until the edges land clean;
     * if none does, the shot stays wide.
     */
    const shotFor = (r: DOMRect, want: number, loose = false) => {
      const W = frame.width;
      const H = frame.height;
      const texts = textRects();
      const clearX = (x: number, y0: number, y1: number) => !texts.some((t) => t.b > y0 && t.t < y1 && t.l < x + GAP_X && t.r > x - GAP_X);
      // A top or bottom edge only has to miss the text the shot actually spans across.
      const clearY = (y: number, x0: number, x1: number) => !texts.some((t) => t.t < y + GAP_Y && t.b > y - GAP_Y && t.r > x0 && t.l < x1);
      const top = Math.max(0, r.top);
      for (let s = Math.min(want, MAX_ZOOM, fitOf(r)); s >= MIN_ZOOM; s -= 0.05) {
        const spanX = W / (s * k);
        const spanY = H / (s * k);
        // Positions that keep the whole region in the shot, tried from the centred one outward.
        const ys: number[] = [];
        const yLo = r.bottom - spanY;
        const yHi = top;
        const yMid = (top + r.bottom) / 2 - spanY / 2;
        for (let d = 0; d <= Math.max(0, yHi - yLo); d += 6) ys.push(yMid - d, yMid + d);
        const xs: number[] = [];
        const xLo = r.right - spanX;
        const xHi = r.left;
        const xMid = (r.left + r.right) / 2 - spanX / 2;
        for (let d = 0; d <= Math.max(0, xHi - xLo); d += 6) xs.push(xMid - d, xMid + d);
        for (const y0 of ys) {
          if (y0 < yLo - 0.5 || y0 > yHi + 0.5) continue;
          for (const x0 of xs) {
            if (!clearY(y0, x0, x0 + spanX) || !clearY(y0 + spanY, x0, x0 + spanX)) continue;
            if (x0 < xLo - 0.5 || x0 > xHi + 0.5 || !clearX(x0, y0, y0 + spanY) || !clearX(x0 + spanX, y0, y0 + spanY)) continue;
            const tx = Math.min(0, Math.max(W - W * s, -(place.left + x0 * k) * s));
            const ty = Math.min(0, Math.max(H - H * s, -(place.top + CHROME + y0 * k) * s));
            // Held inside the frame, the shot may have moved: its edges, where they now fall, must still be clean.
            // An edge past the app's own edge shows the window's border, which cuts nothing.
            const ax0 = (-tx / s - place.left) / k;
            const ay0 = (-ty / s - place.top - CHROME) / k;
            const okX = (x: number) => x <= 0 || x >= viewport || clearX(x, ay0, ay0 + spanY);
            const okY = (y: number) => y <= 0 || y >= vh || clearY(y, ax0, ax0 + spanX);
            if (!okX(ax0) || !okX(ax0 + spanX) || !okY(ay0) || !okY(ay0 + spanY)) continue;
            return `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${s.toFixed(3)})`;
          }
        }
      }
      // No framing misses every line of text. A region the story names still gets a gentle shot, as the Slack window
      // does: centred on it, the region whole, cropping only what is around it.
      const g = Math.min(want, GENTLE_ZOOM, fitOf(r));
      if (!loose || g < 1.1) return WIDE;
      const cx = (r.left + r.right) / 2;
      const cy = (top + r.bottom) / 2;
      const tx = Math.min(0, Math.max(W - W * g, -(place.left + (cx - W / (2 * g * k)) * k) * g));
      const ty = Math.min(0, Math.max(H - H * g, -(place.top + CHROME + (cy - H / (2 * g * k)) * k) * g));
      const t = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${g.toFixed(3)})`;
      gentle.add(t);
      return t;
    };
    /**
     * Whether the shot on screen right now cuts any line of text, measured from the page itself: the window's real
     * visible edges (its frame, its panel, the screen) mapped into the app. Edges that are the window's own border
     * cut nothing.
     */
    const clean = () => {
      const z = new DOMMatrix(getComputedStyle(st).transform).a;
      if (z < 1.01) return true;
      const scr = iframe.closest(".screen")?.getBoundingClientRect();
      const box = st.parentElement?.getBoundingClientRect();
      const panel = r0.closest<HTMLElement>("[data-cue-trigger]")?.getBoundingClientRect();
      if (!scr || !box) return true;
      const l = Math.max(scr.left, box.left, panel?.left ?? -Infinity);
      const r = Math.min(scr.right, box.right, panel?.right ?? Infinity);
      const t = Math.max(scr.top, box.top, panel?.top ?? -Infinity);
      const b = Math.min(scr.bottom, box.bottom, panel?.bottom ?? Infinity);
      const fr = iframe.getBoundingClientRect();
      const sc = fr.width / iframe.offsetWidth;
      const x0 = (l - fr.left) / sc;
      const x1 = (r - fr.left) / sc;
      const y0 = (t - fr.top) / sc;
      const y1 = (b - fr.top) / sc;
      const texts = textRects();
      const crossX = (x: number, inside: boolean) => inside && texts.some((q) => q.b > y0 && q.t < y1 && q.l < x + 2 && q.r > x - 2);
      const crossY = (y: number, inside: boolean) => inside && texts.some((q) => q.t < y + 2 && q.b > y - 2 && q.r > x0 && q.l < x1);
      return !crossX(x0, l > scr.left + 0.5) && !crossX(x1, r < scr.right - 0.5) && !crossY(y0, t > scr.top + 0.5) && !crossY(y1, b < scr.bottom - 0.5);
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
     * What a shot frames, as a rect in the app's pixels: an open dialog or drawer, whole. Otherwise a card, row or
     * section around the element, but only together with everything beside it at the same height (its band): a
     * zoom crops the window's sides, so framing half a row, or one card of a row of cards, would cut the rest.
     * The largest such band that fits at a real zoom wins; if none fits, the shot stays wide.
     */
    const fitOf = (r: DOMRect) => Math.min((frame.width * 0.88) / (r.width * k), (frame.height * 0.84) / (r.height * k));
    /** The widest ancestor that is still the same row: no taller than the element plus a little padding. */
    const bandOf = (n: Element) => {
      let band = n.getBoundingClientRect();
      for (let a = n.parentElement; a && a.tagName !== "BODY"; a = a.parentElement) {
        const r = a.getBoundingClientRect();
        if (r.height > band.height * 1.35 + 12) break;
        if (r.width > band.width) band = r;
      }
      return band;
    };
    const regionFor = (doc: Document | null | undefined, region: Element): DOMRect | null => {
      const o = overlay(doc);
      if (o) return o.getBoundingClientRect();
      let best: DOMRect | null = null;
      for (let n: Element | null = region; n && n.tagName !== "BODY" && n.id !== "main"; n = n.parentElement) {
        const r = n.getBoundingClientRect();
        const cls = typeof n.className === "string" ? n.className : "";
        const framed = n === region || n.tagName === "TR" || n.tagName === "SECTION" || (r.width >= 160 && r.height >= 36 && /rounded-(card|panel|dialog|control)|border/.test(cls));
        if (!framed) continue;
        const band = bandOf(n);
        if (fitOf(band) >= MIN_ZOOM) best = band;
      }
      return best;
    };
    /** The shot for an open overlay: a drawer runs to the screen's edge, so it is shown wide; a dialog may zoom. */
    const overlayShot = (o: Element) => {
      const r = o.getBoundingClientRect();
      return r.top <= 4 || r.bottom >= vh - 4 ? WIDE : shotFor(r, MAX_ZOOM);
    };

    /**
     * The tour gives way: the cursor goes in a puff, the camera eases back out to the whole window, and only then is
     * the window handed over, since handing over clears the stage and would cut both short.
     */
    const dismiss = async () => {
      if (stopped) return;
      stopped = true;
      delete iframe.contentDocument?.documentElement.dataset.demo;
      window.clearTimeout(timer);
      await Promise.all([vanish(m, body.current, who.tone), moveCamera(WIDE, 700)]);
      setVisitor(true);
    };
    dismissRef.current = dismiss;
    // In the hero, a click, scroll or key from the visitor is them taking over.
    const takeOver = (e: Event) => {
      if (e.isTrusted) void dismiss();
    };
    const attach = () => {
      const w = iframe.contentWindow;
      // Only the hero can be taken over; feature windows play their tour and take no input.
      if (!w || !loop) return;
      for (const type of ["pointerdown", "wheel", "keydown", "touchstart"] as const) w.addEventListener(type, takeOver, { passive: true });
    };

    /** Where a point in the app's own pixels sits in the window, which is where the pointer lives. */
    const toWindow = (x: number, y: number): Point => ({ x: at.left + x * k, y: at.top + CHROME + y * k });
    /** On the phone stage the pointer and its name always stay inside the crop. */
    const inCrop = (p: Point): Point => (view ? { x: Math.max(view.x + 8, Math.min(view.x + view.width - 16 * PHONE_POINTER, p.x)), y: Math.max(8, Math.min(vh - 26 * PHONE_POINTER, p.y)) } : p);
    /** The pointer's travel to a point, as one unhurried gesture of a hand on a trackpad. */
    const travel = async (to: Point) => {
      const from = pos ?? { x: view ? view.x + view.width * 0.7 : (root.current?.clientWidth ?? frame.width) * 0.86, y: (root.current?.clientHeight ?? frame.height) + 24 };
      const dist = Math.hypot(to.x - from.x, to.y - from.y);
      // A phone draws the stage's pixels at under half size, on a far smaller screen, so the same distance takes longer to read.
      const duration = view ? Math.min(1500, Math.max(700, 450 + dist * 1.2)) : moveMs(dist);
      // Near the window's right edge the name sits to the pointer's left, so it is never cut.
      const label = body.current?.lastElementChild as HTMLElement | null;
      const edge = view ? view.x + view.width : ((narrow() ? panRef.current?.parentElement?.clientWidth : root.current?.clientWidth) ?? Infinity);
      if (label) label.style.transform = to.x > edge - 72 * pointerScale ? "translateX(calc(-100% - 22px))" : "";
      await m
        .animate(
          arc(from, to).map((q, n, all) => ({ transform: `translate3d(${q.x}px, ${q.y}px, 0)`, opacity: pos ? 1 : Math.min(1, (n / all.length) * 4) })),
          { duration, easing: EASE_MOVE, fill: "forwards" },
        )
        .finished.catch(() => undefined);
      pos = to;
    };

    /**
     * Brings the element into view the way a person would: the pointer moves over what scrolls, then the content glides
     * under it. On the phone stage it scrolls only until the element sits clear of the crop's edges; elsewhere it centres it.
     */
    const glide = async (el: Element) => {
      const w = iframe.contentWindow as (Window & typeof globalThis) | null;
      if (!w) return;
      const margin = phoneStage ? { top: 64, bottom: 72 } : { top: 24, bottom: 24 };
      const moves: { box: Element; top: number; dy: number }[] = [];
      for (let box = el.parentElement; box && box !== el.ownerDocument.documentElement; box = box.parentElement) {
        const cs = w.getComputedStyle(box);
        const canY = /(auto|scroll)/.test(cs.overflowY) && box.scrollHeight > box.clientHeight + 1;
        if (!canY) continue;
        const b = box.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        const top = Math.max(b.top, margin.top);
        const bottom = Math.min(b.bottom, vh - margin.bottom);
        let dy = 0;
        if (phoneStage) {
          if (r.top < top || r.bottom > bottom) dy = r.height > bottom - top ? r.top - top : r.top + r.height / 2 - (top + bottom) / 2;
        } else if (r.top < top || r.bottom > bottom) dy = r.top + r.height / 2 - (top + bottom) / 2;
        dy = Math.max(-box.scrollTop, Math.min(box.scrollHeight - box.clientHeight - box.scrollTop, dy));
        if (Math.abs(dy) > 1) moves.push({ box, top: box.scrollTop, dy });
      }
      if (!moves.length) return;
      // The pointer goes over the part that scrolls, near where it is headed, before anything moves.
      const b = moves[0]!.box.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const visTop = Math.max(b.top, 0);
      const visBottom = Math.min(b.bottom, vh);
      const x = Math.max(b.left + 24, Math.min(b.right - 24, r.left + Math.min(r.width * 0.45, 120)));
      const y = visTop + (visBottom - visTop) * (moves[0]!.dy > 0 ? 0.62 : 0.38);
      if (!narrow() || phoneStage) await travel(inCrop(toWindow(x, y)));
      if (stopped) return;
      await sleep(160);
      const ms = Math.min(1100, Math.max(520, Math.max(...moves.map((mv) => Math.abs(mv.dy))) * 1.3));
      const t0 = performance.now();
      await new Promise<void>((done) => {
        const frame = () => {
          const p = Math.min(1, (performance.now() - t0) / ms);
          const e = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
          for (const mv of moves) mv.box.scrollTop = mv.top + mv.dy * e;
          if (p < 1 && !stopped) requestAnimationFrame(frame);
          else done();
        };
        requestAnimationFrame(frame);
      });
      await sleep(180);
    };

    const type = async (el: Element, text: string) => {
      const w = iframe.contentWindow as (Window & typeof globalThis) | null;
      if (!w) return;
      const proto = el instanceof w.HTMLTextAreaElement ? w.HTMLTextAreaElement.prototype : w.HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
      // A focused field opens a phone's keyboard and stops the page scrolling, so on a phone the text just appears.
      if (!narrow()) (el as HTMLElement).focus();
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
      // The story's presses are not keyboard focus, so the app draws no focus rings while it plays (globals.css).
      if (iframe.contentDocument) {
        iframe.contentDocument.documentElement.dataset.demo = "true";
        const hover = iframe.contentDocument.createElement("style");
        hover.textContent = DEMO_HOVER_CSS;
        iframe.contentDocument.head.appendChild(hover);
      }
      // The app's toast lands inside the crop, not past its right edge.
      if (view && iframe.contentDocument) {
        const style = iframe.contentDocument.createElement("style");
        style.textContent = `[data-sonner-toaster]{transform:translateX(${view.x + view.width - viewport}px)!important}`;
        iframe.contentDocument.head.appendChild(style);
      }
      // On a phone nothing in the window may take focus, not even a field the app focuses itself.
      if (narrow())
        iframe.contentDocument?.addEventListener(
          "focusin",
          (e) => {
            const t = e.target as HTMLElement;
            if (t.matches?.("input, textarea, select, [contenteditable]")) t.blur();
          },
          true,
        );
      // Wait until the app has finished its start-up work, so nothing competes with the first camera move.
      // An app that loaded in the background a while ago is already settled; one that just loaded gets a moment.
      const age = performance.now() - (loadedAt.current ?? performance.now());
      if (age < 1200) {
        const w = iframe.contentWindow as (Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }) | null;
        await new Promise<void>((r) => (w?.requestIdleCallback ? w.requestIdleCallback(() => r(), { timeout: 500 }) : window.setTimeout(r, 500)));
      }
      if (stopped) return;
      setReady(true);
      // The recording stage holds the tour until the recorder has taken over the clock.
      while (!stopped && (window as { __tourHold?: boolean }).__tourHold) await sleep(50);
      await sleep(250);
      let i = 0;
      while (!stopped) {
        while (!stopped && (!visible || document.hidden)) await sleep(250);
        if (i >= tour.length) {
          if (!loop) break;
          i = 0;
        }
        const s = tour[i++]!;
        let doc = iframe.contentDocument;
        let el = doc ? s.find(doc) : null;
        // A page the last step opened may still be drawing: wait for what this step needs, briefly, before skipping it.
        for (let t = 0; !el && t < 12 && !stopped; t++) {
          await sleep(200);
          doc = iframe.contentDocument;
          el = doc ? s.find(doc) : null;
        }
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
          if (view) (window as Window & { __tourLog?: unknown[] }).__tourLog?.push({ step: tour.indexOf(s), missing: true });
          await sleep(300);
          continue;
        }
        // Anything out of view is scrolled to by the pointer, on every screen, never jumped to.
        if (s.act === "scroll") {
          if (el.getClientRects().length) await glide(el);
          await sleep(s.wait ?? 500);
          continue;
        }
        if (el.getClientRects().length && (phoneStage || s.scroll)) {
          await glide(el);
          el = (doc ? s.find(doc) : null) ?? el;
        }
        if (stopped) return;
        // Where the camera goes: a named region, the element itself, or back to the wide shot. Same shot: stay.
        let nextShot = shot;
        if (camera && !narrow()) {
          if (s.shot === "wide") nextShot = WIDE;
          else if (s.shot?.find) {
            // A region the story names, framed gently on its own (inside a drawer too): the search moves every edge
            // into a gap between lines of text, and stays wide when no such framing exists.
            const named = doc ? s.shot.find(doc) : null;
            // Inside a centred dialog the framing stays strict; on the page or in a drawer it may be gentle.
            const box = named?.closest('[role="dialog"], [role="alertdialog"]');
            const br = box?.getBoundingClientRect();
            const loose = !box || (named !== box && !!br && (br.top <= 4 || br.bottom >= vh - 4));
            nextShot = named ? shotFor(named.getBoundingClientRect(), s.shot.zoom, loose) : overlay(doc) ? overlayShot(overlay(doc)!) : WIDE;
          } else if (overlay(doc)) nextShot = overlayShot(overlay(doc)!);
          else if (s.shot) {
            // Search outward from what the pointer acts on; a region named by the story is used when it is an
            // overlay-free card that fits, since it lies on the same path or is the element itself.
            const named = doc && s.shot.find ? s.shot.find(doc) : null;
            const start = named && named.contains(el) ? el : named ?? el;
            const region = regionFor(doc, start);
            nextShot = region ? shotFor(region, s.shot.zoom) : WIDE;
          }
        }
        // Something the layout hides (a sidebar link on a phone): act on it without a pointer to show.
        if (el.getClientRects().length === 0) {
          if ((window as { __tourDebug?: boolean }).__tourDebug) console.log(`tour ${tourName} step ${tour.indexOf(s)}: SILENT hidden ${s.act}`);
          if (s.act === "click") press(el);
          await sleep(s.wait ?? 900);
          continue;
        }
        // On a phone the window never moves. A step whose target is outside it still happens, without the pointer.
        if (narrow() && outside(el.getBoundingClientRect())) {
          if ((window as { __tourDebug?: boolean }).__tourDebug) console.log(`tour ${tourName} step ${tour.indexOf(s)}: SILENT outside ${s.act}`);
          if (s.act === "click") press(el);
          if (typeof s.act === "object" && s.act) await type(el, s.act.type);
          await sleep(s.wait ?? 900);
          continue;
        }
        if (stopped) return;
        // Where the pointer goes, in the window's own coordinates (the camera moves both together).
        const r = el.getBoundingClientRect();
        // On the phone stage it aims at the part of the element inside the crop.
        const seenLeft = view ? Math.max(r.left, view.x) : r.left;
        const seenWidth = view ? Math.min(r.right, view.x + view.width) - seenLeft : r.width;
        const aim = { x: at.left + (seenLeft + Math.min(seenWidth * 0.45, 120)) * k, y: at.top + CHROME + (r.top + r.height * 0.6) * k };
        // On the phone stage the pointer and its name always stay inside the crop. The recorder checks that this changed nothing.
        const to = inCrop(aim);
        if (view) (window as Window & { __tourLog?: unknown[] }).__tourLog?.push({ step: tour.indexOf(s), act: typeof s.act === "object" ? "type" : s.act, aim, to, left: r.left, right: r.right, top: r.top, bottom: r.bottom });
        // Camera and pointer move at the same time, so it reads as one gesture.
        hoverOn(null);
        await Promise.all([moveCamera(nextShot, nextShot === shot ? 0 : 850), travel(to)]);
        if (stopped) return;
        hoverOn(el);
        await sleep(220);
        if (s.act === "click" || (typeof s.act === "object" && s.act)) {
          body.current?.animate([{ transform: "scale(1)" }, { transform: "scale(0.88)", offset: 0.4 }, { transform: "scale(1)" }], { duration: 180 });
          // Every press leaves a ripple where it landed, so the click reads even when the change it causes is small.
          {
            const ring = document.createElement("span");
            ring.style.cssText = "position:absolute;left:-14px;top:-14px;width:28px;height:28px;border-radius:50%;background:var(--accent);pointer-events:none;";
            m.appendChild(ring);
            void ring.animate([{ transform: "scale(0.35)", opacity: 0.4 }, { transform: "scale(1.5)", opacity: 0 }], { duration: 420, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }).finished.then(() => ring.remove()).catch(() => ring.remove());
          }
          await sleep(90);
          if (stopped) return;
          // The press is about to change the page: pull back to the wide shot as it lands, so the result arrives
          // whole instead of reflowing under a zoom. Presses inside a dialog keep the dialog's shot.
          if (camera && !narrow() && shot !== WIDE && !el.closest('[role="dialog"], [role="alertdialog"]')) void moveCamera(WIDE, 520);
          const pressed = hovered;
          pressed?.setAttribute("data-demo-press", "");
          window.setTimeout(() => pressed?.removeAttribute("data-demo-press"), 140);
          press(el);
        }
        if (typeof s.act === "object" && s.act) await type(el, s.act.type);
        // A press that opened a dialog or a drawer: the shot moves to show all of it before anything else happens.
        // A press that closed one: back to the wide shot, so the page it returns to is seen whole.
        if (camera && !narrow() && s.act === "click") {
          // Dialogs scale in: frame one only once it is fully open. Meanwhile, anything the press changed under a
          // zoom (a toast, a scroll, a new page) sends the shot wide at once.
          for (let t = 0; t < 4 && !stopped; t++) {
            await sleep(115);
            const open = overlay(iframe.contentDocument);
            // A dialog that just closed, or a result toast landing, hands the shot back to the page, wide.
            const landed = !!iframe.contentDocument?.querySelector("[data-sonner-toast]");
            if ((onOverlay && !open) || (landed && shot !== WIDE)) {
              onOverlay = false;
              await moveCamera(WIDE, 420);
            } else if (shot !== WIDE && !open && !gentle.has(shot) && !clean()) await moveCamera(WIDE, 420);
          }
          const o = overlay(iframe.contentDocument);
          if (o) {
            await moveCamera(overlayShot(o), 700);
            onOverlay = true;
          } else if (onOverlay) {
            await moveCamera(WIDE, 700);
            onOverlay = false;
          }
        }
        // The page may change under the shot (a list filtered, a row grew, a new page drew): it is checked as the
        // step plays out, and goes wide the moment it would cut text.
        const settle = async (ms: number) => {
          for (let left = ms; left > 0 && !stopped; left -= 120) {
            await sleep(Math.min(120, left));
            if (!camera || narrow() || shot === WIDE) continue;
            const open = overlay(iframe.contentDocument);
            const landed = !!iframe.contentDocument?.querySelector("[data-sonner-toast]");
            if ((onOverlay && !open) || (landed && !open) || (!gentle.has(shot) && !clean())) {
              onOverlay = false;
              await moveCamera(WIDE, 450);
            }
          }
        };
        await settle(s.wait ?? 900);
      }
      // The tour is done: the pointer steps aside and the window rests on the wide shot.
      hoverOn(null);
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
      dismissRef.current = null;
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
  }, [reduced, visitor, visit, loop, camera, shell]);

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
      // Interrupted, it goes in a puff; finishing on its own, it fades (hide).
      if (shown) {
        shown = false;
        pos = null;
        void vanish(m, body.current, who.tone);
      }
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
          scrollToCenter(el);
          await sleep(320);
          if (run !== playing) return;
        }
        // Something the layout hides, like a sidebar link on a bare screen: it happens, with no pointer to show.
        if (!el.getBoundingClientRect().width || (window.matchMedia(NARROW).matches && outside(el.getBoundingClientRect()))) {
          if (s.act === "click" && here()) press(el);
          await sleep(s.wait ?? 1000);
          continue;
        }
        if (run !== playing) return;
        const r = el.getBoundingClientRect();
        const to = { x: at.left + (r.left + Math.min(r.width * 0.45, 120)) * k, y: at.top + CHROME + (r.top + r.height * 0.6) * k };
        const from = pos ?? { x: view ? view.x + view.width * 0.7 : (root.current?.clientWidth ?? frame.width) * 0.86, y: (root.current?.clientHeight ?? frame.height) + 24 };
        await m.animate(arc(from, to).map((q, n, all) => ({ transform: `translate3d(${q.x}px, ${q.y}px, 0)`, opacity: pos ? 1 : Math.min(1, (n / all.length) * 4) })), { duration: moveMs(Math.hypot(to.x - from.x, to.y - from.y)), easing: EASE_MOVE, fill: "forwards" }).finished.catch(() => undefined);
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
  }, [loop, visitor, reduced, shell]);

  // Reduced motion: no tour, but the live app still replaces the screenshot once it is ready.
  useEffect(() => {
    if (!reduced) return;
    const iframe = iframeRef.current;
    if (!iframe) return;
    const show = () => window.setTimeout(() => setReady(true), 400);
    iframe.addEventListener("load", show);
    return () => iframe.removeEventListener("load", show);
  }, [reduced, visit, shell]);

  const pointer = (
          <div ref={mover} aria-hidden className="pointer-events-none absolute left-0 top-0 z-10" style={{ opacity: 0 }}>
              <div ref={counter} style={{ transformOrigin: "2px 2px", transform: `scale(${pointerScale})` }}>
              <div ref={body} style={{ transformOrigin: "2px 2px" }}>
                <svg width="18" height="18" viewBox="0 0 18 18" style={{ display: "block", filter: "drop-shadow(0 1px 2px rgba(0,0,0,.18))" }}>
                  <path d="M2.2 1.6 15.4 8.4c.6.3.5 1.2-.1 1.4l-5.3 1.5-2.4 5c-.3.6-1.2.6-1.4-.1L1.2 2.6c-.2-.7.4-1.3 1-1Z" fill={who.tone} stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
                </svg>
                <span className="absolute left-3.5 top-[18px] whitespace-nowrap rounded-full px-1.5 py-0.5 text-[11px] font-medium leading-[14px]" style={{ transition: "transform 240ms cubic-bezier(.23, 1, .32, 1)", background: who.tone, color: "var(--on-solid)" }}>
                  {who.first}
                </span>
              </div>
              </div>
            </div>
  );
  const shift = focus ? { ["--mx" as string]: `${-focus.x}px`, ["--my" as string]: `${-focus.y}px` } : undefined;
  return (
    <>
      <div
      ref={root}
      data-fit={crop === undefined ? "live" : undefined}
      data-nosnippet
      data-fit-w={frame.width}
      data-fit-h={frame.height}
      data-fit-vh={vh}
      suppressHydrationWarning
      className={narrow ? "absolute inset-0" : "mockup-anchor"}
      style={narrow ? { pointerEvents: "none" } : { width: frame.width, height: frame.height, ...shift }}
      // A window that takes no input still notices a click on its cursor: the cursor goes, and the tour with it.
      onPointerDown={(e) => {
        if (hitsCursor(body.current, e.clientX, e.clientY)) void dismissRef.current?.();
      }}
      // A cropped card is a picture that plays: nothing in it can be tapped, scrolled or focused.
      inert={narrow || undefined}
    >
      <div className="relative size-full overflow-hidden">
        <div ref={stage} className="relative size-full" style={{ transformOrigin: "0 0" }}>
          <div
            className="screen absolute overflow-hidden"
            style={{ ...(crop !== undefined ? CARD_FRAME : place), boxShadow: dark ? "var(--window-shadow-dark)" : "var(--window-shadow-light)" }}
          >
            <div className="relative overflow-hidden bg-app" style={{ height: narrow ? "100%" : place.height - CHROME }}>
              <div ref={panRef} className="absolute left-0 top-0" style={{ width: appW * k, height: appH * k }}>
                {/* The same screen as a picture, so the window is never blank while the app loads. */}
                <picture>
                  <source media="(max-width: 899px)" srcSet={NOTHING} />
                  { }
                  <img src={`/landing/screens/${still}-light.webp`} alt="" aria-hidden {...(loop ? { fetchPriority: "high" as const } : { loading: "lazy" as const })} decoding="async" className="browser__poster dark:hidden" style={{ width: appW * k }} />
                </picture>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/landing/screens/${still}-dark.webp`} alt="" aria-hidden loading="lazy" decoding="async" className="browser__poster hidden dark:block" style={{ width: appW * k }} />
                <iframe
                  key={`${visit}-${shell}`}
                  ref={iframeRef}
                  src={boot && hydrated ? src : undefined}
                  name={shell}
                  title={label}
                  className="live-frame absolute left-0 top-0 border-0"
                  tabIndex={interactive ? undefined : -1}
                  data-ready={ready || undefined}
                  onLoad={() => {
                    loadedAt.current = performance.now();
                  }}
                  style={{ width: appW, height: appH, transform: `scale(${k})`, transformOrigin: "0 0", pointerEvents: interactive ? undefined : "none" }}
                />
                {narrow && pointer}
              </div>
            </div>
          </div>
          {!narrow && pointer}
        </div>
      </div>
      </div>
      {/* Sized as the page is parsed, before its first paint, so the window never shrinks into place. */}
      {serverHtml && crop === undefined && <script dangerouslySetInnerHTML={{ __html: FIT_NOW }} />}
    </>
  );
}
