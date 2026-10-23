import type { Metadata } from "next";
import { BlogGrid } from "@/components/landing/journal";
import { Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { blog } from "@/content/blog";
import { breadcrumbs, jsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Blog", description: "Notes from the Warg team on running AI agents with control: approvals, limits, policies and the record.", path: "/blog" });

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
          <p className="journal-sub">Notes on running AI agents with control: approvals, limits, policies and the record.</p>
          <BlogGrid posts={blog} />
        </section>
      </main>
      <Footer />
    </>
  );
}
