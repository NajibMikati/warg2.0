import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TemplatePageView } from "@/components/landing/resource-pages";
import { Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { templateBySlug, templates } from "@/content/templates";
import { getPolicy } from "@/lib/data";
import { breadcrumbs, jsonLd, pageMetadata } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return templates.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const t = templateBySlug((await params).slug);
  return t ? pageMetadata({ title: t.seoTitle, description: t.description, path: `/templates/${t.slug}` }) : {};
}

export default async function TemplatePage({ params }: { params: Promise<{ slug: string }> }) {
  const t = templateBySlug((await params).slug);
  if (!t) notFound();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs([{ name: "Templates", path: "/templates" }, { name: getPolicy(t.policyId)?.name ?? t.slug, path: `/templates/${t.slug}` }])) }} />
      <SiteHeader />
      <main>
        <TemplatePageView t={t} />
      </main>
      <Footer />
    </>
  );
}
