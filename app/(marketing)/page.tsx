import { ApprovalsMockup } from "@/components/landing/mockups/approvals-mockup";
import { AgentsMockup } from "@/components/landing/mockups/agents-mockup";
import { AuditsMockup } from "@/components/landing/mockups/audits-mockup";
import { CodeVisual, ReadOnlyVisual, VendorsVisual } from "@/components/landing/mockups/buy-visuals";
import { CustomersMockup } from "@/components/landing/mockups/customers-mockup";
import { HeroMockup } from "@/components/landing/mockups/hero-mockup";
import { MoneyMockup } from "@/components/landing/mockups/money-mockup";
import { PoliciesMockup } from "@/components/landing/mockups/policies-mockup";
import { ShadowMockup } from "@/components/landing/mockups/shadow-mockup";
import { SlackMockup } from "@/components/landing/mockups/slack-mockup";
import type { PanelTone } from "@/components/landing/motion/panel";
import { Buy, Changelog, FeatureBlock, FinalCta, Footer, Hero, Highlights, InstallLine, Integrations, Pause, Team, Testimonials } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { features } from "@/content/landing";
import { landingAuditFigures, landingPolicyForecast, landingShadowFigures } from "@/lib/landing-figures";

/**
 * The landing page (docs/landing/05-PAGE-SPEC.md, with the owner's later direction). Text, nav and cards stay still;
 * only the product windows move. Every window renders its final state on the server, then plays once in view.
 */
export default function LandingPage() {
  const audit = landingAuditFigures();
  const forecast = landingPolicyForecast();
  const shadow = landingShadowFigures();
  const blocks: Record<string, { tone: PanelTone; mockup: React.ReactNode; extra?: React.ReactNode }> = {
    approvals: { tone: "stone", mockup: <ApprovalsMockup side="right" /> },
    agents: { tone: "mist", mockup: <AgentsMockup side="right" /> },
    money: { tone: "sage", mockup: <MoneyMockup side="right" moneyActions={audit.moneyActions} /> },
    customers: { tone: "clay", mockup: <CustomersMockup side="right" /> },
    policies: { tone: "stone", mockup: <PoliciesMockup side="right" before={forecast.before} after={forecast.after} /> },
    shadow: { tone: "petrol", mockup: <ShadowMockup side="right" figures={shadow} /> },
    slack: { tone: "ink", mockup: <SlackMockup side="right" />, extra: <InstallLine /> },
    audits: { tone: "mist", mockup: <AuditsMockup side="right" figures={audit} /> },
  };
  return (
    <>
      <SiteHeader />
      <main>
        <Hero>
          <HeroMockup />
        </Hero>
        <Integrations />
        <div className="landing-section">
          {features.map((f, i) => {
            const b = blocks[f.id]!;
            return (
              <FeatureBlock key={f.id} feature={f} tone={b.tone} flip={i % 2 === 0} extra={b.extra}>
                {b.mockup}
              </FeatureBlock>
            );
          })}
        </div>
        <Pause />
        <Testimonials />
        <Buy visuals={[<ReadOnlyVisual key="r" />, <VendorsVisual key="v" />, <CodeVisual key="c" />]} />
        <Changelog />
        <Team />
        <Highlights />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
