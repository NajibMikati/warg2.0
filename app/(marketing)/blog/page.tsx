import type { Metadata } from "next";
import { BlogGrid } from "@/components/landing/journal";
import { Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { currentPosts } from "@/content/blog";
import { breadcrumbs, jsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Blog", description: "Notes from the Warg team on proving which work AI can take over, on real cases.", path: "/blog" });

export default function BlogPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs([{ name: "Blog", path: "/blog" }])) }} />
      <SiteHeader />
      <main>
        <section className="landing-hero landing-container" aria-labelledby="page-title">
          <h1 id="page-title" className="journal-title">
            Blog
          </h1>
          <p className="journal-sub">Notes on proving which work AI can take over, on real cases and real outcomes.</p>
          <BlogGrid posts={currentPosts} />
        </section>
      </main>
      <Footer />
    </>
  );
}
