import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductPageView } from "@/components/landing/product-page";
import { FinalCta, Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { productPages } from "@/content/product";

export function generateStaticParams() {
  return productPages.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = productPages.find((p) => p.slug === slug);
  return page ? { title: { absolute: `Warg · ${page.name}` }, description: `${page.title} ${page.sub}` } : {};
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = productPages.find((p) => p.slug === slug);
  if (!page) notFound();
  return (
    <>
      <SiteHeader />
      <main>
        <ProductPageView page={page} />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
