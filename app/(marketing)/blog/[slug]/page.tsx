import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { longDate } from "@/lib/dates";
import { Prose } from "@/components/landing/prose";
import { FinalCta, Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { blog, blogBySlug } from "@/content/blog";
import { breadcrumbs, jsonLd, pageMetadata, SITE_NAME, SITE_URL } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return blog.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const b = blogBySlug((await params).slug);
  if (!b) return {};
  const m = pageMetadata({ title: b.title, description: b.summary, path: `/blog/${b.slug}` });
  return { ...m, openGraph: { ...m.openGraph, type: "article", publishedTime: b.date } };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const b = blogBySlug((await params).slug);
  if (!b) notFound();
  const article = { "@context": "https://schema.org", "@type": "BlogPosting", headline: b.title, description: b.summary, datePublished: b.date, author: { "@type": "Organization", name: SITE_NAME }, publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: `${SITE_URL}/brand/warg-mark.png` } }, image: `${SITE_URL}/og/blog/${b.slug}`, mainEntityOfPage: `${SITE_URL}/blog/${b.slug}` };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd([article, breadcrumbs([{ name: "Blog", path: "/blog" }, { name: b.title, path: `/blog/${b.slug}` }])]) }} />
      <SiteHeader />
      <main>
        <article className="journal-post landing-container">
          <Link href="/blog" className="journal-back">
            ← Blog
          </Link>
          <p className="journal-post__meta">
            {longDate(b.date)}, {b.category}, {b.minutes} min read
          </p>
          <h1 className="journal-post__title">{b.title}</h1>
          <p className="journal-post__lead">{b.summary}</p>
          {b.archived && <p className="journal-post__lead">This post is about Warg 2.0, which is archived. <Link href="/blog/know-which-work-ai-can-take-over" className="text-accent">Read what Warg does now</Link>.</p>}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/og/blog/${b.slug}`} alt="" width={1200} height={630} className="journal-post__cover" />
          <Prose blocks={b.blocks} />
          <p className="journal-post__by">By {b.author}</p>
        </article>
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
