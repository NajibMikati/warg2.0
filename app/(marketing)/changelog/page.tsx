import type { Metadata } from "next";
import Link from "next/link";
import { AutoVideo } from "@/components/landing/auto-video";
import { Panel } from "@/components/landing/motion/panel";
import { Prose } from "@/components/landing/prose";
import { longDate } from "@/lib/dates";
import { Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { changelog } from "@/content/changelog";
import { breadcrumbs, jsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Changelog", description: "What shipped in Warg, and when, with a recording of every change: approvals, policies, agents, money checks and reports.", path: "/changelog" });

export default function ChangelogPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs([{ name: "Changelog", path: "/changelog" }])) }} />
      <SiteHeader />
      <main>
        <section className="landing-hero landing-container" aria-labelledby="page-title">
          <h1 id="page-title" className="journal-title">
            Changelog
          </h1>
          <p className="journal-sub">What shipped in Warg, and when. Every change, recorded in the product.</p>
          <ol className="changelog-list">
            {changelog.map((c) => (
              <li key={c.slug} id={c.slug} className="changelog-item">
                <div className="changelog-item__side">
                  <time dateTime={c.date} className="changelog-item__date">
                    {longDate(c.date)}
                  </time>
                </div>
                <div className="min-w-0">
                  <h2 className="changelog-item__title">
                    <Link href={`/changelog/${c.slug}`}>{c.title}</Link>
                  </h2>
                  <Panel tone={c.tone} className="changelog-item__stage">
                    <AutoVideo src={`/changelog/${c.slug}.mp4`} poster={`/changelog/${c.slug}.jpg`} label={`${c.title}: a recording of the change in Warg.`} className="changelog-item__video" />
                  </Panel>
                  <p className="changelog-item__summary">{c.summary}</p>
                  <Prose blocks={c.blocks} />
                </div>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <Footer />
    </>
  );
}
