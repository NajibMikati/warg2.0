import type { OgCard } from "@/lib/og";
import { integrationBySlug } from "./integrations";
import { productPages, type ProductPage } from "./product";
import { templateBySlug } from "./templates";
import { getPolicy } from "@/lib/data";

/** The share card for each marketing page. Titles stay within two lines at 60px in a 560px column. */
export const cards = {
  home: {
    title: "Control for every AI agent",
    line: "Approvals, checks and audit across every vendor",
    tone: "petrol",
    crop: "home",
    alt: "Warg share card: Control for every AI agent, beside the Warg app showing a refund approved by Priya Raman.",
  },
  pricing: {
    title: "Pricing",
    line: "Run Warg in shadow on your own data, free",
    tone: "stone",
    crop: "approvals",
    alt: "Warg share card: Pricing, beside the Warg approvals queue.",
  },
  contact: {
    title: "Talk to us",
    line: "About the agents you run and what they may do",
    tone: "ink",
    crop: "agents",
    alt: "Warg share card: Talk to us, beside Warg's list of connected agents.",
  },
  download: {
    title: "Warg for Mac",
    line: "Approvals, the record and your agents",
    tone: "mist",
    crop: "approvals",
    alt: "Warg share card: Warg for Mac, beside the Warg approvals queue.",
  },
  integrations: {
    title: "Every agent, one record",
    line: "Decagon, Sierra, Intercom Fin, Stripe, Slack and more",
    tone: "stone",
    crop: "agents",
    alt: "Warg share card: Every agent, one record, beside Warg's list of connected agents.",
  },
  templates: {
    title: "Policy templates",
    line: "Ready policies for AI agents, step by step",
    tone: "clay",
    crop: "policies",
    alt: "Warg share card: Policy templates, beside Warg's policy editor.",
  },
} satisfies Record<string, OgCard>;

/** The crop each product page's card shows: its own screen in the app. */
const PRODUCT_CROP: Record<ProductPage["slug"], string> = { approvals: "approvals", agents: "agents", policies: "policies", customers: "customers", money: "money", reports: "reports" };

export function productCard(page: ProductPage): OgCard {
  return {
    title: page.title.replace(/\.$/, ""),
    line: page.seoTitle,
    tone: page.window.tone,
    crop: PRODUCT_CROP[page.slug],
    alt: `Warg share card: ${page.title.replace(/\.$/, "")}, beside the Warg ${page.name.toLowerCase()} screen.`,
  };
}

export const productCardFor = (slug: string) => {
  const page = productPages.find((p) => p.slug === slug);
  return page ? productCard(page) : cards.home;
};

/** The crop an integration's card shows: the screen that kind of integration lives on. */
const INTEGRATION_CROP = { agent: "agents", system: "money", chat: "approvals", sdk: "agents" } as const;

export const integrationCardFor = (slug: string): OgCard => {
  const i = integrationBySlug(slug);
  if (!i) return cards.integrations;
  return { title: `Warg for ${i.name}`, line: i.seoTitle, tone: i.tone, crop: INTEGRATION_CROP[i.kind], alt: `Warg share card: Warg for ${i.name}, beside the Warg app.` };
};

export const templateCardFor = (slug: string): OgCard => {
  const t = templateBySlug(slug);
  if (!t) return cards.templates;
  const name = getPolicy(t.policyId)?.name ?? "Policy template";
  return { title: name, line: "A policy template for AI agents", tone: t.tone, crop: "policies", alt: `Warg share card: the ${name} policy template, beside Warg's policy editor.` };
};
