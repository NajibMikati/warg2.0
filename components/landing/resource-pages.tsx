import Link from "next/link";
import { cta } from "@/content/landing";
import { accessFor, categories, faqFor, integrationBySlug, integrations, kindLabel, type Integration, type IntegrationCategory } from "@/content/integrations";
import { productPages } from "@/content/product";
import { templateBySlug, templates, type Template } from "@/content/templates";
import { getActionType, getPolicy } from "@/lib/data";
import { conditionFields, conditionText, outcomeText } from "@/lib/policy-language";
import { evaluate, rulesOf } from "@/lib/policy-eval";
import type { PolicyNode } from "@/lib/types";
import { BrandLogo } from "@/components/brand/brand-logo";
import { brandFor } from "@/lib/brands";
import { WargMark } from "@/components/brand/warg-mark";
import { Panel } from "./motion/panel";
import { Call } from "./product/sdk-call";
import { Section, VendorMark } from "./product/kit";

/** Integration and template pages: the landing design system, built from the app's own screens and policies. */

function Close({ title, href, label }: { title: string; href: string; label: string }) {
  return (
    <section className="final-cta landing-container" aria-labelledby="cta-title">
      <h2 id="cta-title" className="type-cta">
        {title}
      </h2>
      <div className="mt-7 flex justify-center">
        <Link href={href} className="pill pill--filled pill--lg">
          {label}
        </Link>
      </div>
      <p className="final-cta__or">
        {cta.or}{" "}
        <Link href={cta.demo.href} className="text-accent">
          {cta.demo.label}
        </Link>
      </p>
    </section>
  );
}

