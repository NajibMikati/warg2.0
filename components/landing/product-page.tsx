import Link from "next/link";
import { cta, hero } from "@/content/landing";
import { productCta, type ProductPage, type ProductSlug } from "@/content/product";
import { auditSummary, currentPeriod, shadowReport, valueReport } from "@/lib/data";
import { formatCount, formatMoneyShort, formatPercent, formatPeriod } from "@/lib/format";
import { cn } from "@/lib/cn";
import { LiveWindow } from "./live-window";
import { Panel } from "./motion/panel";
import { AgentsSections } from "./product/agents";
import { ApprovalsSections } from "./product/approvals";
import { CustomersSections } from "./product/customers";
import { Figures } from "./product/kit";
import { MoneySections } from "./product/money";
import { PoliciesSections } from "./product/policies";
import { ReportsSections } from "./product/reports";
import { ShadowSections } from "./product/shadow";
import { SlackSections } from "./product/slack";
import { Integrations } from "./sections";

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

function Buttons({ centered }: { centered?: boolean }) {
  return (
    <div className={cn("landing-hero__ctas", centered && "justify-center")}>
      <Link href={productCta.href} className="pill pill--filled pill--lg">
        {hero.primary.label}
      </Link>
      <Link href={hero.secondary.href} className="pill pill--soft pill--lg">
        {hero.secondary.label}
      </Link>
    </div>
  );
}

/** The real app playing the page's story: wide under the title, or the feature-sized window beside the text. */
function HeroWindow({ page, side }: { page: ProductPage; side?: boolean }) {
  const w = page.window;
  if (side) {
    return (
      <Panel tone={w.tone} className="feature-panel product-split__panel">
        <LiveWindow src={w.src} tour={w.tour} poster={w.sidePoster ?? w.poster} person="priya" label={w.label} focus={{ x: 90, y: 40 }} dark={DARK_TONES.has(w.tone)} />
      </Panel>
    );
  }
  return (
    <Panel tone={w.tone} className={cn("hero-panel", page.layout === "statement" && "product-hero__wide")}>
      <LiveWindow
        src={w.src}
        tour={w.tour}
        poster={w.poster}
        person="priya"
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

/** Something real between the title and the window. */
function Lead({ kind }: { kind: NonNullable<ProductPage["lead"]> }) {
  if (kind === "figures") {
    const period = currentPeriod();
    const s = auditSummary(period);
    const v = valueReport();
    return (
      <div className="product-lead">
        <Figures
          items={[
            { value: formatMoneyShort(s.money.moved), label: `moved by agents in ${formatPeriod(period)}` },
            { value: formatCount(s.money.actions), label: "money actions checked" },
            { value: formatCount(s.money.exceptions), label: "exceptions caught" },
            { value: formatMoneyShort(v.since.moneyMatched), label: "matched since joining" },
          ]}
        />
      </div>
    );
  }
  const r = shadowReport("2026-09-19", "2026-10-18");
  const steps = [
    { n: "1", title: "Connect", line: "Your agents and payment systems. Everything runs as it does today." },
    { n: "2", title: "Watch", line: `A month later, read the report: ${formatPercent(r.automatic / r.actions)} would have been decided automatically.` },
    { n: "3", title: "Turn on", line: "Turn off Watch only, one agent at a time or the whole workspace." },
  ];
  return (
    <ol className="product-steps">
      {steps.map((s) => (
        <li key={s.n}>
          <span className="pp-story__n tabular">{s.n}</span>
          <span className="block text-[17px] text-ink">{s.title}</span>
          <span className="mt-1 block text-[15px] leading-6 text-ink-secondary">{s.line}</span>
        </li>
      ))}
    </ol>
  );
}

/**
 * A product page. Each opens in its own shape, as Cursor's do: the window under the title, text beside the window,
 * a short centred opening, or one large statement. Then the product's own sections, and, where they help, the
 * integrations and questions, and its own last line.
 */
export function ProductPageView({ page }: { page: ProductPage }) {
  const Sections = SECTIONS[page.slug];
  const split = page.layout === "split" || page.layout === "split-reverse";
  const centered = page.layout === "centered";
  return (
    <>
      {split ? (
        <section className="landing-hero landing-container product-split" data-reverse={page.layout === "split-reverse" || undefined} aria-labelledby="product-title">
          <div className="product-split__text">
            <p className="product-eyebrow">{page.name}</p>
            <h1 id="product-title" className="product-title">
              <span className="text-ink">{page.title}</span> <span className="text-ink-secondary">{page.sub}</span>
            </h1>
            <Buttons />
          </div>
          <HeroWindow page={page} side />
        </section>
      ) : (
        <section className={cn("landing-hero landing-container", centered && "product-centered")} aria-labelledby="product-title">
          <p className="product-eyebrow">{page.name}</p>
          {page.layout === "statement" ? (
            <>
              <h1 id="product-title" className="product-statement text-ink">
                {page.title}
              </h1>
              <p className="product-statement__sub">{page.sub}</p>
            </>
          ) : (
            <h1 id="product-title" className="product-title">
              <span className="text-ink">{page.title}</span> <span className="text-ink-secondary">{page.sub}</span>
            </h1>
          )}
          <Buttons centered={centered} />
          {page.lead && <Lead kind={page.lead} />}
          <HeroWindow page={page} />
        </section>
      )}

      {page.integrations && <Integrations />}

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
