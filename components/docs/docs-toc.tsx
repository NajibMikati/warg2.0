"use client";

import { useEffect, useState } from "react";

/** The page's outline. The section being read is marked, by color only, so nothing in the column ever shifts. */
export function DocsToc({ items }: { items: { id: string; title: string }[] }) {
  const [active, setActive] = useState(items[0]?.id);
  useEffect(() => {
    const heads = items.map((t) => document.getElementById(t.id)).filter((h): h is HTMLElement => !!h);
    if (!heads.length) return;
    const pick = () => {
      // The last heading to pass the line just under the header is the section being read.
      const passed = heads.filter((h) => h.getBoundingClientRect().top <= 120).pop();
      setActive((passed ?? heads[0]!).id);
    };
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(pick);
    };
    pick();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [items]);
  return (
    <ul>
      {items.map((t) => (
        <li key={t.id}>
          <a href={`#${t.id}`} aria-current={t.id === active ? "true" : undefined}>
            {t.title}
          </a>
        </li>
      ))}
    </ul>
  );
}
