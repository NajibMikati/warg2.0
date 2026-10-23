import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { longDate } from "@/lib/dates";
import { Prose } from "@/components/landing/prose";
import { FinalCta, Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { changelog, changelogBySlug } from "@/content/changelog";
import { breadcrumbs, jsonLd, pageMetadata, SITE_NAME, SITE_URL } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return changelog.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = changelogBySlug((await params).slug);
  if (!c) return {};
  const m = pageMetadata({ title: `${c.title}: changelog`, description: c.summary, path: `/changelog/${c.slug}` });
  return { ...m, openGraph: { ...m.openGraph, type: "article", publishedTime: c.date } };
}

export default async function ChangelogEntryPage({ params }: { params: Promise<{ slug: string }> }) {
  const c = changelogBySlug((await params).slug);
  if (!c) notFound();
  const article = { "@context": "https://schema.org", "@type": "TechArticle", headline: c.title, description: c.summary, datePublished: c.date, author: { "@type": "Organization", name: SITE_NAME }, publisher: { "@type": "Organization", name: SITE_NAME }, image: `${SITE_URL}/og/changelog/${c.slug}`, mainEntityOfPage: `${SITE_URL}/changelog/${c.slug}` };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd([article, breadcrumbs([{ name: "Changelog", path: "/changelog" }, { name: c.title, path: `/changelog/${c.slug}` }])]) }} />
      <SiteHeader />
      <main>
        <article className="journal-post landing-container">
          <Link href="/changelog" className="journal-back">
            ← Changelog
          </Link>
          <p className="journal-post__meta">
            <time dateTime={c.date}>{longDate(c.date)}</time>
          </p>
          <h1 className="journal-post__title">{c.title}</h1>
          <p className="journal-post__lead">{c.summary}</p>
          <Prose blocks={[{ still: c.still, label: c.title, tone: c.tone }, ...c.blocks]} />
        </article>
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
