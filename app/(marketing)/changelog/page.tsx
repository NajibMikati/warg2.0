import type { Metadata } from "next";
import Link from "next/link";
import { longDate } from "@/lib/dates";
import { Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { changelog } from "@/content/changelog";
import { breadcrumbs, jsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Changelog", description: "What shipped in Warg, and when: approvals, policies, agents, money checks, reports and exports.", path: "/changelog" });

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
          <p className="journal-sub">What shipped in Warg, and when.</p>
          <ol className="changelog-list">
            {changelog.map((c) => (
              <li key={c.slug} className="changelog-item">
                <time dateTime={c.date} className="changelog-item__date">
                  {longDate(c.date)}
                </time>
                <div>
                  <Link href={`/changelog/${c.slug}`} className="changelog-item__title">
                    {c.title}
                  </Link>
                  <p className="changelog-item__summary">{c.summary}</p>
                  <Link href={`/changelog/${c.slug}`} className="changelog-item__shot" tabIndex={-1} aria-hidden>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/landing/screens/${c.still}-light.webp`} alt="" loading="lazy" decoding="async" className="dark:hidden" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/landing/screens/${c.still}-dark.webp`} alt="" loading="lazy" decoding="async" className="hidden dark:block" />
                  </Link>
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
