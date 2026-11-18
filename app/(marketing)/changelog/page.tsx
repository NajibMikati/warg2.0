import type { Metadata } from "next";
import Link from "next/link";
import { Panel } from "@/components/landing/motion/panel";
import { Prose } from "@/components/landing/prose";
import { longDate } from "@/lib/dates";
import { Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { changelog } from "@/content/changelog";
import { ReleaseMedia } from "@/components/landing/release-media";
import { breadcrumbs, jsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Changelog", description: "What shipped in Warg, and when: tasks, cases, verdicts and the evidence behind them.", path: "/changelog" });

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
            {changelog.filter((c) => !c.era).map((c) => (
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
                    <ReleaseMedia c={c} />
                  </Panel>
                  <p className="changelog-item__summary">{c.summary}</p>
                  <Prose blocks={c.blocks} />
                </div>
              </li>
            ))}
          </ol>
          <section aria-labelledby="archive-title" className="mt-24">
            <h2 id="archive-title" className="changelog-item__title">Warg 2.0, archived</h2>
            <p className="journal-sub">Releases of Warg 2.0, the control product for agents already live. It is set aside, not gone: its control returns once a task&apos;s verdict is go.</p>
            <ul className="mt-6 flex flex-col gap-3">
              {changelog.filter((c) => c.era).map((c) => (
                <li key={c.slug} className="flex flex-wrap items-baseline gap-x-4 text-[15px]">
                  <time dateTime={c.date} className="w-36 shrink-0 text-ink-secondary">{longDate(c.date)}</time>
                  <Link href={`/changelog/${c.slug}`} className="text-ink hover:underline">{c.title}</Link>
                </li>
              ))}
            </ul>
          </section>
        </section>
      </main>
      <Footer />
    </>
  );
}
