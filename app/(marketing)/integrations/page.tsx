import type { Metadata } from "next";
import { IntegrationsView } from "@/components/landing/integrations-3";
import { Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { breadcrumbs, jsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Integrations",
  description: "How Warg reads cases and outcomes: files, the API and the SDK today, with Zendesk, Stripe, Shopify, NetSuite and more planned, each marked plainly.",
  path: "/integrations",
});

export default function IntegrationsPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs([{ name: "Integrations", path: "/integrations" }])) }} />
      <SiteHeader />
      <main>
        <IntegrationsView />
      </main>
      <Footer />
    </>
  );
}
