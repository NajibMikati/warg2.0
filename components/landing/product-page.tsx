import Link from "next/link";
import { hero } from "@/content/landing";
import { productCta, type CardVisual, type ProductPage } from "@/content/product";
import { LiveWindow } from "./live-window";
import { CodeVisual, ReadOnlyVisual, VendorsVisual } from "./mockups/buy-visuals";
import { ActivityVisual, AgentsVisual, AuthorityVisual, NotifyVisual, ReportVisual, RuleVisual } from "./mockups/setup-visuals";
import { SlackMockup } from "./mockups/slack-mockup";
import { Panel } from "./motion/panel";
import { Integrations } from "./sections";

const VISUALS: Record<CardVisual, () => React.ReactNode> = {
  agents: AgentsVisual,
  rule: RuleVisual,
  authority: AuthorityVisual,
  report: ReportVisual,
  activity: ActivityVisual,
  notify: NotifyVisual,
  readOnly: ReadOnlyVisual,
  vendors: VendorsVisual,
  code: CodeVisual,
};

/** Dark panels hold the stronger window shadow. */
const DARK_TONES = new Set(["petrol", "ink", "sage", "clay"]);

/**
 * A product page, in the shape of Cursor's: the product's name, a title over a grey line and one call to action,
 * then the real app playing that product's story on a painted panel. Below: the integrations, three cards that
 * each play one piece, questions and answers, and a last call to action.
 */
export function ProductPageView({ page }: { page: ProductPage }) {
  const w = page.window;
  return (
    <>
      <section className="landing-hero landing-container" aria-labelledby="product-title">
        <p className="product-eyebrow">{page.name}</p>
        <h1 id="product-title" className="product-title">
          <span className="text-ink">{page.title}</span> <span className="text-ink-secondary">{page.sub}</span>
        </h1>
        <div className="landing-hero__ctas">
          <Link href={productCta.button.href} className="pill pill--filled pill--lg">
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
              person={w.person}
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

      <Integrations />

      <section className="landing-section landing-container" aria-label={`${page.name} in practice`}>
        <div className="buy__grid">
          {page.cards.map((c) => {
            const V = VISUALS[c.visual];
            return (
              <article key={c.title} className="buy-card">
                <div className="buy-card__text">
                  <h2 className="text-[17px] text-ink">{c.title}</h2>
                  <p className="mt-1 text-[16px] leading-6 text-ink-secondary">{c.line}</p>
                </div>
                <div className="buy-card__visual">
                  <V />
                </div>
              </article>
            );
          })}
        </div>
      </section>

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
    </>
  );
}
