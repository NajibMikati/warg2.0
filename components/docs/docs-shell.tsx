import Link from "next/link";
import { WargMark } from "@/components/brand/warg-mark";
import { outline, Prose } from "@/components/landing/prose";
import { allDocs, docTabs, tabOf, type DocEntry } from "@/content/docs-nav";
import { cn } from "@/lib/cn";
import { siteHref } from "@/lib/seo";
import { DocsMenu } from "./docs-menu";
import { DocsSearch } from "./docs-search";

const href = (slug: string) => (slug ? `/docs/${slug}` : "/docs");

/** The docs site's own header: the mark and "Docs", the tabs, search, and the way back to Warg. */
function Header({ active }: { active: string }) {
  const items = allDocs.map((d) => ({ href: href(d.slug), title: d.title, group: d.group, tab: docTabs.find((t) => t.id === d.tab)!.label }));
  return (
    <header className="docs-header">
      <div className="docs-header__top">
        <Link href="/docs" className="docs-header__brand" aria-label="Warg docs home">
          <WargMark size={20} />
          <span className="docs-header__name">Warg</span>
          <span className="docs-header__badge">Docs</span>
        </Link>
        <DocsSearch items={items} />
        <div className="docs-header__actions">
          <Link href={siteHref("/")} className="docs-header__link">
            trywarg.com
          </Link>
          <Link href={siteHref("/sign-up?source=docs")} className="pill pill--filled">
            Start in shadow
          </Link>
        </div>
      </div>
      <nav className="docs-tabs" aria-label="Documentation sections">
        {docTabs.map((t) => (
          <Link key={t.id} href={href(t.groups[0]!.pages[0]!.slug)} className={cn("docs-tab", t.id === active && "docs-tab--on")} aria-current={t.id === active ? "page" : undefined}>
            {t.label}
          </Link>
        ))}
        <Link href={siteHref("/changelog")} className="docs-tab">
          Changelog
        </Link>
      </nav>
    </header>
  );
}

export function DocsShell({ page }: { page: DocEntry }) {
  const tab = tabOf(page.slug);
  const inTab = tab.groups.flatMap((g) => g.pages);
  const i = inTab.findIndex((p) => p.slug === page.slug);
  const prev = inTab[i - 1];
  const next = inTab[i + 1];
  const toc = outline(page.blocks);
  const group = tab.groups.find((g) => g.pages.some((p) => p.slug === page.slug))!;
  return (
    <>
      <Header active={tab.id} />
      <div className="docs-body">
        <DocsMenu>
          <nav aria-label={tab.label}>
            {tab.groups.map((g) => (
              <div key={g.title} className="docs-side-group">
                <p className="docs-side-group__title">{g.title}</p>
                <ul>
                  {g.pages.map((p) => (
                    <li key={p.slug}>
                      <Link href={href(p.slug)} aria-current={p.slug === page.slug ? "page" : undefined} className={cn("docs-side-link", p.slug === page.slug && "docs-side-link--on")}>
                        {p.endpoint && <span className="docs-method" data-method={p.endpoint.method}>{p.endpoint.method === "DELETE" ? "DEL" : p.endpoint.method}</span>}
                        <span>{p.title}</span>
                        {p.draft && <span className="docs-side-draft" aria-label="being written" />}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </DocsMenu>
        <article className="docs-article">
          <p className="docs-crumb">
            {tab.label} <span aria-hidden>/</span> {group.title}
          </p>
          <h1 className="docs-article__title">
            {page.title}
            {page.draft && <span className="docs-draft-badge">Draft</span>}
          </h1>
          <p className="docs-article__lead">{page.description}</p>
          {page.endpoint && (
            <p className="docs-endpoint">
              <span className="docs-method" data-method={page.endpoint.method}>
                {page.endpoint.method}
              </span>
              <code>{page.endpoint.path}</code>
            </p>
          )}
          {page.draft && (
            <aside className="docs-draft-note">
              This page is being written. Its sections are laid out below; <Link href={siteHref("/contact?source=docs")}>tell us</Link> which you need first.
            </aside>
          )}
          <div className={cn(page.draft && "docs-draft-body")}>
            <Prose blocks={page.blocks} />
          </div>
          <nav className="docs__pager" aria-label="Previous and next">
            {prev ? (
              <Link href={href(prev.slug)} className="docs__pager-link">
                <span>Previous</span>
                {prev.title}
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link href={href(next.slug)} className="docs__pager-link docs__pager-link--next">
                <span>Next</span>
                {next.title}
              </Link>
            )}
          </nav>
        </article>
        <aside className="docs-toc" aria-label="On this page">
          {toc.length > 0 && (
            <>
              <p className="docs-side-group__title">On this page</p>
              <ul>
                {toc.map((t) => (
                  <li key={t.id}>
                    <a href={`#${t.id}`}>{t.title}</a>
                  </li>
                ))}
              </ul>
            </>
          )}
        </aside>
      </div>
      <footer className="docs-footer">
        <span>© 2026 Warg</span>
        <span>
          <Link href={siteHref("/")}>trywarg.com</Link>
          <Link href={siteHref("/changelog")}>Changelog</Link>
          <Link href={siteHref("/contact")}>Contact</Link>
        </span>
      </footer>
    </>
  );
}
