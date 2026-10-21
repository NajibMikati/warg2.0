import Link from "next/link";
import { cta, hero } from "@/content/landing";
import { productCta, type ProductPage, type ProductSlug } from "@/content/product";
import { LiveWindow } from "./live-window";
import { SlackMockup } from "./mockups/slack-mockup";
import { Panel } from "./motion/panel";
import { AgentsSections } from "./product/agents";
import { ApprovalsSections } from "./product/approvals";
import { CustomersSections } from "./product/customers";
import { MoneySections } from "./product/money";
import { PoliciesSections } from "./product/policies";
import { ReportsSections } from "./product/reports";
import { ShadowSections } from "./product/shadow";
import { SlackSections } from "./product/slack";

/** Each product's own story below the opening, built from the app's real data. */
const SECTIONS: Record<ProductSlug, () => React.ReactNode> = {
  approvals: ApprovalsSections,
  agents: AgentsSections,
  policies: PoliciesSections,
  customers: CustomersSections,
  money: MoneySections,
  reports: ReportsSections,
  shadow: ShadowSections,
  slack: SlackSections,
};

/** Dark panels hold the stronger window shadow. */
const DARK_TONES = new Set(["petrol", "ink", "sage", "clay"]);

/**
 * A product page. The opening is Cursor's: the product's name, a title running into a grey line, the buttons, and
 * the real app playing this product's story. Then the product's own sections, its questions, and its own last line.
 */
export function ProductPageView({ page }: { page: ProductPage }) {
  const w = page.window;
  const Sections = SECTIONS[page.slug];
  return (
    <>
      <section className="landing-hero landing-container" aria-labelledby="product-title">
        <p className="product-eyebrow">{page.name}</p>
        <h1 id="product-title" className="product-title">
          <span className="text-ink">{page.title}</span> <span className="text-ink-secondary">{page.sub}</span>
        </h1>
        <div className="landing-hero__ctas">
          <Link href={productCta.href} className="pill pill--filled pill--lg">
            {hero.primary.label}
          </Link>
          <Link href={hero.secondary.href} className="pill pill--soft pill--lg">
            {hero.secondary.label}
          </Link>
        </div>
        <Panel tone={w.tone} className="hero-panel">
          {"slack" in w ? (
            <div className="product-slack">
              <div className="product-slack__frame">
                <SlackMockup />
              </div>
            </div>
          ) : (
            <LiveWindow
              src={w.src}
              tour={w.tour}
              poster={w.poster}
              person="priya"
              label={w.label}
              frame={{ width: 1300, height: 720 }}
              place={{ left: 50, top: 50, width: 1200, height: 620 }}
              focus={{ x: 560, y: 40 }}
              viewport={1360}
              compact={false}
              dark={DARK_TONES.has(w.tone)}
            />
          )}
        </Panel>
      </section>

      <Sections />

      <section className="landing-section landing-container faq" aria-labelledby="faq-title">
        <h2 id="faq-title" className="type-feature text-ink">
          Questions and answers
        </h2>
        <div>
          {page.faq.map((f) => (
            <details key={f.q} className="faq__item">
              <summary className="faq__q">
                {f.q}
                <svg aria-hidden viewBox="0 0 16 16" width="16" height="16" className="faq__chevron">
                  <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </summary>
              <p className="faq__a">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="final-cta landing-container" aria-labelledby="cta-title">
        <h2 id="cta-title" className="type-cta">
          {page.close}
        </h2>
        <div className="mt-7 flex justify-center">
          <Link href={productCta.href} className="pill pill--filled pill--lg">
            {cta.button.label}
          </Link>
        </div>
        <p className="final-cta__or">
          {cta.or}{" "}
          <Link href={cta.demo.href} className="text-accent">
            {cta.demo.label}
          </Link>
        </p>
      </section>
    </>
  );
}
