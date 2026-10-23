import type { MetadataRoute } from "next";
import { blog } from "@/content/blog";
import { changelog } from "@/content/changelog";
import { docPath, docs } from "@/content/docs";
import { integrations } from "@/content/integrations";
import { productPages } from "@/content/product";
import { templates } from "@/content/templates";
import { CONTENT_UPDATED, SITE_URL } from "@/lib/seo";

/** Every public page that returns 200, and nothing else: no app routes, no sign-in, no drafts. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    ...productPages.map((p) => `/product/${p.slug}`),
    "/integrations",
    ...integrations.map((i) => `/integrations/${i.slug}`),
    "/templates",
    ...templates.map((t) => `/templates/${t.slug}`),
    ...docs.map(docPath),
    "/changelog",
    ...changelog.map((c) => `/changelog/${c.slug}`),
    "/blog",
    ...blog.map((b) => `/blog/${b.slug}`),
    "/pricing",
    "/contact",
  ];
  return paths.map((path) => ({ url: `${SITE_URL}${path === "/" ? "" : path}`, lastModified: CONTENT_UPDATED, changeFrequency: "monthly", priority: path === "/" ? 1 : 0.7 }));
}