/** Links to the product pages, integrations and templates a page relates to. */
export function Related({ products = [], integrationSlugs = [], templateSlugs = [] }: { products?: string[]; integrationSlugs?: string[]; templateSlugs?: string[] }) {
  const groups = [
    { title: "Product", links: products.map((s) => productPages.find((p) => p.slug === s)).filter(Boolean).map((p) => ({ href: `/product/${p!.slug}`, label: p!.name })) },
    { title: "Integrations", links: integrationSlugs.map(integrationBySlug).filter(Boolean).map((i) => ({ href: `/integrations/${i!.slug}`, label: i!.name })) },
    { title: "Templates", links: templateSlugs.map(templateBySlug).filter(Boolean).map((t) => ({ href: `/templates/${t!.slug}`, label: getPolicy(t!.policyId)?.name ?? t!.slug })) },
  ].filter((g) => g.links.length);
  return (
    <Section id="related" title="Related." sub="Where this fits in the rest of Warg.">
      <div className="pp-related">
        {groups.map((g) => (
          <div key={g.title}>
            <p className="mb-2 text-[15px] text-ink-secondary">{g.title}</p>
            <ul className="flex flex-col gap-1.5">
              {g.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-[17px] text-ink hover:text-accent">
                    {l.label} <span className="arrow">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  );
}

function IntegrationShot({ i }: { i: Integration }) {
  if ("terminal" in i.shot) return <Call />;
  const still = "slack" in i.shot ? { light: "/landing/screens/slack-light.webp", dark: "/landing/screens/slack-dark.webp", label: "A Warg approval request in Slack, approved in the thread." } : { light: `/landing/screens/${i.shot.still}-light.webp`, dark: `/landing/screens/${i.shot.still}-dark.webp`, label: i.shot.label };
  return (
    <Panel tone={i.tone} className="pp-still" >
      <div className="pp-still__frame" data-nosnippet>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={still.light} alt={still.label} loading="lazy" decoding="async" className="dark:hidden" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={still.dark} alt="" aria-hidden loading="lazy" decoding="async" className="hidden dark:block" />
      </div>
    </Panel>
  );
}

/** A product page's links to the integrations and templates that belong with it. */
export function ProductRelated({ slug }: { slug: string }) {
  return <Related integrationSlugs={integrations.filter((i) => i.products.includes(slug as never)).map((i) => i.slug)} templateSlugs={templates.filter((t) => t.products.includes(slug as never)).map((t) => t.slug)} />;
}

/** An integration's mark: its monochrome wordmark, its real app icon in grey, or its name. */
function Mark({ i, big }: { i: Integration; big?: boolean }) {
  if (i.mark) return <VendorMark id={i.mark} name={i.name} />;
  if (i.logo)
    return (
      <span className="int-logo">
        <BrandLogo name={i.logo} size={big ? 40 : 32} className="int-logo__icon" />
        <span className="int-logo__name">{i.name}</span>
      </span>
    );
  return <span className="int-logo__name">{i.name}</span>;
}

/** The integration as a flow: where actions come from, Warg in the middle, where they land. */
function Flow({ i }: { i: Integration }) {
  const node = (label: string, sub: string, mark?: React.ReactNode, on?: boolean) => (
    <div className="int-flow__node" data-on={on || undefined}>
      <span className="int-flow__mark">{mark ?? <span className="text-[15px] text-ink">{label}</span>}</span>
      <span className="int-flow__sub">{sub}</span>
    </div>
  );
  const self = <Mark i={i} />;
  const warg = (
    <span className="inline-flex items-center gap-2">
      <WargMark size={18} />
      <span className="font-wordmark text-[18px] font-semibold tracking-[-0.035em] text-ink">Warg</span>
    </span>
  );
  const [a, b, c] =
    i.kind === "agent"
      ? [node(i.name, `${i.name} agent proposes an action`, self), node("Warg", "Policy, limits, a person if needed", warg, true), node("Your systems", "Stripe, Shopify, NetSuite, your bank")]
      : i.kind === "system"
        ? [node("Your agents", "Approved by Warg"), node(i.name, "Money moves", self), node("Warg", "Matched against what was approved", warg, true)]
        : i.kind === "chat"
          ? [node("Your agents", "An action over its limit"), node("Warg", "Finds who may decide it", warg, true), node(i.name, "Decided where your team works", self)]
          : i.kind === "comms"
            ? [node("Your agents", "Write a campaign or message"), node("Warg", "Checked against your policies", warg, true), node(i.name, "Sends what was approved", self)]
            : i.kind === "it"
              ? [node("IT agent", "Proposes an access grant"), node("Warg", "Approved by someone who may", warg, true), node(i.name, "Access granted", self)]
              : i.kind === "data"
                ? [node("Your agents", "Act through Warg"), node("Warg", "Decides, checks, records", warg, true), node(i.name, "The record, as it happens", self)]
                : [node("Your agent", "Calls warg.check()"), node("Warg", "Policy, limits, a person if needed", warg, true), node("Your agent", "Acts on the answer")];
  return (
    <div className="int-flow" aria-hidden>
      {a}
      <span className="int-flow__arrow" />
      {b}
      <span className="int-flow__arrow" />
      {c}
    </div>
  );
}

export function IntegrationPageView({ i }: { i: Integration }) {
  const tpls = i.templates.map(templateBySlug).filter(Boolean) as Template[];
  const others = integrations.filter((x) => x.category === i.category && x.slug !== i.slug).slice(0, 6);
  return (
    <>
      <section className="landing-hero landing-container" aria-labelledby="page-title">
        <Link href="/integrations" className="journal-back">
          ← Integrations
        </Link>
        <div className="int-hero">
          <div>
            <p className="product-eyebrow mt-6">{kindLabel[i.kind]}</p>
            <h1 id="page-title" className="tpl-title">
              Warg for {i.name}
            </h1>
            <p className="tpl-lead">{i.sub}</p>
            <div className="landing-hero__ctas">
              <Link href={`/sign-up?source=integration-${i.slug}`} className="pill pill--filled pill--lg">
                Connect {i.kind === "sdk" ? "your agent" : i.name}
              </Link>
              <Link href={`/docs/integrations/${i.slug}`} className="pill pill--soft pill--lg">
                Read the docs →
              </Link>
            </div>
          </div>
          <div className="int-hero__logo">
            <Mark i={i} big />
          </div>
        </div>
        <Flow i={i} />
        <div className="mt-12">
          <IntegrationShot i={i} />
        </div>
      </section>

      <Section id="reads" title={i.kind === "sdk" ? "What your agent sends." : `What Warg reads from ${i.name}.`}>
        <ul className="int-table">
          {i.reads.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </Section>

      <Section id="acts" title={`${i.acts.heading}.`}>
        <ul className="pp-list">
          {i.acts.items.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </Section>

      <Section id="setup" title="Set it up." sub="In Warg, in a few minutes. Nothing changes until you turn it on.">
        <div className="int-setup">
          <ol className="pp-setup">
            {i.setup.map((st, n) => (
              <li key={st}>
                <span className="pp-story__n tabular">{n + 1}</span>
                <span className="text-[17px] leading-7 text-ink">{st}</span>
              </li>
            ))}
          </ol>
          {i.kind === "agent" && (
            <Panel tone="stone" className="int-setup__shot">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/landing/screens/w-connect-light.webp" alt="Warg's Connect agent dialog: choose source, authorize, choose actions, set limits, review." loading="lazy" decoding="async" />
            </Panel>
          )}
        </div>
      </Section>

      <Section id="access" title="What Warg can access." sub="The least it needs to do the job, and nothing more.">
        <ul className="int-table">
          {accessFor[i.kind].map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </Section>

      {tpls.length > 0 && (
        <Section id="templates" title="Start from a template." sub={`Policies that fit ${i.name}, ready to change.`}>
          <ul className="tpl-grid">
            {tpls.map((t) => (
              <TemplateCard key={t.slug} t={t} />
            ))}
          </ul>
        </Section>
      )}

      <section className="landing-section landing-container faq" aria-labelledby="faq-title">
        <h2 id="faq-title" className="type-feature text-ink">
          Questions and answers
        </h2>
        <div>
          {faqFor[i.kind].map((f) => (
            <details key={f.q} className="faq__item">
              <summary className="faq__q">
                {f.q}
                <svg aria-hidden viewBox="0 0 16 16" width="16" height="16" className="faq__chevron">
                  <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </summary>
              <p className="faq__a">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {others.length > 0 && (
        <Section id="others" title={`More in ${i.category.toLowerCase()}.`}>
          <IntegrationTiles list={others} />
        </Section>
      )}

      <Related products={i.products} />
      <Close title={i.kind === "system" ? "Match every payment to its approval." : "Bring your agents under one set of rules."} href={`/sign-up?source=integration-${i.slug}`} label="Start in shadow" />
    </>
  );
}

function IntegrationTiles({ list }: { list: Integration[] }) {
  return (
    <ul className="int-tiles">
      {list.map((i) => (
        <li key={i.slug}>
          <Link href={`/integrations/${i.slug}`} className="int-tile">
            <span className="int-tile__mark">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {i.mark ? <VendorMark id={i.mark} name={i.name} /> : i.logo && brandFor(i.logo)?.wordmark ? <img src={brandFor(i.logo)!.wordmark} alt={i.name} className="int-wordmark" /> : i.logo ? <BrandLogo name={i.logo} size={32} className="int-logo__icon" /> : <span className="int-tile__blank" aria-hidden />}
            </span>
            <span className="int-tile__name">{i.name}</span>
            <span className="int-tile__body">{i.description}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

const CATEGORY_SUB: Record<IntegrationCategory, string> = {
  "Agent platforms": "Warg answers before the agent acts.",
  Payments: "Every payment matched to the approval behind it.",
  "Commerce and finance": "Orders, purchase orders and the ledger.",
  Notifications: "Decide where your team already works.",
  "CRM and messaging": "Campaigns and messages checked before they send.",
  "People and IT": "Access grants approved by someone who may.",
  Data: "The record, wherever you keep yours.",
  "Agents you build": "One call before the action.",
};

export function IntegrationsIndexView() {
  return (
    <>
      <section className="landing-hero landing-container" aria-labelledby="page-title">
        <h1 id="page-title" className="journal-title">
          Integrations
        </h1>
        <p className="journal-sub">
          {integrations.length} integrations across the agents you run, the systems money moves through, and the places your team decides. Warg sits between them, with one set of rules and one record.
        </p>
        <div className="landing-hero__ctas mt-8">
          <Link href="/sign-up?source=integrations" className="pill pill--filled pill--lg">
            Start in shadow
          </Link>
          <Link href="/contact?source=integration-request" className="pill pill--soft pill--lg">
            Request an integration →
          </Link>
        </div>
        <nav className="int-cats" aria-label="Categories">
          {categories.map((c) => (
            <a key={c} href={`#cat-${c.toLowerCase().replace(/[^a-z]+/g, "-")}`} className="journal-filter">
              {c}
            </a>
          ))}
        </nav>
      </section>
      {categories.map((c) => (
        <Section key={c} id={`cat-${c.toLowerCase().replace(/[^a-z]+/g, "-")}`} title={`${c}.`} sub={CATEGORY_SUB[c]}>
          <IntegrationTiles list={integrations.filter((i) => i.category === c)} />
        </Section>
      ))}
      <Close title="Run Warg in shadow." href="/sign-up?source=integrations" label="Start in shadow" />
    </>
  );
}

const TONE: Record<string, string> = { route: "waiting", flag: "waiting", block: "rejected", block_message: "rejected", safer: "accent", approve: "approved" };

function Steps({ nodes }: { nodes: PolicyNode[] }) {
  const rules = rulesOf(nodes);
  return (
    <ol className="pp-template-steps">
      {rules.map((r) => (
        <li key={r.step} className="pp-outcome">
          <span className="block text-[15px] text-ink-secondary">Step {r.step}</span>
          <span className="pp-rule" aria-label={`If ${r.conditions.map(conditionText).join(" and ")}, then ${outcomeText(r.outcome)}`}>
            {r.conditions.map((c) => (
              <span key={c.id} className="pp-rule__row">
                <span className="pp-rule__label">If</span>
                {conditionText(c)}
              </span>
            ))}
            <span className="pp-rule__row" data-tone={TONE[r.outcome.outcome] ?? "approved"}>
              <span className="pp-rule__label">Then</span>
              {outcomeText(r.outcome)}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}

const VERDICT_TONE: Record<string, string> = { approve: "approved", route: "waiting", flag: "waiting", safer: "accent", block: "rejected", block_message: "rejected" };

/** Every rule of a policy, as one card per step, in the order Warg checks them. */
function RulePreview({ nodes, max }: { nodes: PolicyNode[]; max?: number }) {
  const rules = rulesOf(nodes).slice(0, max);
  return (
    <span className="tpl-preview">
      {rules.map((r) => (
        <span key={r.step} className="pp-rule">
          {r.conditions.map((c) => (
            <span key={c.id} className="pp-rule__row">
              <span className="pp-rule__label">If</span>
              {conditionText(c)}
            </span>
          ))}
          <span className="pp-rule__row" data-tone={TONE[r.outcome.outcome] ?? "approved"}>
            <span className="pp-rule__label">Then</span>
            {outcomeText(r.outcome)}
          </span>
        </span>
      ))}
    </span>
  );
}

export function TemplatePageView({ t }: { t: Template }) {
  const policy = getPolicy(t.policyId)!;
  const latest = [...policy.versions].sort((a, b) => b.version - a.version)[0];
  const kind = policy.type === "customer_check" ? "Customer check" : "Action policy";
  const actions = policy.actionTypeIds.map((id) => getActionType(id)?.label).filter(Boolean);
  const fields = [...new Set(policy.nodes.flatMap((n) => (n.kind === "condition" ? [conditionFields[n.field]?.label ?? n.field] : [])))];
  const more = templates.filter((x) => x.slug !== t.slug).slice(0, 3);
  return (
    <>
      <section className="landing-hero landing-container tpl-hero" aria-labelledby="page-title">
        <Link href="/templates" className="journal-back">
          ← Templates
        </Link>
        <div className="tpl-hero__grid">
          <div>
            <p className="product-eyebrow mt-6">
              {kind}, {t.category}
            </p>
            <h1 id="page-title" className="tpl-title">
              {policy.name}
            </h1>
            <p className="tpl-lead">{t.description}</p>
            <div className="landing-hero__ctas">
              <Link href={`/sign-up?template=${t.slug}`} className="pill pill--filled pill--lg">
                Use this template
              </Link>
              <Link href="/docs/policies" className="pill pill--soft pill--lg">
                How policies work →
              </Link>
            </div>
          </div>
          <dl className="tpl-facts">
            <div>
              <dt>Applies to</dt>
              <dd>{actions.join(", ")}</dd>
            </div>
            <div>
              <dt>Checks</dt>
              <dd>{fields.join(", ")}</dd>
            </div>
            <div>
              <dt>Steps</dt>
              <dd>{rulesOf(policy.nodes).length}</dd>
            </div>
            <div>
              <dt>Covers</dt>
              <dd>{t.covers}</dd>
            </div>
          </dl>
        </div>
        <Panel tone={t.tone} className="pp-still mt-12">
          <div className="pp-still__frame" data-nosnippet>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/landing/screens/tpl-${t.slug}-light.webp`} alt={`${policy.name} in Warg's policy editor.`} fetchPriority="high" className="dark:hidden" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/landing/screens/tpl-${t.slug}-dark.webp`} alt="" aria-hidden loading="lazy" decoding="async" className="hidden dark:block" />
          </div>
        </Panel>
      </section>

      <Section id="sentence" title="The policy, in one sentence." sub="This is what you write in Warg. The steps below are what Warg reads from it.">
        <p className="tpl-sentence">{latest?.sentence}</p>
      </Section>

      <Section id="steps" title="Its steps." sub="Checked from top to bottom. The first step that matches decides; anything no step catches is approved within the agent's limits.">
        <Steps nodes={policy.nodes} />
      </Section>

      <Section id="examples" title="How it decides." sub="Example actions, run through this template by the same logic Warg runs in production.">
        <ul className="tpl-examples">
          {t.examples.map((ex) => {
            const v = evaluate(policy.nodes, ex.facts);
            return (
              <li key={ex.action} className="tpl-example">
                <span className="tpl-example__action">{ex.action}</span>
                <span className="tpl-example__verdict" data-tone={VERDICT_TONE[v.outcome] ?? "approved"}>
                  {v.text}
                </span>
                <span className="tpl-example__why">{v.rule ? `Step ${v.rule.step}: ${v.why.join(" and ")}.` : v.why.join(" ")}</span>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section id="tune" title="Make it yours." sub="Every step can change. Warg shows what the new version would have done over the last 30 days before you publish.">
        <ul className="pp-list">
          {t.tune.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </Section>

      <Section id="more" title="More templates.">
        <ul className="tpl-grid">
          {more.map((x) => (
            <TemplateCard key={x.slug} t={x} />
          ))}
        </ul>
      </Section>

      <Related products={t.products} integrationSlugs={t.integrations} />
      <Close title="Start from this template." href={`/sign-up?template=${t.slug}`} label="Use this template" />
    </>
  );
}

function TemplateCard({ t }: { t: Template }) {
  const p = getPolicy(t.policyId)!;
  return (
    <li>
      <Link href={`/templates/${t.slug}`} className="tpl-card">
        <span className="tpl-card__meta">
          {p.type === "customer_check" ? "Customer check" : "Action policy"}, {t.category}
        </span>
        <span className="tpl-card__title">{p.name}</span>
        <span className="tpl-card__body">{t.covers}</span>
        <RulePreview nodes={p.nodes} max={2} />
      </Link>
    </li>
  );
}

export function TemplatesIndexView() {
  const cats = ["Money", "Access", "Customers"] as const;
  return (
    <>
      <section className="landing-hero landing-container" aria-labelledby="page-title">
        <h1 id="page-title" className="journal-title">
          Templates
        </h1>
        <p className="journal-sub">Policies Warg already runs, ready to start from. Each is a sentence, checked step by step, and yours to change.</p>
        <div className="landing-hero__ctas mt-8">
          <Link href="/sign-up?source=templates" className="pill pill--filled pill--lg">
            Start in shadow
          </Link>
          <Link href="/docs/policies" className="pill pill--soft pill--lg">
            How policies work →
          </Link>
        </div>
      </section>
      {cats.map((c) => (
        <Section key={c} id={`cat-${c.toLowerCase()}`} title={`${c}.`} sub={{ Money: "Refunds, credits, discounts and purchase orders.", Access: "What agents may grant inside your company.", Customers: "What agents promise and say to customers." }[c]}>
          <ul className="tpl-grid">
            {templates
              .filter((t) => t.category === c)
              .map((t) => (
                <TemplateCard key={t.slug} t={t} />
              ))}
          </ul>
        </Section>
      ))}
      <Close title="Write your first rule in a sentence." href="/sign-up?source=templates" label="Start in shadow" />
    </>
  );
}
