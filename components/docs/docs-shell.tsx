import Link from "next/link";
import { WargMark } from "@/components/brand/warg-mark";
import { outline, Prose } from "@/components/landing/prose";
import { allDocs, docTabs, tabOf, type DocEntry } from "@/content/docs-nav";

/** Warg 2.0's guides are set aside: they answer at their addresses, and the sidebar, tabs and search leave them out. */
const visibleGroups = (t: (typeof docTabs)[number]) => t.groups.filter((g) => !g.hidden).map((g) => ({ ...g, pages: g.pages.filter((p) => !p.hidden) })).filter((g) => g.pages.length);
const shownTabs = docTabs.filter((t) => visibleGroups(t).length);
const hiddenSlugs = new Set(docTabs.flatMap((t) => t.groups.flatMap((g) => g.pages.filter((p) => g.hidden || p.hidden).map((p) => p.slug))));
import { cn } from "@/lib/cn";
import { docUrl, siteHref } from "@/lib/seo";
import { PageActions } from "./copy-page";
import { DocsHome, homeOutline } from "./docs-home";
import { DocsMenu } from "./docs-menu";
import { DocsScroll } from "./docs-scroll";
import { DocsSearch } from "./docs-search";
import { DocsToc } from "./docs-toc";

const href = (slug: string) => (slug ? `/docs/${slug}` : "/docs");
const TAB_LABEL: Record<string, string> = { guides: "Docs", architecture: "Architecture", api: "API", sdks: "SDKs", integrations: "Integrations" };

/** The docs header, in one row as on cursor.com/docs: the mark, the sections, search, and sign in. */
function Header({ active }: { active: string }) {
  const items = allDocs.filter((d) => !hiddenSlugs.has(d.slug)).map((d) => ({ href: href(d.slug), title: d.title, group: d.group, tab: TAB_LABEL[d.tab] ?? d.tab }));
  return (
    <header className="dx-header">
      <Link href="/docs" className="dx-brand" aria-label="Warg docs home">
        <WargMark size={22} />
        <span className="dx-brand__name">Warg</span>
        <span className="dx-brand__docs">Docs</span>
      </Link>
      <nav className="dx-tabs" aria-label="Documentation sections">
        {shownTabs.map((t) => (
          <Link key={t.id} href={href(visibleGroups(t)[0]!.pages[0]!.slug)} className={cn("dx-tab", t.id === active && "dx-tab--on")} aria-current={t.id === active ? "page" : undefined}>
            {TAB_LABEL[t.id] ?? t.label}
          </Link>
        ))}
      </nav>
      <div className="dx-search">
        <DocsSearch items={items} />
      </div>
      <div className="dx-actions">
        <Link href={siteHref("/tasks")} className="pill pill--soft">
          Sign in
        </Link>
        <Link href={siteHref("/tasks")} className="pill pill--filled">
          Run Warg in your browser
        </Link>
      </div>
    </header>
  );
}

