import Link from "next/link";
import { siIntercom, siShopify, siStripe, siZendesk } from "simple-icons";
import { WargLogo } from "@/components/brand/warg-mark";
import { buy, cta, footer, hero, integrations, pause, team, type Feature } from "@/content/landing";
import { posts } from "@/content/posts";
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

const icons: Record<string, { path: string } | undefined> = { Stripe: siStripe, Shopify: siShopify, Zendesk: siZendesk, Intercom: siIntercom };

/** Integrations, never customers. A brand mark where one exists, otherwise the name set as a wordmark. */
export function Integrations() {
  return (
    <section className="landing-section landing-container" aria-labelledby="integrations-title">
      <h2 id="integrations-title" className="integrations__label">
        {integrations.label}
      </h2>
      <ul className="integrations__grid">
        {integrationsRow.map((name) => {
          const icon = icons[name];
          return (
            <li key={name} className="integration-tile">
              {icon && (
                <svg viewBox="0 0 24 24" width={20} height={20} aria-hidden>
                  <path d={icon.path} fill="currentColor" />
                </svg>
              )}
              {name}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function FeatureBlock({ feature, tone, flip, extra, children }: { feature: Feature; tone: PanelTone; flip: boolean; extra?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="feature-block landing-container" data-flip={flip ? "true" : "false"} aria-labelledby={`feature-${feature.id}`}>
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
        {extra}
      </div>
      <Panel tone={tone} className="feature-panel" style={{}}>
        <div data-bleed={flip ? "left" : "right"} className="size-full">
          {children}
        </div>
      </Panel>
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

export function Buy({ visuals }: { visuals: React.ReactNode[] }) {
  return (
    <section className="landing-section landing-container" aria-labelledby="buy-title">
      <h2 id="buy-title" className="type-feature">
        {buy.title}
      </h2>
      <div className="buy__grid">
        {buy.cards.map((c, i) => (
          <article key={c.id} className="buy-card">
            <h3 className="text-[16px] text-ink">{c.title}</h3>
            <p className="text-[16px] text-ink-secondary">{c.line}</p>
            <Link href={c.href} className="learn-link feature-text__link mt-1">
              {c.link} <span className="arrow">→</span>
            </Link>
            <div className="buy-card__visual">{visuals[i]}</div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Team() {
  if (process.env.NODE_ENV === "production") console.warn("Landing page: the team photo slot is still empty. Add a real photo to the Team section.");
  return (
    <section className="team landing-section landing-container" aria-labelledby="team-title">
      <div className="feature-text">
        <h2 id="team-title" className="type-feature text-ink">
          {team.line}
        </h2>
        <Link href={team.href} className="learn-link mt-4 inline-block">
          {team.link} <span className="arrow">→</span>
        </Link>
      </div>
      {/* Team photo slot: replace with a real team photo. No placeholder is shown to visitors. */}
      <div className="team__photo" aria-hidden />
    </section>
  );
}

/** Renders nothing until real posts exist (content/posts.ts). */
export function Highlights() {
  if (posts.length === 0) return null;
  return (
    <section className="landing-section landing-container" aria-labelledby="highlights-title">
      <h2 id="highlights-title" className="type-feature">
        Recent highlights
      </h2>
      <ul className="mt-6 grid grid-cols-4 gap-2.5 max-[899px]:grid-cols-1">
        {posts.map((p) => (
          <li key={p.href}>
            <Link href={p.href} className="block rounded-[8px] bg-[var(--landing-card)] p-5">
              <p className="text-[13px] text-ink-secondary">
                {p.date}, {p.category}
              </p>
              <p className="mt-2 text-[16px] text-ink">{p.title}</p>
              <p className="mt-4 text-[13px] text-ink-secondary">{p.minutes} min read</p>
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

export function Footer() {
  return (
    <footer className="landing-footer">
      <div className="landing-container">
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
        <div className="landing-footer__bottom">
          <span className="flex items-center gap-3 text-ink-secondary">
            <WargLogo size="sm" />
            {footer.copyright}
          </span>
          <ThemeSwitcher />
        </div>
      </div>
    </footer>
  );
}
