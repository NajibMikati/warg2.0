import Link from "next/link";
import { WargLogo } from "@/components/brand/warg-mark";
import { changelogCopy, cta, footer, footerLine, hero, integrations, pause, type Feature } from "@/content/landing";
import { blog } from "@/content/blog";
import { changelog } from "@/content/changelog";
import { longDate } from "@/lib/dates";
import { testimonials } from "@/content/testimonials";
import { integrationsRow } from "@/lib/mock/landing";
import { Panel, type PanelTone } from "./motion/panel";
import { InstallLine, ThemeSwitcher } from "./controls";

/* The page's still parts. Only the product windows move; everything here is server rendered and static. */

export function Hero({ children }: { children: React.ReactNode }) {
  return (
    <section className="landing-hero landing-container" aria-labelledby="hero-title">
      <h1 id="hero-title" className="type-hero">
        {hero.title}
        {/* The same grey second line the product pages use under their statement. */}
        <span className="product-statement__sub">{hero.line}</span>
      </h1>
      <div className="landing-hero__ctas">
        <Link href={hero.primary.href} className="pill pill--filled pill--lg">
          {hero.primary.label}
        </Link>
        <Link href={hero.secondary.href} className="pill pill--soft pill--lg">
          {hero.secondary.label}
        </Link>
      </div>
      <Panel tone="petrol" className="hero-panel">
        {children}
      </Panel>
    </section>
  );
}

/* Each company's own mark, from logo.dev, turned black on transparent (public/logos/mono). Sized to an
   even visual weight, not an even height: a square mark sits taller than a long wordmark. */
const marks: Record<string, [w: number, h: number]> = {
  Decagon: [92, 20],
  Sierra: [76, 24],
  Intercom: [96, 16],
  Zendesk: [46, 33],
  Salesforce: [81, 18],
  Stripe: [60, 25],
  Shopify: [72, 21],
  NetSuite: [66, 24],
  Slack: [77, 20],
};

/** Integrations, never customers. Each tile is the company's mark in ink, so it follows the theme. */
export function Integrations() {
  return (
    <section className="landing-section integrations landing-container" aria-labelledby="integrations-title">
      <h2 id="integrations-title" className="integrations__label">
        {integrations.label}
      </h2>
      <ul className="integrations__grid">
        {integrationsRow.map((name) => {
          const [w, h] = marks[name] ?? [0, 0];
          return (
            <li key={name} className="integration-tile">
              <span
                role="img"
                aria-label={name}
                className="integration-mark"
                style={{ "--w": `${w}px`, "--h": `${h}px`, "--src": `url(/logos/mono/${name.toLowerCase()}.png)` } as React.CSSProperties}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function FeatureBlock({ feature, tone, flip, extra, children }: { feature: Feature; tone: PanelTone; flip: boolean; extra?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="feature-wrap landing-container" aria-labelledby={`feature-${feature.id}`}>
      <div className="feature-card" data-flip={flip ? "true" : "false"}>
      <Panel tone={tone} className="feature-panel">
        {children}
      </Panel>
      <div className="feature-text">
        <Link href={feature.href} className="feature-text__link">
          <h2 id={`feature-${feature.id}`} className="type-feature text-ink">
            {feature.title}
          </h2>
          <p className="type-feature text-ink-secondary">{feature.body}</p>
          <span className="learn-link">
            {feature.link} <span className="arrow">→</span>
          </span>
        </Link>
        {feature.earlyAccess && <p className="feature-text__early">{feature.earlyAccess}</p>}
        {extra}
      </div>
      </div>
    </section>
  );
}

export { InstallLine };

export function Pause() {
  return (
    <section className="pause landing-container">
      <h2 className="type-pause">{pause}</h2>
    </section>
  );
}

/** Renders nothing until real quotes exist (content/testimonials.ts). */
export function Testimonials() {
  if (testimonials.length === 0) return null;
  return (
    <section className="landing-section landing-container" aria-label="What customers say">
      <ul className="grid grid-cols-3 gap-2.5 max-[899px]:grid-cols-1">
        {testimonials.map((t) => (
          <li key={t.name} className="flex min-h-60 flex-col justify-between rounded-[8px] bg-[var(--landing-card)] p-5">
            <p className="text-[16px] text-ink">{t.quote}</p>
            <div className="mt-6 flex items-center gap-3 text-[14px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t.photo} alt="" className="size-8 rounded-full object-cover" />
              <span>
                <span className="block text-ink">{t.name}</span>
                <span className="block text-ink-secondary">
                  {t.title}, {t.company}
                </span>
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}


/** The latest releases, newest first, like Cursor's changelog row (content/changelog.ts). */
export function Changelog() {
  const latest = changelog.filter((c) => !c.era).slice(0, 4);
  return (
    <section className="landing-section landing-container" aria-labelledby="changelog-title">
      <h2 id="changelog-title" className="type-feature">
        {changelogCopy.title}
      </h2>
      <ul className="changelog__grid">
        {latest.map((c) => (
          <li key={c.slug}>
            <Link href={`/changelog/${c.slug}`} className="changelog__tile block">
              <p className="text-[14px] text-ink-secondary">{longDate(c.date)}</p>
              <p className="mt-1 text-[16px] text-ink">{c.title}</p>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/changelog" className="learn-link mt-4 inline-block">
        See what&apos;s new in Warg <span className="arrow">→</span>
      </Link>
    </section>
  );
}

/** The posts the landing page features, from the blog (content/blog.ts): the pivot leads. */
const FEATURED = ["know-which-work-ai-can-take-over", "why-99-percent-on-300-cases-is-not-99-percent"];

export function Highlights() {
  const latest = FEATURED.map((slug) => blog.find((p) => p.slug === slug)).filter((p) => p !== undefined);
  return (
    <section className="landing-section landing-container" aria-labelledby="highlights-title">
      <h2 id="highlights-title" className="type-feature">
        Recent highlights
      </h2>
      <ul className="journal-grid !mt-6">
        {latest.map((p) => (
          <li key={p.slug}>
            <Link href={`/blog/${p.slug}`} className="journal-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/og/blog/${p.slug}`} alt="" width={1200} height={630} loading="lazy" decoding="async" className="journal-card__cover" />
              <span className="journal-card__meta">
                {longDate(p.date)}, {p.category}
              </span>
              <span className="journal-card__title">{p.title}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href="/blog" className="learn-link mt-4 inline-block">
        View all posts <span className="arrow">→</span>
      </Link>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="final-cta landing-container" aria-labelledby="cta-title">
      <h2 id="cta-title" className="type-cta">
        {cta.title}
      </h2>
      <div className="mt-7 flex justify-center">
        <Link href={cta.button.href} className="pill pill--filled pill--lg">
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
  );
}

/** Footer, classic: the logo and Warg's line beside the link columns, then a quiet bottom row. */
export function Footer() {
  return (
    <footer className="landing-footer">
      <div className="landing-container">
        <div className="landing-footer__top">
          <div className="landing-footer__brand">
            <WargLogo size="sm" />
            <p className="mt-4 max-w-56 text-[14px] leading-6 text-ink-secondary">{footerLine}</p>
            <p className="mt-4 text-[14px] text-ink-secondary">{footer.location}</p>
          </div>
          <div className="landing-footer__cols">
            {footer.columns.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h2>{col.title}</h2>
                <ul>
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link href={l.href}>{l.label}</Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>
        <div className="landing-footer__bottom">
          <span className="text-ink-secondary">{footer.copyright}</span>
          <ThemeSwitcher />
        </div>
      </div>
    </footer>
  );
}
