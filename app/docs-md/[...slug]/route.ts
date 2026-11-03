import { pageMarkdown } from "@/content/docs-markdown";
import { allDocs, findDoc } from "@/content/docs-nav";

export const dynamic = "force-static";
export const dynamicParams = false;

/** Every docs page as Markdown. proxy.ts sends /docs/<page>.md here, and "index" is the docs home. */
export function generateStaticParams() {
  return allDocs.map((d) => ({ slug: d.slug ? d.slug.split("/") : ["index"] }));
}

export async function GET(_: Request, { params }: { params: Promise<{ slug: string[] }> }) {
  const slug = (await params).slug.join("/");
  const page = findDoc(slug === "index" ? "" : slug);
  if (!page) return new Response("Not found", { status: 404 });
  return new Response(pageMarkdown(page), { headers: { "Content-Type": "text/markdown; charset=utf-8", "X-Robots-Tag": "noindex" } });
}
