import Link from "next/link";
import { docsHref } from "@/lib/seo";
import { Section } from "./product/kit";

/**
 * Integrations in Warg 3.0: the three connections, each read-only toward the work as it runs today. Marked plainly as
 * supported, meaning it works in the product now, or planned. Warg 2.0's integration pages (approvals in Slack, money
 * checks) are set aside with the control product.
 */
type Row = { name: string; line: string; status: "Supported" | "Planned" };

const groups: { id: string; title: string; sub: string; rows: Row[] }[] = [
  {
    id: "today",
    title: "Available now",
    sub: "Every integration below connects through one of these.",
    rows: [
      { name: "A file of past cases", line: "CSV or JSON, one case per row: the team's answer, the AI's, and what really happened. Graded in your browser before it is imported.", status: "Supported" },
      { name: "TypeScript SDK", line: "shadow() wraps the tools your agent already has. Writes are captured and answered, never run; reads run as today.", status: "Supported" },
      { name: "REST API", line: "Import cases, capture the AI's actions on a live case, and send the outcome when it closes.", status: "Supported" },
    ],
  },
  {
    id: "ai",
    title: "AI agents",
    sub: "Any agent can run in shadow mode today through the SDK. Native integrations are on the roadmap.",
    rows: [
      { name: "Decagon", line: "Shadow Decagon agents on real conversations.", status: "Planned" },
      { name: "Sierra", line: "Shadow Sierra voice and chat agents.", status: "Planned" },
      { name: "Intercom Fin", line: "Shadow Fin on real conversations.", status: "Planned" },
      { name: "MCP servers", line: "Point the agent's tool server at Warg, so writes stop there.", status: "Planned" },
    ],
  },
  {
    id: "cases",
    title: "Case sources",
    sub: "Read-only connections to the systems where work arrives.",
    rows: [
      { name: "Zendesk", line: "New and closed tickets as cases.", status: "Planned" },
      { name: "Salesforce", line: "Cases and their history.", status: "Planned" },
      { name: "Queues and webhooks", line: "Kafka, Amazon SQS or a second webhook address, beside the existing consumers.", status: "Planned" },
    ],
  },
  {
    id: "outcomes",
    title: "Outcome sources",
    sub: "Systems of record that provide the ground truth each decision is scored against.",
    rows: [
      { name: "Stripe", line: "What was really refunded, and whether it was reversed.", status: "Planned" },
      { name: "Shopify", line: "Orders, returns and credits as they stood at close.", status: "Planned" },
      { name: "NetSuite", line: "What was really paid against each invoice.", status: "Planned" },
      { name: "Okta", line: "The access that was granted, and whether it was revoked.", status: "Planned" },
      { name: "Snowflake", line: "Final outcomes from a warehouse table.", status: "Planned" },
    ],
  },
];

export function IntegrationsView() {
  return (
    <>
      <section className="landing-hero landing-container" aria-labelledby="page-title">
        <h1 id="page-title" className="journal-title">Integrations</h1>
        <p className="journal-sub">Warg connects to your agents, the systems where cases arrive, and the systems of record that hold the outcome. Every connection is read-only and sits outside your production path.</p>
        <div className="landing-hero__ctas mt-8">
          <Link href="/past-cases" className="pill pill--filled pill--lg">Try with your data</Link>
          <Link href={`${docsHref}/first-verdict`} className="pill pill--soft pill--lg">The quickstart →</Link>
        </div>
      </section>
      {groups.map((g) => (
        <Section key={g.id} id={`int-${g.id}`} title={g.title} sub={g.sub}>
          <ul className="tpl-grid">
            {g.rows.map((r) => (
              <li key={r.name}>
                <div className="tpl-card">
                  <span className="tpl-card__meta">{r.status === "Supported" ? "Available" : "Coming soon"}</span>
                  <span className="tpl-card__title">{r.name}</span>
                  <span className="tpl-card__body">{r.line}</span>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      ))}
      <Section id="int-ask" title="Need a different integration" sub="Tell us which systems you use and we will confirm what is supported today.">
        <Link href="/contact?source=integrations" className="pill pill--soft pill--lg">Contact us</Link>
      </Section>
    </>
  );
}
