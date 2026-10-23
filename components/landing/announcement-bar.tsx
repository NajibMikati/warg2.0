"use client";

import Link from "next/link";
import { announcement } from "@/content/announcement";

/** The bar above the navigation. Hidden by CSS until the inline script (announcementScript) says to show it. */
export function AnnouncementBar() {
  if (!announcement.enabled) return null;
  const dismiss = () => {
    try {
      localStorage.setItem("warg-announce-dismissed", announcement.id);
    } catch {}
    document.documentElement.removeAttribute("data-announce");
  };
  return (
    <div className="announce" role="region" aria-label="Announcement">
      <Link href={announcement.link.href} className="announce__link">
        <span>{announcement.text}</span>
        <span aria-hidden className="announce__sep" />
        <span className="announce__cta">
          {announcement.link.label} <span className="arrow">→</span>
        </span>
      </Link>
      <button type="button" className="announce__close" aria-label="Dismiss announcement" onClick={dismiss}>
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
          <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  );
}
