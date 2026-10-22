import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  // Shadow mode and Slack folded into the agents and approvals pages.
  async redirects() {
    return [
      { source: "/product/shadow", destination: "/product/agents#watch", permanent: true },
      { source: "/product/slack", destination: "/product/approvals#where", permanent: true },
    ];
  },
};

export default nextConfig;
