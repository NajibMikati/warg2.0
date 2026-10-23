import type { Metadata } from "next";
import { IntegrationsIndexView } from "@/components/landing/resource-pages";
import { Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { breadcrumbs, jsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Integrations",
  description: "The agent platforms, payment systems and tools Warg works with: Decagon, Sierra, Intercom Fin, Zendesk, Salesforce, Stripe, Shopify, NetSuite and Slack.",
  path: "/integrations",
});

export default function IntegrationsPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs([{ name: "Integrations", path: "/integrations" }])) }} />
      <SiteHeader />
      <main>
        <IntegrationsIndexView />
      </main>
      <Footer />
    </>
  );
}
