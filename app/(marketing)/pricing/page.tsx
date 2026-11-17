import type { Metadata } from "next";
import { PricingPlans } from "@/components/landing/pricing-plans";
import { FinalCta, Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { pricing } from "@/content/landing";
import { breadcrumbs, jsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Pricing", description: `Warg pricing: start with a pilot on last month's cases. ${pricing.note}`, path: "/pricing" });

export default function PricingPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs([{ name: "Pricing", path: "/pricing" }])) }} />
      <SiteHeader />
      <main>
        <section className="landing-hero landing-container">
          <h1 className="mx-auto !max-w-none text-center text-[64px] font-normal leading-none tracking-[-0.035em] text-ink max-[767px]:text-[44px]">{pricing.title}</h1>
          <PricingPlans />
        </section>
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
