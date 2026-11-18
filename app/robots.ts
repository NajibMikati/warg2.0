import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { DOCS_HOST, SITE_HOST, SITE_URL } from "@/lib/seo";

/** The app itself, sign-in and onboarding: never in search. */
const PRIVATE = ["/sign-in", "/sign-up", "/forgot-password", "/verify", "/welcome", "/download", "/share", "/dev", "/approvals", "/decisions", "/customers", "/agents", "/policies", "/audits", "/notifications", "/settings", "/shadow", "/overview", "/queue", "/runs", "/tasks", "/cases", "/past-cases", "/reports", "/research/ai-agent-refunds"];

/** Only trywarg.com is crawled. Every other host (warg2.vercel.app, previews) asks crawlers to stay out. */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = (await headers()).get("host")?.split(":")[0] ?? "";
  if (host === DOCS_HOST) return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE_URL}/sitemap.xml` };
  if (host !== SITE_HOST) return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: PRIVATE }, sitemap: `${SITE_URL}/sitemap.xml`, host: SITE_URL };
}
