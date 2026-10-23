import type { Metadata } from "next";

/** The public site. Every canonical URL, sitemap entry and structured-data id is built from it. */
export const SITE_URL = "https://trywarg.com";
export const SITE_HOST = "trywarg.com";
export const SITE_NAME = "Warg";
export const HOME_TITLE = "Warg: Control for every AI agent";
/** When the marketing copy and product screens were last changed; the sitemap's lastModified. */
export const CONTENT_UPDATED = "2026-10-22";
export const HOME_DESCRIPTION = "Warg approves, checks and records every action your AI agents take, across Decagon, Sierra, Intercom Fin and your own. Run it free in shadow.";

/**
 * A marketing page's metadata: its title (run through the "%s | Warg" template unless `absolute`), a description
 * under 155 characters, its canonical path, and the Open Graph and Twitter tags. The share image and its alt text
 * come from the route's opengraph-image and twitter-image files.
 */
export function pageMetadata({ title, description, path, absolute = false }: { title: string; description: string; path: string; absolute?: boolean }): Metadata {
  const full = absolute ? title : `${title} | ${SITE_NAME}`;
  return {
    title: absolute ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", url: path, siteName: SITE_NAME, locale: "en_US", title: full, description },
    twitter: { card: "summary_large_image", title: full, description },
  };
}

/** Plain JSON-LD for a page, as a script tag's contents. */
export const jsonLd = (data: object) => JSON.stringify(data).replace(/</g, "\\u003c");

export function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Warg", path: "/" }, ...items].map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: `${SITE_URL}${it.path === "/" ? "" : it.path}` })),
  };
}
