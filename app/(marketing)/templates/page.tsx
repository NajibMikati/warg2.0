import type { Metadata } from "next";
import { TemplatesIndexView } from "@/components/landing/resource-pages";
import { Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { breadcrumbs, jsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Policy templates for AI agents",
  description: "Ready policies for AI agents: refund approval, discounts and purchase orders, sensitive system access, promises and customer checks.",
  path: "/templates",
});

export default function TemplatesPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs([{ name: "Templates", path: "/templates" }])) }} />
      <SiteHeader />
      <main>
        <TemplatesIndexView />
      </main>
      <Footer />
    </>
  );
}
