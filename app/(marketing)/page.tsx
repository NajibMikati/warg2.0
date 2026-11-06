import { SlackMockup } from "@/components/landing/mockups/slack-mockup";
import Link from "next/link";
import { LiveWindow } from "@/components/landing/live-window";
import type { PanelTone } from "@/components/landing/motion/panel";
import { Changelog, FeatureBlock, FinalCta, Footer, Hero, Highlights, InstallLine, Integrations, Pause, Testimonials } from "@/components/landing/sections";
import { Flexible } from "@/components/landing/flexible";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import type { Metadata } from "next";
import { features, featuresShown, labels } from "@/content/landing";
import { HOME_DESCRIPTION, HOME_TITLE, jsonLd, pageMetadata, SITE_NAME, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: HOME_TITLE, description: HOME_DESCRIPTION, path: "/", absolute: true });

const structured = [
  { "@context": "https://schema.org", "@type": "Organization", name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/brand/warg-mark.png`, description: HOME_DESCRIPTION, contactPoint: { "@type": "ContactPoint", contactType: "sales", url: `${SITE_URL}/contact` } },
  { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: SITE_URL, description: HOME_DESCRIPTION, publisher: { "@type": "Organization", name: SITE_NAME } },
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    url: SITE_URL,
    applicationCategory: "BusinessApplication",
    applicationSubCategory: "Financial control for AI agents",
    image: `${SITE_URL}/opengraph-image`,
    operatingSystem: "Web",
    description: HOME_DESCRIPTION,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD", description: "Run Warg in your browser." },
  },
];

/**
 * The landing page. Every window is the real Warg app, running live: the hero walks the app with no camera and
 * loops; each feature tours one real page with a camera, once per visit. Visitors can take over any of them.
 * Only the Slack thread is a drawing, because it is Slack's screen, not Warg's.
 */
export default function LandingPage() {
  const blocks: Partial<Record<string, { tone: PanelTone; window: React.ReactNode; extra?: React.ReactNode }>> = {
    approvals: { tone: "stone", window: <LiveWindow src="/agents/agt_support" tour="approvals" person="maya" label={labels.approvals} focus={{ x: 300, y: 120 }} /> },
    money: { tone: "sage", window: <LiveWindow src="/audits" tour="money" person="leah" label={labels.money} focus={{ x: 90, y: 40 }} dark /> },
    customers: { tone: "clay", window: <LiveWindow src="/customers/cus_7HX2Q" tour="customers" person="daniel" label={labels.customers} focus={{ x: 90, y: 40 }} dark /> },
    audits: {
      tone: "ink",
      window: <LiveWindow src="/audits/reports/2026-10" tour="report" person="priya" label={labels.audits} focus={{ x: 90, y: 40 }} dark />,
      extra: (
        <Link href="/blog/what-an-auditor-will-ask" className="learn-link feature-text__link mt-3">
          Read: What an auditor will ask about your AI agents <span className="arrow">→</span>
        </Link>
      ),
    },
    policies: { tone: "petrol", window: <LiveWindow src="/policies/pol_refunds" tour="policies" person="jonah" label={labels.policies} focus={{ x: 90, y: 40 }} dark /> },
    slack: { tone: "ink", window: <SlackMockup />, extra: <InstallLine /> },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <SiteHeader />
      <main>
        <Hero>
          <LiveWindow
            src="/approvals?item=act_4OH9C"
            tour="hero"
            person="priya"
            label={labels.hero}
            frame={{ width: 1300, height: 720 }}
            place={{ left: 50, top: 50, width: 1200, height: 620 }}
            focus={{ x: 560, y: 40 }}
            viewport={1360}
            compact={false}
            camera={false}
            loop
            dark
          />
        </Hero>
        <Integrations />
        <div className="landing-section">
          {featuresShown.flatMap((id) => features.filter((f) => f.id === id && blocks[f.id])).map((f, i) => {
            const b = blocks[f.id]!;
            return (
              <FeatureBlock key={f.id} feature={f} tone={b.tone} flip={i % 2 === 0} extra={b.extra}>
                {b.window}
              </FeatureBlock>
            );
          })}
        </div>
        <Flexible />
        <Pause />
        <Testimonials />
        <Changelog />
        <Highlights />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