export function DocsShell({ page }: { page: DocEntry }) {
  const tab = tabOf(page.slug);
  const home = page.slug === "";
  const archived = hiddenSlugs.has(page.slug);
  const inTab = (archived ? tab.groups : visibleGroups(tab)).flatMap((g) => g.pages);
  const i = inTab.findIndex((p) => p.slug === page.slug);
  const prev = inTab[i - 1];
  const next = inTab[i + 1];
  const toc = home ? homeOutline : outline(page.blocks);
  const group = tab.groups.find((g) => g.pages.some((p) => p.slug === page.slug))!;
  return (
    <>
      <Header active={tab.id} />
      <div className="dx-body">
        <DocsMenu label={home ? "Docs" : page.title}>
          <nav className="dx-mtabs" aria-label="Documentation sections">
            {shownTabs.map((t) => (
              <Link key={t.id} href={href(visibleGroups(t)[0]!.pages[0]!.slug)} className={cn("dx-mtab", t.id === tab.id && "dx-mtab--on")}>
                {TAB_LABEL[t.id] ?? t.label}
              </Link>
            ))}
          </nav>
          <nav aria-label={tab.label} className="dx-side">
            {visibleGroups(tab).map((g) => (
              <div key={g.title} className="dx-side__group">
                <p className="dx-side__title">{g.title}</p>
                <ul>
                  {g.pages.map((p) => (
                    <li key={p.slug}>
                      <Link href={href(p.slug)} aria-current={p.slug === page.slug ? "page" : undefined} className={cn("dx-side__link", p.slug === page.slug && "dx-side__link--on")}>
                        {p.endpoint && <span className="docs-method" data-method={p.endpoint.method}>{p.endpoint.method === "DELETE" ? "DEL" : p.endpoint.method}</span>}
                        <span>{p.slug === "" ? "Welcome" : p.title}</span>
                        {(p.draft || p.planned) && <span className="dx-side__soon">Soon</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </DocsMenu>
        <DocsScroll>
        <div className={cn("dx-main", tab.id === "api" && page.slug !== "api" && page.slug.split("/").length === 2 && !["api/authentication", "api/errors", "api/idempotency", "api/pagination", "api/rate-limits", "api/record", "api/approvals", "api/webhooks"].includes(page.slug) && "dx-main--wide")}>
          <article className="docs-article">
            <p className="dx-crumb">
            {TAB_LABEL[tab.id] ?? tab.label}
            {group.title !== page.title && (
              <>
                <span aria-hidden>/</span>
                {group.title}
              </>
            )}
          </p>
            <h1 className="dx-title">
              {home ? "Warg documentation" : page.title}
              {page.draft && <span className="docs-draft-badge">Draft</span>}
            </h1>
            {home ? (
              <>
                <div className="dx-page-actions mt-4">
                  <PageActions markdownUrl={`${docUrl(page.slug)}.md`} />
                </div>
                <DocsHome />
              </>
            ) : (
              <>
                <p className="dx-lead">{page.description}</p>
                {page.endpoint && (
                  <p className="docs-endpoint">
                    <span className="docs-method" data-method={page.endpoint.method}>
                      {page.endpoint.method}
                    </span>
                    <code>{page.endpoint.path}</code>
                  </p>
                )}
                {archived && <aside className="docs-draft-note">This page documents Warg 2.0, which is archived. Its control features return once a task&apos;s verdict is go. Start with <Link href={href("first-verdict")}>your first verdict</Link>.</aside>}
                {page.planned && <aside className="docs-draft-note">Not built yet. This page describes the plan, and the details may change.</aside>}
                {page.demoOnly && <aside className="docs-draft-note">This works in the demo today, and is not connected for a real workspace yet. See <Link href={href("architecture/status")}>what is built</Link>.</aside>}
                {page.draft && (
                  <aside className="docs-draft-note">
                    This page is being written. Its sections are laid out below; <Link href={siteHref("/contact?source=docs")}>tell us</Link> which you need first.
                  </aside>
                )}
                {/* The sidebar holds these on a wide screen. Without it, they sit above the page. */}
                <div className="dx-page-actions">
                  <PageActions markdownUrl={`${docUrl(page.slug)}.md`} />
                </div>
                <div className={cn(page.draft && "docs-draft-body")}>
                  <Prose blocks={page.blocks} />
                </div>
              </>
            )}
            <nav className="docs__pager" aria-label="Previous and next">
              {prev ? (
                <Link href={href(prev.slug)} className="docs__pager-link">
                  <span>Previous</span>
                  {prev.slug === "" ? "Welcome" : prev.title}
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
          <aside className="dx-toc" aria-label="On this page">
            {toc.length > 0 && (
              <DocsToc items={toc} />
            )}
            <div className="dx-toc__actions">
              <PageActions markdownUrl={`${docUrl(page.slug)}.md`} />
            </div>
          </aside>
        </div>
        <footer className="dx-footer">
          <span>© 2026 Warg</span>
          <span>
            <Link href={siteHref("/")}>trywarg.com</Link>
            <Link href={siteHref("/changelog")}>Changelog</Link>
            <Link href={siteHref("/contact")}>Contact</Link>
          </span>
        </footer>
        </DocsScroll>
      </div>
    </>
  );
}
