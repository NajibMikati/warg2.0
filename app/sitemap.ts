import type { MetadataRoute } from "next";
import { blog } from "@/content/blog";
import { changelog } from "@/content/changelog";
import { allDocs } from "@/content/docs-nav";
import { productPages } from "@/content/product";
import { CONTENT_UPDATED, docUrl, SITE_URL } from "@/lib/seo";

/** Every public page that returns 200, and nothing else: no app routes, no sign-in, no drafts. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    ...productPages.map((p) => `/product/${p.slug}`),
    "/integrations",
    "/templates",
    "/changelog",
    ...changelog.filter((c) => !c.era).map((c) => `/changelog/${c.slug}`),
    "/blog",
    ...blog.filter((b) => !b.archived).map((b) => `/blog/${b.slug}`),
    "/pricing",
    "/contact",
  ];
  const site = paths.map((path) => ({ url: `${SITE_URL}${path === "/" ? "" : path}`, lastModified: CONTENT_UPDATED, changeFrequency: "monthly" as const, priority: path === "/" ? 1 : 0.7 }));
  // Written docs pages only; drafts stay out of search until they are written.
  const docsPages = allDocs.filter((d) => !d.draft).map((d) => ({ url: docUrl(d.slug), lastModified: CONTENT_UPDATED, changeFrequency: "monthly" as const, priority: 0.6 }));
  return [...site, ...docsPages];
}
