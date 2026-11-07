/**
 * A cursor vanishing in a puff, the way it goes when someone clicks it or takes over: it swells a little, softens and
 * fades, and a few small puffs burst out from its tip. `body` is what is drawn (the arrow and its name), `host` the
 * element the puffs are placed in, at the cursor's tip (its own origin). Resolves when it has gone.
 */
export async function poof(body: HTMLElement, host: HTMLElement, tone: string): Promise<void> {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    await body.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: "forwards" }).finished.catch(() => undefined);
    return;
  }
  const PUFFS = 7;
  const made: HTMLElement[] = [];
  for (let i = 0; i < PUFFS; i++) {
    const a = (i / PUFFS) * Math.PI * 2 + 0.35;
    const d = 14 + (i % 3) * 5;
    const s = 5 + (i % 2) * 3;
    const p = document.createElement("span");
    p.style.cssText = `position:absolute;left:${4 - s / 2}px;top:${6 - s / 2}px;width:${s}px;height:${s}px;border-radius:9999px;background:${tone};pointer-events:none;`;
    host.appendChild(p);
    made.push(p);
    p.animate(
      [
        { transform: "translate(0, 0) scale(0.6)", opacity: 0.9 },
        { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px) scale(1.1)`, opacity: 0.5, offset: 0.55 },
        { transform: `translate(${Math.cos(a) * d * 1.35}px, ${Math.sin(a) * d * 1.35}px) scale(0.2)`, opacity: 0 },
      ],
      { duration: 420, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "forwards" },
    );
  }
  await body
    .animate(
      [
        { transform: "scale(1)", opacity: 1, filter: "blur(0px)" },
        { transform: "scale(1.3)", opacity: 0.55, filter: "blur(1.5px)", offset: 0.45 },
        { transform: "scale(0.6)", opacity: 0, filter: "blur(4px)" },
      ],
      { duration: 300, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "forwards" },
    )
    .finished.catch(() => undefined);
  window.setTimeout(() => made.forEach((p) => p.remove()), 160);
}

/** Whether a click landed on a drawn cursor, with a little room around it so it is easy to hit. */
export function hitsCursor(body: HTMLElement | null, x: number, y: number) {
  if (!body) return false;
  // The arrow and its name tag: the tag is placed absolutely, so it is measured on its own.
  return [body, ...body.children].some((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && x >= r.left - 10 && x <= r.right + 10 && y >= r.top - 10 && y <= r.bottom + 10;
  });
}
