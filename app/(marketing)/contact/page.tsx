import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/landing/contact-form";
import { Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { contact as c } from "@/content/landing";
import { breadcrumbs, jsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({ title: "Contact", description: c.line, path: "/contact" });

export default function ContactPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs([{ name: "Contact", path: "/contact" }])) }} />
      <SiteHeader />
      <main>
        <section className="landing-hero landing-container contact">
          <div>
            <h1 className="type-hero">{c.title}</h1>
            <p className="type-feature mt-1 text-ink-secondary">{c.line}</p>
            <ul className="mt-10 grid gap-2.5">
              {c.other.map((o) => (
                <li key={o.title} className="rounded-[8px] bg-[var(--landing-card)] p-5">
                  <p className="text-[16px] text-ink">{o.title}</p>
                  <p className="text-[16px] text-ink-secondary">{o.line}</p>
                  <Link href={o.href} className="learn-link mt-2 inline-block">
                    {o.link} <span className="arrow">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <ContactForm />
        </section>
      </main>
      <Footer />
    </>
  );
}
