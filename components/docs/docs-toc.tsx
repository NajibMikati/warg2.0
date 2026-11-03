"use client";

import { useEffect, useState } from "react";

/** The page's outline. The section being read is marked, by color only, so nothing in the column ever shifts. */
export function DocsToc({ items }: { items: { id: string; title: string; sub?: boolean }[] }) {
  const [active, setActive] = useState(items[0]?.id);
  useEffect(() => {
    const heads = items.map((t) => document.getElementById(t.id)).filter((h): h is HTMLElement => !!h);
    if (!heads.length) return;
    const pick = () => {
      // The last heading to pass the line just under the header is the section being read.
      const passed = heads.filter((h) => h.getBoundingClientRect().top <= 120).pop();
      // At the very end of the page the last section is the one being read, however short it is.
      const box = heads[0]!.closest<HTMLElement>(".dx-scroll");
      const inFrame = !!box && box.scrollHeight > box.clientHeight;
      const left = inFrame ? box.scrollHeight - box.clientHeight - box.scrollTop : document.documentElement.scrollHeight - innerHeight - scrollY;
      setActive((left < 2 ? heads.at(-1)! : (passed ?? heads[0]!)).id);
    };
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(pick);
    };
    pick();
    // Capturing hears the article's own scroller on a desktop and the window on a phone.
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [items]);
  return (
    <ul>
      {items.map((t) => (
        <li key={t.id} data-sub={t.sub || undefined}>
          <a href={`#${t.id}`} aria-current={t.id === active ? "true" : undefined}>
            {t.title}
          </a>
        </li>
      ))}
    </ul>
  );
}
