import { SlackMockup } from "@/components/landing/mockups/slack-mockup";
import { LiveWindow } from "@/components/landing/live-window";
import type { PanelTone } from "@/components/landing/motion/panel";
import { Changelog, FeatureBlock, FinalCta, Footer, Hero, Highlights, InstallLine, Integrations, Pause, Team, Testimonials } from "@/components/landing/sections";
import { Flexible } from "@/components/landing/flexible";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { features, featuresShown, labels } from "@/content/landing";

/**
 * The landing page. Every window is the real Warg app, running live: the hero walks the app with no camera and
 * loops; each feature tours one real page with a camera, once per visit. Visitors can take over any of them.
 * Only the Slack thread is a drawing, because it is Slack's screen, not Warg's.
 */
export default function LandingPage() {
  const blocks: Partial<Record<string, { tone: PanelTone; window: React.ReactNode; extra?: React.ReactNode }>> = {
    approvals: { tone: "stone", window: <LiveWindow src="/agents/agt_support" tour="approvals" person="marcus" label={labels.approvals} focus={{ x: 300, y: 120 }} /> },
    money: { tone: "sage", window: <LiveWindow src="/audits" tour="money" person="daniel" label={labels.money} focus={{ x: 90, y: 40 }} dark /> },
    customers: { tone: "clay", window: <LiveWindow src="/customers/cus_7HX2Q" tour="customers" person="marcus" label={labels.customers} focus={{ x: 90, y: 40 }} dark /> },
    policies: { tone: "petrol", window: <LiveWindow src="/policies/pol_refunds" tour="policies" person="priya" label={labels.policies} focus={{ x: 90, y: 40 }} dark /> },
    slack: { tone: "ink", window: <SlackMockup />, extra: <InstallLine /> },
  };
  return (
    <>
      <SiteHeader />
      <main>
        <Hero>
          <LiveWindow
            src="/approvals"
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
          {features.filter((f) => featuresShown.includes(f.id) && blocks[f.id]).map((f, i) => {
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
        <Team />
        <Highlights />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
