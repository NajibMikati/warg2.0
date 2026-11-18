import type { Metadata } from "next";

/** The public domain: crawled, and printed on share cards. */
export const SITE_HOST = "trywarg.com";
/**
 * Where the site is served today, so share images and canonical URLs resolve. On Vercel this is the production
 * domain (warg2.vercel.app now, trywarg.com as soon as it is connected), or NEXT_PUBLIC_SITE_URL when set.
 */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : `https://${SITE_HOST}`);
export const SITE_NAME = "Warg";
/**
 * The docs live on their own subdomain once it is connected (NEXT_PUBLIC_DOCS_URL, e.g. https://docs.trywarg.com);
 * until then they are served under /docs on the main site. Links inside the docs always use /docs paths: on the
 * docs host, proxy.ts serves those too.
 */
export const DOCS_HOST = `docs.${SITE_HOST}`;
export const DOCS_URL = process.env.NEXT_PUBLIC_DOCS_URL ?? `${SITE_URL}/docs`;
export const docsOnOwnHost = Boolean(process.env.NEXT_PUBLIC_DOCS_URL);
/** A docs page's public URL. */
export const docUrl = (slug: string) => (slug ? `${DOCS_URL}/${slug}` : DOCS_URL);
/** Where the main site's links to the docs point. */
export const docsHref = docsOnOwnHost ? DOCS_URL : "/docs";
/** A main-site page, linked from the docs: absolute when the docs are on their own host. */
export const siteHref = (path: string) => (docsOnOwnHost ? `${SITE_URL}${path}` : path);

export const HOME_TITLE = "Warg: Prove your AI agents are ready for production";
/** When the marketing copy and product screens were last changed; the sitemap's lastModified. */
export const CONTENT_UPDATED = "2026-11-17";
export const HOME_DESCRIPTION = "Shadow-test AI agents on live work, score every decision against real outcomes, and get audit-ready reports before you automate.";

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

/** The questions a page answers, for search results that show them. */
export function faqPage(faq: { q: string; a: string }[]) {
  return { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) };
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
