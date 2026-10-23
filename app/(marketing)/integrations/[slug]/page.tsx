import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IntegrationPageView } from "@/components/landing/resource-pages";
import { Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { integrationBySlug, integrations } from "@/content/integrations";
import { breadcrumbs, jsonLd, pageMetadata } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return integrations.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const i = integrationBySlug((await params).slug);
  return i ? pageMetadata({ title: i.seoTitle, description: i.description, path: `/integrations/${i.slug}` }) : {};
}

export default async function IntegrationPage({ params }: { params: Promise<{ slug: string }> }) {
  const i = integrationBySlug((await params).slug);
  if (!i) notFound();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs([{ name: "Integrations", path: "/integrations" }, { name: i.name, path: `/integrations/${i.slug}` }])) }} />
      <SiteHeader />
      <main>
        <IntegrationPageView i={i} />
      </main>
      <Footer />
    </>
  );
}
