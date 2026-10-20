import { ApprovalsMockup } from "@/components/landing/mockups/approvals-mockup";
import { AgentsMockup } from "@/components/landing/mockups/agents-mockup";
import { AuditsMockup } from "@/components/landing/mockups/audits-mockup";
import { CodeVisual, ReadOnlyVisual, VendorsVisual } from "@/components/landing/mockups/buy-visuals";
import { CustomersMockup } from "@/components/landing/mockups/customers-mockup";
import { HeroMockup } from "@/components/landing/mockups/hero-mockup";
import { MoneyMockup } from "@/components/landing/mockups/money-mockup";
import { SlackMockup } from "@/components/landing/mockups/slack-mockup";
import { Buy, FeatureBlock, FinalCta, Footer, Hero, Highlights, InstallLine, Integrations, Pause, Team, Testimonials } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { features } from "@/content/landing";
import { landingAuditFigures } from "@/lib/landing-figures";

/**
 * The landing page (docs/landing/05-PAGE-SPEC.md). Text, nav and cards stay still; only the product windows move.
 * Every window renders its final state on the server, then plays once when it comes into view.
 */
export default function LandingPage() {
  const audit = landingAuditFigures();
  const [approvals, agents, money, customers, slack, audits] = features as [(typeof features)[number], ...(typeof features)[number][]];
  return (
    <>
      <SiteHeader />
      <main>
        <Hero>
          <HeroMockup />
        </Hero>
        <Integrations />
        <div className="landing-section">
          <FeatureBlock feature={approvals} tone="stone" flip={false}>
            <ApprovalsMockup side="right" />
          </FeatureBlock>
          <FeatureBlock feature={agents!} tone="mist" flip>
            <AgentsMockup side="left" />
          </FeatureBlock>
          <FeatureBlock feature={money!} tone="sage" flip={false}>
            <MoneyMockup side="right" moneyActions={audit.moneyActions} />
          </FeatureBlock>
          <FeatureBlock feature={customers!} tone="clay" flip>
            <CustomersMockup side="left" />
          </FeatureBlock>
          <FeatureBlock feature={slack!} tone="ink" flip={false} extra={<InstallLine />}>
            <SlackMockup side="right" />
          </FeatureBlock>
          <FeatureBlock feature={audits!} tone="stone" flip>
            <AuditsMockup side="left" figures={audit} />
          </FeatureBlock>
        </div>
        <Pause />
        <Testimonials />
        <Buy visuals={[<ReadOnlyVisual key="r" />, <VendorsVisual key="v" />, <CodeVisual key="c" />]} />
        <Team />
        <Highlights />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
