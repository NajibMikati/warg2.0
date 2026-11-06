import Link from "next/link";
import { findDoc } from "@/content/docs-nav";
import { productCta, type ProductPage, type ProductSlug } from "@/content/product";
import { docsHref } from "@/lib/seo";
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

const docUrlFor = (slug: string) => `${docsHref}/${slug}`;

/** Dark panels hold the stronger window shadow. */
const DARK_TONES = new Set(["petrol", "ink", "sage", "clay"]);

/** The real app playing the page's story, its sidebar minimized from start to finish, at its true size. */
function HeroWindow({ page }: { page: ProductPage }) {
  const w = page.window;
  return (
    <Panel tone={w.tone} className="hero-panel pp-hero">
      <LiveWindow src={w.src} tour={w.tour} poster={`pp/${w.tour}-rail-wide`} person={w.person} label={w.label} frame={{ width: 1300, height: 800 }} place={{ left: 50, top: 50, width: 1200, height: 700 }} viewport={1200} rail dark={DARK_TONES.has(w.tone)} />
    </Panel>
  );
}

/** The other opening, as on cursor.com/cli: what the story shows on the left, the app beside it. */
function BesideWindow({ page }: { page: ProductPage }) {
  const w = page.window;
  const b = page.beside!;
  return (
    <div className="pp-beside">
      <div className="pp-beside__text">
        <h2 className="text-[22px] leading-[1.3] tracking-[-0.01em] text-ink">{b.title}</h2>
        <p className="mt-1 text-[17px] leading-6 text-ink-secondary">{b.line}</p>
        {b.example && <p className="pp-beside__example">{b.example}</p>}
      </div>
      <Panel tone={w.tone} className="pp-beside__panel">
        <LiveWindow src={w.src} tour={w.tour} poster={`pp/${w.tour}-rail-tile`} person={w.person} label={w.label} viewport={900} rail dark={DARK_TONES.has(w.tone)} />
      </Panel>
    </div>
  );
}

/** Where to read more, from the docs' own titles and descriptions. */
function LearnMore({ slugs }: { slugs: string[] }) {
  const docs = slugs.flatMap((s) => {
    const d = findDoc(s);
    return d && !d.draft ? [d] : [];
  });
  if (!docs.length) return null;
  return (
    <section className="landing-section landing-container" aria-labelledby="learn-title">
      <h2 id="learn-title" className="type-feature text-ink">
        Learn more
      </h2>
      <div className="pp-learn">
        {docs.map((d) => (
          <Link key={d.slug} href={docUrlFor(d.slug)} className="pp-learn__card">
            <span className="text-[17px] text-ink">{d.title}</span>
            <span className="text-[15px] leading-[1.45] text-ink-secondary">{d.description}</span>
            <span className="text-[15px] text-accent">Read the docs →</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/**
 * A product page, as on cursor.com: the product's name, what it does and one sentence as one statement, then the app.
 * Each page has its own next step or none, and opens with the window above or beside its text.
 */
export function ProductPageView({ page }: { page: ProductPage }) {
  const Sections = SECTIONS[page.slug];
  const end = page.cta ?? productCta;
  return (
    <>
      <section className="landing-hero landing-container" aria-labelledby="product-title">
        <p className="product-eyebrow">{page.name}</p>
        <h1 id="product-title" className="product-statement text-ink">
          {page.title}
          <span className="product-statement__sub">{page.sub}</span>
          {page.earlyAccess && <span className="feature-text__early block">{page.earlyAccess}</span>}
        </h1>
        {page.cta && (
          <div className="landing-hero__ctas">
            <Link href={page.cta.href} className="pill pill--filled pill--lg">
              {page.cta.label}
            </Link>
          </div>
        )}
        {page.beside ? <BesideWindow page={page} /> : <HeroWindow page={page} />}
      </section>

      <Sections />

      <LearnMore slugs={page.learn} />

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
          <Link href={end.href} className="pill pill--filled pill--lg">
            {end.label}
          </Link>
        </div>
      </section>
    </>
  );
}
