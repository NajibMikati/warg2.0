import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { papers } from "@/content/research";
import { longDate } from "@/lib/dates";
import { breadcrumbs, jsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Research", description: "Publications from the Warg research team on governing AI agents: action taxonomies, measuring autonomy, and model changes.", path: "/research" });

export default function ResearchPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs([{ name: "Research", path: "/research" }])) }} />
      <SiteHeader />
      <main>
        <section className="landing-hero landing-container" aria-labelledby="page-title">
          <h1 id="page-title" className="journal-title">
            Research
          </h1>
          <p className="journal-sub">Publications from the Warg research team on how companies govern the AI agents they run.</p>
          <ol className="research-list">
            {papers.map((p) => (
              <li key={p.slug}>
                <Link href={`/research/${p.slug}`} className="research-item">
                  <span className="research-item__meta">
                    {p.kind}, {longDate(p.date)}
                  </span>
                  <span className="research-item__title">{p.title}</span>
                  <span className="research-item__abstract">{p.abstract}</span>
                  <span className="research-item__topics">
                    {p.topics.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <Footer />
    </>
  );
}
