import Link from "next/link";
import { docGroups, docPath, docs, type DocPage } from "@/content/docs";
import { cn } from "@/lib/cn";
import { outline, Prose } from "./prose";

/** A docs page: the sections on the left, the page in the middle, what is on it to the right. */
export function DocsView({ page }: { page: DocPage }) {
  const i = docs.indexOf(page);
  const prev = docs[i - 1];
  const next = docs[i + 1];
  const toc = outline(page.blocks);
  return (
    <div className="docs landing-container">
      <nav className="docs__nav" aria-label="Documentation">
        {docGroups.map((g) => (
          <div key={g.group} className="docs__group">
            <p className="docs__group-title">{g.group}</p>
            <ul>
              {g.pages.map((d) => (
                <li key={d.slug}>
                  <Link href={docPath(d)} aria-current={d === page ? "page" : undefined} className={cn("docs__link", d === page && "docs__link--on")}>
                    {d.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <article className="docs__main">
        <p className="product-eyebrow">{page.group}</p>
        <h1 className="docs__title">{page.title}</h1>
        <p className="docs__lead">{page.description}</p>
        <Prose blocks={page.blocks} />
        <div className="docs__pager">
          {prev ? (
            <Link href={docPath(prev)} className="docs__pager-link">
              <span>Previous</span>
              {prev.title}
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link href={docPath(next)} className="docs__pager-link docs__pager-link--next">
              <span>Next</span>
              {next.title}
            </Link>
          )}
        </div>
      </article>
      <aside className="docs__toc" aria-label="On this page">
        {toc.length > 0 && (
          <>
            <p className="docs__group-title">On this page</p>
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
  );
}
