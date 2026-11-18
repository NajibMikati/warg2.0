import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";

/**
 * What a page may load: only Warg's own files. Warg uses no third-party scripts, fonts, images or requests, so anything
 * else is refused, including an injected script sending data elsewhere.
 *
 * script-src still allows inline scripts, because Next's own page data and our pre-paint scripts are inline and most
 * pages are static. A nonce would need a fresh render of every page (node_modules/next/dist/docs/01-app/02-guides/
 * content-security-policy.md). So this does not stop a script injected into a page from running; React's escaping does
 * that. Styles are inline because React writes style attributes, and the landing page styles its framed app.
 */
const PAGE_CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // data: for small inline images in CSS; blob: for previewing a chosen avatar before it is cropped.
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${dev ? " ws:" : ""}`,
  "media-src 'self'",
  // Warg's own landing page frames the app, and nobody else's may.
  "frame-src 'self'",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

/** The API answers with JSON and never needs to load or be framed by anything. */
const API_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
const API_HEADERS = [
  { key: "Content-Security-Policy", value: API_CSP },
  { key: "X-Frame-Options", value: "DENY" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  // The embedded Postgres ships its own WebAssembly files, which must load from node_modules as they are.
  serverExternalPackages: ["@electric-sql/pglite"],
  // These apply to everything the server sends. A later match replaces an earlier one's header of the same name.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: PAGE_CSP },
          // A year, on every subdomain. Not `preload`: that is a separate, slow to undo, decision for the domain's owner.
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      { source: "/v1/:path*", headers: API_HEADERS },
      { source: "/api/:path*", headers: API_HEADERS },
      { source: "/internal/:path*", headers: API_HEADERS },
    ];
  },
  async redirects() {
    return [
      // Warg 3.0: six product pages became four. Each old address goes to the nearest new page, so links and search
      // rankings carry over. /product/shadow is a page again, so its old redirect to /product/agents is gone.
      { source: "/product/agents", destination: "/product/shadow", permanent: true },
      { source: "/product/approvals", destination: "/product/verdicts", permanent: true },
      { source: "/product/policies", destination: "/product/verdicts", permanent: true },
      { source: "/product/customers", destination: "/product/grading", permanent: true },
      { source: "/product/money", destination: "/product/grading", permanent: true },
      { source: "/product/slack", destination: "/product/shadow", permanent: true },
      // Policy templates became task packs, on one page.
      { source: "/templates/:slug", destination: "/templates", permanent: true },
      // Warg 2.0's integration pages described approvals and money checks; 3.0 lists its connections on one page.
      { source: "/integrations/:slug", destination: "/integrations", permanent: true },
    ];
  },
};

export default nextConfig;
