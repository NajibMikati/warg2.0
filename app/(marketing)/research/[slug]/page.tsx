import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PaperPdf } from "@/components/landing/paper-pdf";
import { outline, Prose } from "@/components/landing/prose";
import { FinalCta, Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { paperBySlug, papers } from "@/content/research";
import { longDate } from "@/lib/dates";
import { breadcrumbs, jsonLd, pageMetadata, SITE_NAME, SITE_URL } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return papers.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = paperBySlug((await params).slug);
  if (!p) return {};
  const m = pageMetadata({ title: p.title, description: p.abstract.slice(0, 150).replace(/\s\S*$/, "") + ".", path: `/research/${p.slug}` });
  return { ...m, openGraph: { ...m.openGraph, type: "article", publishedTime: p.date } };
}

export default async function PaperPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = paperBySlug((await params).slug);
  if (!p) notFound();
  const toc = outline(p.blocks);
  const article = { "@context": "https://schema.org", "@type": "ScholarlyArticle", headline: p.title, abstract: p.abstract, datePublished: p.date, author: { "@type": "Organization", name: `${SITE_NAME} Research` }, publisher: { "@type": "Organization", name: SITE_NAME }, url: `${SITE_URL}/research/${p.slug}` };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd([article, breadcrumbs([{ name: "Research", path: "/research" }, { name: p.title, path: `/research/${p.slug}` }])]) }} />
      <SiteHeader />
      <main>
        <div className="paper landing-container">
          <article className="paper__main">
            <Link href="/research" className="journal-back">
              ← Research
            </Link>
            <p className="journal-post__meta">
              {p.kind}, {longDate(p.date)}, Warg Research
            </p>
            <h1 className="journal-post__title">{p.title}</h1>
            <div className="paper__abstract">
              <p className="paper__abstract-label">Abstract</p>
              <p>{p.abstract}</p>
            </div>
            <div className="landing-hero__ctas !mt-6">
              <PaperPdf slug={p.slug} title={p.title} kind={p.kind} date={longDate(p.date)} abstract={p.abstract} blocks={p.blocks} />
            </div>
            <div className="mt-10">
              <Prose blocks={p.blocks} />
            </div>
            <div className="paper__cite">
              <p className="paper__abstract-label">Cite as</p>
              <p>
                Warg Research. &ldquo;{p.title}.&rdquo; {p.kind}, {longDate(p.date)}. {`${SITE_URL}/research/${p.slug}`}
              </p>
            </div>
          </article>
          <aside className="paper__toc" aria-label="Contents">
            <p className="docs-side-group__title">Contents</p>
            <ul>
              {toc.map((t) => (
                <li key={t.id}>
                  <a href={`#${t.id}`}>{t.title}</a>
                </li>
              ))}
            </ul>
          </aside>
        </div>
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
