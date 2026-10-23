import { NextResponse, type NextRequest } from "next/server";

/**
 * Off the public domain, every response says noindex, so warg2.vercel.app and preview deployments never compete
 * with trywarg.com in search. Once trywarg.com is connected, set WARG_CANONICAL_REDIRECT=1 and every request to the
 * old host is sent there for good (301), path and query kept.
 */
const CANONICAL = "trywarg.com";
const OLD_HOSTS = ["warg2.vercel.app"];

export function proxy(request: NextRequest) {
  const host = request.headers.get("host")?.split(":")[0] ?? "";
  if (process.env.WARG_CANONICAL_REDIRECT === "1" && OLD_HOSTS.includes(host)) {
    const url = new URL(request.nextUrl.pathname + request.nextUrl.search, `https://${CANONICAL}`);
    return NextResponse.redirect(url, 301);
  }
  const res = NextResponse.next();
  if (host !== CANONICAL) res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
