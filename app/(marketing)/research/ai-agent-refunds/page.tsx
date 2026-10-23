import type { Metadata } from "next";
import { Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";

/**
 * An unlisted draft for the owner to write: findings from the first shadow reports, anonymized. Not indexed, not in
 * the sitemap, not linked from anywhere. Every box below is a slot to fill; nothing here is a finding yet.
 */
export const metadata: Metadata = { title: "AI agent refunds: draft", robots: { index: false, follow: false } };

function Slot({ label }: { label: string }) {
  return <div className="research-slot">{label}</div>;
}

export default function ResearchDraft() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="landing-hero landing-container" aria-labelledby="page-title">
          <p className="product-eyebrow">Research, draft</p>
          <h1 id="page-title" className="product-title text-ink">
            Title to come.
          </h1>
          <p className="mt-4 max-w-[640px] text-[17px] leading-7 text-ink-secondary">A short summary of the findings goes here, once the shadow reports are in.</p>
        </section>
        <section className="landing-section landing-container" aria-label="Findings">
          <div className="research-grid">
            <Slot label="Chart 1" />
            <Slot label="Chart 2" />
            <Slot label="Chart 3" />
            <Slot label="Chart 4" />
          </div>
        </section>
        <section className="landing-section landing-container" aria-labelledby="method">
          <h2 id="method" className="type-feature text-ink">
            Methodology.
          </h2>
          <p className="mt-3 max-w-[720px] text-[17px] leading-7 text-ink-secondary">How the data was collected, anonymized and counted goes here.</p>
        </section>
        <section className="landing-section landing-container" aria-label="Download">
          <span className="pill pill--soft pill--lg" aria-disabled>
            Download the PDF (to come)
          </span>
        </section>
      </main>
      <Footer />
    </>
  );
}
