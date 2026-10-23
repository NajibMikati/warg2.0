import Link from "next/link";
import { cta } from "@/content/landing";
import { integrationBySlug, integrations, type Integration } from "@/content/integrations";
import { productPages } from "@/content/product";
import { templateBySlug, templates, type Template } from "@/content/templates";
import { getPolicy } from "@/lib/data";
import { conditionText, outcomeText } from "@/lib/policy-language";
import { rulesOf } from "@/lib/policy-eval";
import type { PolicyNode } from "@/lib/types";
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

function Opening({ eyebrow, title, sub, children }: { eyebrow: string; title: string; sub: string; children?: React.ReactNode }) {
  return (
    <section className="landing-hero landing-container" aria-labelledby="page-title">
      <p className="product-eyebrow">{eyebrow}</p>
      <h1 id="page-title" className="product-title">
        <span className="text-ink">{title}</span> <span className="text-ink-secondary">{sub}</span>
      </h1>
      {children}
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

export function IntegrationPageView({ i }: { i: Integration }) {
  return (
    <>
      <Opening eyebrow="Integrations" title={`Warg for ${i.name}.`} sub={i.sub}>
        <div className="landing-hero__ctas">
          <Link href={`/sign-up?source=integration-${i.slug}`} className="pill pill--filled pill--lg">
            Run Warg in shadow
          </Link>
          <Link href={cta.demo.href} className="pill pill--soft pill--lg">
            Book a demo →
          </Link>
        </div>
        <div className="mt-12">
          <IntegrationShot i={i} />
        </div>
      </Opening>
      <Section id="reads" title={i.kind === "sdk" ? "What your agent sends." : `What Warg reads from ${i.name}.`}>
        <div className="pp-steps">
          {i.reads.map((r) => (
            <p key={r} className="pp-step">
              {r}
            </p>
          ))}
        </div>
      </Section>
      <Section id="acts" title={`${i.acts.heading}.`}>
        <ul className="pp-list">
          {i.acts.items.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </Section>
      <Section id="setup" title="Set it up." sub="In Warg, in a few minutes.">
        <ol className="pp-setup">
          {i.setup.map((s, n) => (
            <li key={s}>
              <span className="pp-story__n tabular">{n + 1}</span>
              <span className="text-[17px] leading-7 text-ink">{s}</span>
            </li>
          ))}
        </ol>
      </Section>
      <Related products={i.products} templateSlugs={i.templates} />
      <Close title={`Bring your ${i.kind === "system" ? "payments" : "agents"} under one set of rules.`} href={`/sign-up?source=integration-${i.slug}`} label="Start in shadow" />
    </>
  );
}

export function IntegrationsIndexView() {
  return (
    <>
      <Opening eyebrow="Integrations" title="Every agent and every system, one record." sub="The agents you run, the systems money moves through, and the place your team decides." />
      {(["agent", "system", "chat", "sdk"] as const).map((kind) => {
        const list = integrations.filter((i) => i.kind === kind);
        const title = { agent: "Agent platforms.", system: "Where money moves.", chat: "Where your team decides.", sdk: "Agents you build." }[kind];
        return (
          <Section key={kind} id={`kind-${kind}`} title={title}>
            <ul className="pp-vendors">
              {list.map((i) => (
                <li key={i.slug}>
                  <Link href={`/integrations/${i.slug}`} className="pp-vendors__tile pp-vendors__tile--link">
                    {i.mark ? <VendorMark id={i.mark} name={i.name} /> : <span className="text-[17px] text-ink">{i.name}</span>}
                    <span className="pp-vendors__state">{i.seoTitle}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        );
      })}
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

export function TemplatePageView({ t }: { t: Template }) {
  const policy = getPolicy(t.policyId)!;
  const latest = [...policy.versions].sort((a, b) => b.version - a.version)[0];
  return (
    <>
      <Opening eyebrow="Templates" title={`${policy.name}.`} sub={t.description}>
        <div className="landing-hero__ctas">
          <Link href={`/sign-up?template=${t.slug}`} className="pill pill--filled pill--lg">
            Use this template
          </Link>
          <Link href="/templates" className="pill pill--soft pill--lg">
            All templates →
          </Link>
        </div>
      </Opening>
      <Section id="sentence" title="The policy, in one sentence." sub="This is what you write in Warg. The steps below are what Warg reads from it.">
        <p className="pp-sentence__text text-ink">{latest?.sentence}</p>
      </Section>
      <Section id="steps" title="Its steps." sub="Checked from top to bottom. The first step that matches decides.">
        <Steps nodes={policy.nodes} />
      </Section>
      <Section id="covers" title="What it covers." sub={t.covers}>
        <p className="text-[17px] leading-7 text-ink-secondary">Anything a step does not catch is approved within the agent&apos;s limits and recorded. Change any step, and Warg shows what the new version would have done before you publish it.</p>
      </Section>
      <Related products={t.products} integrationSlugs={t.integrations} />
      <Close title="Start from this template." href={`/sign-up?template=${t.slug}`} label="Use this template" />
    </>
  );
}

export function TemplatesIndexView() {
  return (
    <>
      <Opening eyebrow="Templates" title="Policy templates for AI agents." sub="Start from a policy Warg already runs, then change any step. Each one is written as a sentence and checked step by step." />
      <Section id="all" title="Every template.">
        <ul className="pp-template-list">
          {templates.map((t) => {
            const p = getPolicy(t.policyId);
            return (
              <li key={t.slug}>
                <Link href={`/templates/${t.slug}`} className="pp-template-list__item">
                  <span className="block text-[17px] text-ink">{p?.name}</span>
                  <span className="mt-1 block text-[15px] leading-6 text-ink-secondary">{t.covers}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Section>
      <Close title="Write your first rule in a sentence." href="/sign-up?source=templates" label="Start in shadow" />
    </>
  );
}
