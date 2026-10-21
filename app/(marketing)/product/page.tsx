import type { Metadata } from "next";
import Link from "next/link";
import { Panel } from "@/components/landing/motion/panel";
import { FinalCta, Footer, Integrations } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { productOverview, productPages } from "@/content/product";

export const metadata: Metadata = { title: { absolute: "Warg · Product" }, description: productOverview.sub };

/** The screen each product's card shows: the still of the story its page plays. */
const POSTER: Record<string, string> = { approvals: "hero", agents: "agents", policies: "policies", customers: "customers", money: "money", reports: "report", shadow: "shadow", slack: "slack" };

/** Every product on one page: a card each, the product's screen on its panel, linking to its page. */
export default function ProductOverview() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="landing-hero landing-container" aria-labelledby="product-title">
          <h1 id="product-title" className="product-title">
            <span className="text-ink">{productOverview.title}</span> <span className="text-ink-secondary">{productOverview.sub}</span>
          </h1>
          <ul className="product-grid">
            {productPages.map((p) => (
              <li key={p.slug}>
                <Link href={`/product/${p.slug}`} className="product-card">
                  <Panel tone={p.window.tone} className="product-card__panel">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/landing/screens/${POSTER[p.slug]}-light.webp`} alt="" className="product-card__shot dark:hidden" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/landing/screens/${POSTER[p.slug]}-dark.webp`} alt="" className="product-card__shot hidden dark:block" />
                  </Panel>
                  <span className="mt-3 block text-[17px] text-ink">{p.title}</span>
                  <span className="mt-1 block text-[16px] leading-6 text-ink-secondary">{p.sub}</span>
                  <span className="learn-link mt-2 inline-block">
                    {p.name} <span className="arrow">→</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <Integrations />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
