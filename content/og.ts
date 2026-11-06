import type { OgCard } from "@/lib/og";
import { blogBySlug } from "./blog";
import { changelogBySlug } from "./changelog";
import { integrationBySlug } from "./integrations";
import { productPages, type ProductPage } from "./product";
import { templateBySlug } from "./templates";
import { getPolicy } from "@/lib/data";
import { longDate } from "@/lib/dates";

/** The share card for each marketing page. Titles stay within two lines at 60px in a 560px column. */
export const cards = {
  home: {
    title: "Financial control for AI agents",
    line: "Approvals, checks and audit, for finance, across every vendor",
    tone: "petrol",
    crop: "home",
    alt: "Warg share card: Financial control for AI agents, beside the Warg app showing a refund approved by Priya Raman.",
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
  docs: {
    title: "Warg documentation",
    line: "Connect agents, write policies, read the record",
    tone: "stone",
    crop: "policies",
    alt: "Warg share card: Warg documentation, beside Warg's policy editor.",
  },
  changelog: {
    title: "Changelog",
    line: "What shipped in Warg, and when",
    tone: "ink",
    crop: "approvals",
    alt: "Warg share card: Changelog, beside the Warg approvals queue.",
  },
  blog: {
    title: "Blog",
    line: "On running AI agents with control",
    tone: "sage",
    crop: "home",
    alt: "Warg share card: Blog, beside a decision approved in Warg.",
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
const INTEGRATION_CROP = { agent: "agents", system: "money", chat: "approvals", sdk: "agents", comms: "policies", it: "agents", data: "reports" } as const;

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

export const blogCardFor = (slug: string): OgCard => {
  const b = blogBySlug(slug);
  return b ? { title: b.title, line: b.category === "Company" ? "From the Warg team" : `Warg ${b.category.toLowerCase()}`, tone: b.tone, crop: b.crop, alt: `Warg blog: ${b.title}.` } : cards.blog;
};

export const changelogCardFor = (slug: string): OgCard => {
  const c = changelogBySlug(slug);
  return c ? { title: c.title, line: `Changelog, ${longDate(c.date)}`, tone: c.tone, crop: c.crop, alt: `Warg changelog: ${c.title}.` } : cards.changelog;
};
