import Link from "next/link";
import { cta, hero } from "@/content/landing";
import { productCta, type ProductPage, type ProductSlug } from "@/content/product";
import { LiveWindow } from "./live-window";
import { Panel } from "./motion/panel";
import { AgentsSections } from "./product/agents";
import { ApprovalsSections } from "./product/approvals";
import { CustomersSections } from "./product/customers";
import { MoneySections } from "./product/money";
import { PoliciesSections } from "./product/policies";
import { ReportsSections } from "./product/reports";

/** Each product's own story below the opening, built from the app's real data. */
const SECTIONS: Record<ProductSlug, () => React.ReactNode> = {
  approvals: ApprovalsSections,
  agents: AgentsSections,
  policies: PoliciesSections,
  customers: CustomersSections,
  money: MoneySections,
  reports: ReportsSections,
};

/** Dark panels hold the stronger window shadow. */
const DARK_TONES = new Set(["petrol", "ink", "sage", "clay"]);

function Buttons() {
  return (
    <div className="landing-hero__ctas">
      <Link href={productCta.href} className="pill pill--filled pill--lg">
        {hero.primary.label}
      </Link>
      <Link href={hero.secondary.href} className="pill pill--soft pill--lg">
        {hero.secondary.label}
      </Link>
    </div>
  );
}

/** The real app playing the page's story, at the same size on every page. */
function HeroWindow({ page }: { page: ProductPage }) {
  const w = page.window;
  return (
    <Panel tone={w.tone} className="hero-panel">
      <LiveWindow
        src={w.src}
        tour={w.tour}
        poster={w.poster}
        person={w.person}
        label={w.label}
        frame={{ width: 1300, height: 720 }}
        place={{ left: 50, top: 50, width: 1200, height: 620 }}
        focus={{ x: 236, y: 0 }}
        viewport={1360}
        compact={false}
        dark={DARK_TONES.has(w.tone)}
      />
    </Panel>
  );
}

/**
 * A product page, in one shape throughout, as on cursor.com: the product's name, what it does in a few words, one
 * sentence, the real app at work. Then a few sections of one line and a demo each, questions, and a plain last line.
 */
export function ProductPageView({ page }: { page: ProductPage }) {
  const Sections = SECTIONS[page.slug];
  return (
    <>
      <section className="landing-hero landing-container" aria-labelledby="product-title">
        <p className="product-eyebrow">{page.name}</p>
        <h1 id="product-title" className="product-statement text-ink">
          {page.title}
        </h1>
        <p className="product-statement__sub">{page.sub}</p>
        <Buttons />
        <HeroWindow page={page} />
      </section>

      <Sections />

      {page.faq && (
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
      )}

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
