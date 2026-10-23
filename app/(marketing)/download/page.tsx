import type { Metadata } from "next";
import Link from "next/link";
import { ChevronUp, Clock } from "lucide-react";
import { WargMark } from "@/components/brand/warg-mark";
import { Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { downloadPage as d } from "@/content/landing";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Download", description: d.line, path: "/download" });

function PlatformIcon({ id }: { id: string }) {
  if (id === "macos")
    return (
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
        <path fill="currentColor" d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.8-2-1.6-.2-3.1.9-3.9.9s-2-.9-3.4-.9c-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.6-1-2.6-4.1ZM13.9 5c.7-.8 1.2-2 1-3.1-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.9-1.4Z" />
      </svg>
    );
  if (id === "windows")
    return (
      <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden>
        <path fill="currentColor" d="M3 5.5 10.5 4.5v7H3zM11.5 4.4 21 3v8.5h-9.5zM3 12.5h7.5v7L3 18.5zM11.5 12.5H21V21l-9.5-1.4z" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
      <path fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" d="M12 3c-2 0-3 1.7-3 4 0 1.5-.4 2.6-1.4 4.1C6.2 13.2 5 15 5.7 17.5c.4 1.4 1.6 2.6 3.3 3h6c1.7-.4 2.9-1.6 3.3-3 .7-2.5-.5-4.3-1.9-6.4C15.4 9.6 15 8.5 15 7c0-2.3-1-4-3-4Z" />
      <circle cx="10.5" cy="7.5" r=".8" fill="currentColor" />
      <circle cx="13.5" cy="7.5" r=".8" fill="currentColor" />
    </svg>
  );
}

/** In the shape of Cursor's download page: the app icon, the version, a card per platform. The apps are coming soon. */
export default function DownloadPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="landing-hero landing-container">
          <div className="flex items-center gap-8 max-[599px]:flex-col max-[599px]:items-start">
            <span className="dl-icon" aria-hidden>
              <WargMark size={66} />
            </span>
            <div>
              <h1 className="type-feature text-ink">{d.title}</h1>
              <p className="type-feature text-ink-secondary">{d.line}</p>
              <div className="mt-5">
                <Link href={d.open.href} className="pill pill--filled pill--lg">
                  {d.open.label}
                </Link>
              </div>
            </div>
          </div>

          <div className="dl-version">
            <div className="flex items-center justify-between py-6">
              <p className="flex items-center gap-3 text-[26px] text-ink">
                {d.version}
                <span className="rounded-full border border-[var(--landing-outline)] px-2.5 py-0.5 text-[14px]">{d.versionBadge}</span>
              </p>
              <ChevronUp className="size-5 text-ink" aria-hidden />
            </div>
            <ul className="dl-grid">
              {d.platforms.map((p) => (
                <li key={p.id} className="dl-card">
                  <p className="flex items-center gap-2.5 text-[17px] font-medium text-ink">
                    <PlatformIcon id={p.id} />
                    {p.name}
                  </p>
                  <ul className="mt-5">
                    {p.rows.map((r) => (
                      <li key={r} className="flex items-center justify-between border-b border-border py-4 text-[16px] text-ink-secondary last:border-b-0">
                        {r}
                        <span className="flex items-center gap-1.5 text-[13px] text-ink-tertiary">
                          <Clock className="size-3.5" aria-hidden />
                          {d.soon}
                        </span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
            <Link href={d.notes.href} className="learn-link mt-6 inline-block">
              {d.notes.label} <span className="arrow">→</span>
            </Link>
          </div>

          <div className="dl-version mt-16">
            <p className="py-6 text-[26px] text-ink">{d.today.title}</p>
            <ul className="dl-grid dl-grid--two">
              {d.today.items.map((t) => (
                <li key={t.name} className="dl-card flex items-center justify-between gap-6">
                  <span>
                    <span className="block text-[17px] font-medium text-ink">{t.name}</span>
                    <span className="block text-[16px] text-ink-secondary">{t.line}</span>
                  </span>
                  <Link href={t.href} className="pill pill--soft pill--lg shrink-0">
                    {t.cta}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
