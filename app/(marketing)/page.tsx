import Link from "next/link";
import { LiveWindow } from "@/components/landing/live-window";
import type { PanelTone } from "@/components/landing/motion/panel";
import { Changelog, FeatureBlock, FinalCta, Footer, Hero, Highlights, InstallLine, Integrations, Pause, Testimonials } from "@/components/landing/sections";
import { SHOWCASE } from "@/lib/tasks";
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
    applicationSubCategory: "Shadow testing for AI on real work",
    image: `${SITE_URL}/opengraph-image`,
    operatingSystem: "Web",
    description: HOME_DESCRIPTION,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD", description: "Run Warg in your browser." },
  },
];

/**
 * The landing page. Every window is the real Warg app, running live: the hero walks the app with no camera and
 * loops; each of the four parts of the product tours one real page with a camera, once per visit. Visitors can take
 * over the hero. Every figure in a window is computed by Warg's engine from the demo's cases.
 */
export default function LandingPage() {
  const blocks: Partial<Record<string, { tone: PanelTone; window: React.ReactNode; extra?: React.ReactNode }>> = {
    lastMonth: { tone: "stone", window: <LiveWindow src="/past-cases" tour="pastCases" person="priya" label={labels.lastMonth} focus={{ x: 90, y: 40 }} /> },
    beside: { tone: "sage", window: <LiveWindow src={`/cases/${SHOWCASE.aiWrong}`} tour="beside" person="maya" label={labels.beside} focus={{ x: 90, y: 40 }} dark /> },
    graded: { tone: "clay", window: <LiveWindow src="/cases?task=tsk_refunds" tour="graded" person="leah" label={labels.graded} focus={{ x: 90, y: 40 }} dark /> },
    verdict: {
      tone: "ink",
      window: <LiveWindow src="/reports" tour="verdict" person="priya" label={labels.verdict} focus={{ x: 90, y: 40 }} dark />,
      extra: (
        <>
          <Link href="/blog/know-which-work-ai-can-take-over" className="learn-link feature-text__link mt-3">
            Read: Know which work AI can take over <span className="arrow">→</span>
          </Link>
          <InstallLine />
        </>
      ),
    },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structured) }} />
      <SiteHeader />
      <main>
        <Hero>
          <LiveWindow
            src="/tasks"
            tour="tasksHero"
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
