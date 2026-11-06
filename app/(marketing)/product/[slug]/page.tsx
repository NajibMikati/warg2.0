import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductPageView } from "@/components/landing/product-page";
import { Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { productPages } from "@/content/product";
import { breadcrumbs, faqPage, jsonLd, pageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return productPages.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = productPages.find((p) => p.slug === slug);
  return page ? pageMetadata({ title: page.seoTitle, description: page.description, path: `/product/${page.slug}` }) : {};
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = productPages.find((p) => p.slug === slug);
  if (!page) notFound();
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd([breadcrumbs([{ name: page.name, path: `/product/${page.slug}` }]), ...(page.faq ? [faqPage(page.faq)] : [])]) }} />
      <SiteHeader />
      <main>
        <ProductPageView page={page} />
      </main>
      <Footer />
    </>
  );
}
