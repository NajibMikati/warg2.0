import type { Metadata, ResolvingMetadata } from "next";
import { notFound } from "next/navigation";
import { DocsShell } from "@/components/docs/docs-shell";
import { allDocs, findDoc } from "@/content/docs-nav";
import { breadcrumbs, docUrl, jsonLd, SITE_NAME } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return allDocs.map((d) => ({ slug: d.slug ? d.slug.split("/") : [] }));
}

const find = async (params: Promise<{ slug?: string[] }>) => findDoc((await params).slug?.join("/") ?? "");

export async function generateMetadata({ params }: { params: Promise<{ slug?: string[] }> }, parent: ResolvingMetadata): Promise<Metadata> {
  const d = await find(params);
  if (!d) return {};
  const name = d.slug.startsWith("api/") && !/\bapi\b/i.test(d.title) ? `${d.title} API` : d.title;
  const title = d.slug ? `${name} | Warg docs` : "Warg documentation";
  const url = docUrl(d.slug);
  // Setting openGraph and twitter here would otherwise drop the share card in the folder above.
  const inherited = await parent;
  return {
    title: { absolute: title },
    description: d.description,
    alternates: { canonical: url, types: { "text/markdown": `${url.replace(/\/$/, "")}.md` } },
    robots: d.draft ? { index: false, follow: true } : undefined,
    openGraph: { type: "website", url, siteName: `${SITE_NAME} docs`, title, description: d.description, images: inherited.openGraph?.images },
    twitter: { card: "summary_large_image", title, description: d.description, images: inherited.twitter?.images },
  };
}

export default async function DocPage({ params }: { params: Promise<{ slug?: string[] }> }) {
  const d = await find(params);
  if (!d) notFound();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs([{ name: "Docs", path: "/docs" }, ...(d.slug ? [{ name: d.title, path: `/docs/${d.slug}` }] : [])])) }} />
      <main>
        <DocsShell page={d} />
      </main>
    </>
  );
}
