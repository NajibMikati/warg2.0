import Link from "next/link";
import { Panel } from "@/components/landing/motion/panel";
import { siteHref } from "@/lib/seo";

const start = [
  { title: "Quickstart", body: "Connect your first agent and read what Warg would have decided, in ten minutes.", href: "/docs/quickstart" },
  { title: "How Warg works", body: "The path every action takes: policy, limit, person, record.", href: "/docs/how-warg-works" },
  { title: "Core concepts", body: "Actions, decisions, limits, approval authority and the record.", href: "/docs/concepts" },
];

const areas = [
  { title: "Money checks", body: "Every refund and credit matched against what the payment system really paid.", href: "/docs/money-checks" },
  { title: "Approvals", body: "Refunds and payments over a limit go to someone allowed to approve that amount.", href: "/docs/approvals" },
  { title: "Reports", body: "A month-end report finance can sign off on, closed with two signatures.", href: "/docs/reports" },
  { title: "Policies", body: "Spending rules written as sentences, checked step by step, tested before you publish.", href: "/docs/policies" },
  { title: "Agents and limits", body: "How much each agent may pay alone, and how limits follow the record.", href: "/docs/agents-and-limits" },
  { title: "Customers", body: "The same rules cover customers: one history each, with promises and personal data on the record.", href: "/docs/customers" },
];

/** The docs home: what Warg is, the product at work, where to start, and every area of the docs. */
export function DocsHome() {
  const build = [
    { title: "Architecture", body: "The decision engine, the hash chain, tenant isolation and every failure mode, in depth.", href: "/docs/architecture" },
    { title: "API reference", body: "Check actions before agents take them, and read the record over HTTP.", href: "/docs/api" },
    { title: "SDKs", body: "TypeScript, Python and Go libraries, a CLI and an MCP server.", href: "/docs/sdks" },
    { title: "Integrations", body: "Stripe, NetSuite, Shopify, Decagon, Sierra, Intercom Fin, Slack and more.", href: "/docs/integrations" },
  ];
  return (
    <div className="docs-home">
      <p className="docs-home__lead">
        Warg controls the money your AI agents move. It approves, checks and records every refund, credit and payment they make, and the rest of what they do, across Decagon, Sierra, Intercom Fin and the agents you build.
      </p>
      <Panel tone="petrol" className="docs-home__hero">
        <video className="docs-home__video" src="/changelog/warg-1.mp4" poster="/changelog/warg-1.jpg" autoPlay muted loop playsInline preload="metadata" aria-label="The Warg approvals queue: a refund over its limit, why it needs a person, and the decision." />
      </Panel>

      <h2 id="start-here">Start here</h2>
      <div className="docs-cards docs-cards--3">
        {start.map((c) => (
          <Link key={c.href} href={c.href} className="docs-card">
            <span className="docs-card__title">{c.title}</span>
            <span className="docs-card__body">{c.body}</span>
          </Link>
        ))}
      </div>

      <h2 id="what-you-can-do">What you can do with Warg</h2>
      <div className="docs-cards">
        {areas.map((c) => (
          <Link key={c.href} href={c.href} className="docs-card">
            <span className="docs-card__title">{c.title}</span>
            <span className="docs-card__body">{c.body}</span>
          </Link>
        ))}
      </div>

      <h2 id="build">Build with Warg</h2>
      <div className="docs-cards docs-cards--3">
        {build.map((c) => (
          <Link key={c.href} href={c.href} className="docs-card">
            <span className="docs-card__title">{c.title}</span>
            <span className="docs-card__body">{c.body}</span>
          </Link>
        ))}
      </div>

      <h2 id="more-resources">More resources</h2>
      <ul className="docs-links">
        {[
          ["Changelog", "/changelog", "What shipped, with a video of each change."],
          ["Templates", "/templates", "Policies Warg already runs, ready to start from."],
          ["Blog", "/blog", "Notes on running AI agents with control."],
        ].map(([t, h, b]) => (
          <li key={h}>
            <Link href={siteHref(h!)}>
              <span>{t}</span>
              <span>{b}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export const homeOutline = [
  { id: "start-here", title: "Start here" },
  { id: "what-you-can-do", title: "What you can do with Warg" },
  { id: "build", title: "Build with Warg" },
  { id: "more-resources", title: "More resources" },
];
