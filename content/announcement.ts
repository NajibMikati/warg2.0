/**
 * The bar above the navigation on every marketing page. Change `id` with each new announcement, so visitors who
 * dismissed the last one see the new one. Set `enabled: false` to hide it.
 *
 * For a funding announcement, for example:
 *   { id: "seed-round", enabled: true, text: "Warg raises its seed round", link: { label: "Read the announcement", href: "/blog/seed-round" } }
 * (publish the post first, so the link never leads nowhere).
 */
export const announcement = {
  id: "know-which-work-ai-can-take-over",
  enabled: true,
  text: "Introducing Warg 3.0: production readiness for AI agents",
  link: { label: "Read the announcement", href: "/blog/know-which-work-ai-can-take-over" },
};

/** Runs before the first paint: shows the bar unless this announcement was dismissed, so nothing shifts. */
export const announcementScript = announcement.enabled
  ? `try{if(localStorage.getItem("warg-announce-dismissed")!==${JSON.stringify(announcement.id)})document.documentElement.setAttribute("data-announce","")}catch(e){document.documentElement.setAttribute("data-announce","")}`
  : "";
