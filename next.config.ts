import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  // The embedded Postgres ships its own WebAssembly files, which must load from node_modules as they are.
  serverExternalPackages: ["@electric-sql/pglite"],
  // Shadow mode and Slack folded into the agents and approvals pages.
  // Warg's own landing page frames the app, and nobody else's may. These apply to everything the server sends.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; form-action 'self'; object-src 'none'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/product/shadow", destination: "/product/agents#watch", permanent: true },
      { source: "/product/slack", destination: "/product/approvals#where", permanent: true },
    ];
  },
};

export default nextConfig;
