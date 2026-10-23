import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocsView } from "@/components/landing/docs-view";
import { Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { docBySlug, docPath, docs } from "@/content/docs";
import { breadcrumbs, jsonLd, pageMetadata } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return docs.map((d) => ({ slug: d.slug ? [d.slug] : [] }));
}

const find = async (params: Promise<{ slug?: string[] }>) => docBySlug((await params).slug?.join("/") ?? "");

export async function generateMetadata({ params }: { params: Promise<{ slug?: string[] }> }): Promise<Metadata> {
  const d = await find(params);
  return d ? pageMetadata({ title: d.slug ? `${d.title}: Warg docs` : "Warg documentation", description: d.description, path: docPath(d) }) : {};
}

export default async function DocPage({ params }: { params: Promise<{ slug?: string[] }> }) {
  const d = await find(params);
  if (!d) notFound();
  const crumbs = [{ name: "Docs", path: "/docs" }, ...(d.slug ? [{ name: d.title, path: docPath(d) }] : [])];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs(crumbs)) }} />
      <SiteHeader />
      <main>
        <DocsView page={d} />
      </main>
      <Footer />
    </>
  );
}
