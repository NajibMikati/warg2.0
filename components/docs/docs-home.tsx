import Link from "next/link";
import { Panel } from "@/components/landing/motion/panel";
import { siteHref } from "@/lib/seo";

const start = [
  { title: "Your first verdict", body: "Import last month's closed cases and find out whether AI can take a task over. No code needed.", href: "/docs/first-verdict" },
  { title: "How grading works", body: "Two tracks per case, graded by what really happened, and a rate honest about the evidence.", href: "/docs/grading" },
  { title: "Shadowing live cases", body: "Run the AI beside your team. Reads pass through; writes are captured and never sent.", href: "/docs/shadow" },
];

const areas = [
  { title: "Tasks and verdicts", body: "Each recurring task, its success rate, the lowest rate the evidence supports, and go or not yet.", href: "/docs/grading" },
  { title: "Cases", body: "The team's steps and the AI's side by side, against the outcome, with where they differ.", href: "/docs/grading" },
  { title: "Past cases", body: "A CSV or JSON of closed cases, graded in your browser before it is imported.", href: "/docs/first-verdict" },
  { title: "The SDK", body: "shadow() wraps your agent's tools; tasks and cases from code.", href: "/docs/shadow" },
];

/** The docs home: what Warg is, the product at work, where to start, and every area of the docs. */
export function DocsHome() {
  const build = [
    { title: "API reference", body: "Tasks, cases, captured actions and outcomes over HTTP.", href: "/docs/api/tasks" },
    { title: "SDKs", body: "The TypeScript SDK today, with shadow() for live cases.", href: "/docs/sdks" },
  ];
  return (
    <div className="docs-home">
      <p className="docs-home__lead">
        Warg shows which work AI can take over. It runs your AI on real cases beside your team, grades every answer by what really happened, and gives each task a verdict: go, or not yet. Nothing the AI does reaches a customer or a live system.
      </p>
      <Panel tone="petrol" className="docs-home__hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="docs-home__video dark:hidden" src="/landing/screens/tasksHero-light.webp" alt="Warg's Tasks page: four tasks, each with its rate, the lowest rate the evidence supports, and its verdict." />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="docs-home__video hidden dark:block" src="/landing/screens/tasksHero-dark.webp" alt="" aria-hidden />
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
          ["Changelog", "/changelog", "What shipped, and when."],
          ["Templates", "/templates", "Starting points for refunds, IT access, invoices and damage claims."],
          ["Blog", "/blog", "Notes on proving which work AI can take over."],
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
