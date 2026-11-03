import { NextResponse, type NextRequest } from "next/server";

/**
 * Off the public domain, every response says noindex, so warg2.vercel.app and preview deployments never compete
 * with trywarg.com in search. Once trywarg.com is connected, set WARG_CANONICAL_REDIRECT=1 and every request to the
 * old host is sent there for good (301), path and query kept.
 */
const CANONICAL = "trywarg.com";
const DOCS = `docs.${CANONICAL}`;
const OLD_HOSTS = ["warg2.vercel.app"];
/** Files and routes the docs host serves as they are, without the /docs prefix. */
const SHARED = /^\/(_next|fonts|og|landing|brand|logos|onboarding|favicon|robots\.txt|sitemap\.xml|llms\.txt|apple-icon|icon)/;

export function proxy(request: NextRequest) {
  const host = request.headers.get("host")?.split(":")[0] ?? "";
  if (process.env.WARG_CANONICAL_REDIRECT === "1" && OLD_HOSTS.includes(host)) {
    const url = new URL(request.nextUrl.pathname + request.nextUrl.search, `https://${CANONICAL}`);
    return NextResponse.redirect(url, 301);
  }
  const path = request.nextUrl.pathname;
  // Internal pages (recording stages, the component sheet) exist for a laptop, never for the public.
  if (process.env.VERCEL && (path === "/dev" || path.startsWith("/dev/"))) return new NextResponse("Not found", { status: 404 });
  // Every docs page as Markdown: /docs/sdks.md here, or sdks.md on the docs host.
  if (path.endsWith(".md") && !SHARED.test(path) && (host.startsWith("docs.") || path === "/docs.md" || path.startsWith("/docs/"))) {
    const slug = path.slice(1, -3).replace(/^docs\/?/, "");
    const url = request.nextUrl.clone();
    url.pathname = `/docs-md/${slug || "index"}`;
    return NextResponse.rewrite(url);
  }
  // The docs on their own host: docs.trywarg.com/sdks is the /docs/sdks page.
  if (host.startsWith("docs.") && !path.startsWith("/docs") && !SHARED.test(path)) {
    const url = request.nextUrl.clone();
    url.pathname = path === "/" ? "/docs" : `/docs${path}`;
    const res = NextResponse.rewrite(url);
    if (host !== DOCS) res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  }
  // Once the docs have their own host, the main site's /docs pages move there for good.
  const docsUrl = process.env.NEXT_PUBLIC_DOCS_URL;
  if (docsUrl && !host.startsWith("docs.") && (path === "/docs" || path.startsWith("/docs/"))) {
    return NextResponse.redirect(new URL(path.slice(5) + request.nextUrl.search, docsUrl.endsWith("/") ? docsUrl : `${docsUrl}/`), 301);
  }
  const res = NextResponse.next();
  if (host !== CANONICAL && host !== DOCS) res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
