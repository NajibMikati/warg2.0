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
    title: "Prove your AI agents are ready for production",
    line: "Shadow mode, real outcomes, audit-ready reports",
    crop: "tasks",
    alt: "Warg share card: Prove your AI agents are ready for production, beside Warg's view of four workflows and their readiness.",
  },
  pricing: {
    title: "Pricing",
    line: "Priced per workflow, starting with a pilot",
    crop: "tasks",
    alt: "Warg share card: Pricing, beside Warg's view of four workflows and their readiness.",
  },
  contact: {
    title: "Talk to sales",
    line: "About the workflows you want to automate",
    crop: "tasks",
    alt: "Warg share card: Talk to sales, beside Warg's view of four workflows and their readiness.",
  },
  download: {
    title: "Warg for Mac",
    line: "Workflows, cases and reports",
    crop: "tasks",
    alt: "Warg share card: Warg for Mac, beside Warg's view of four workflows.",
  },
  integrations: {
    title: "Integrations",
    line: "Your agents, case sources and systems of record",
    crop: "tasks",
    alt: "Warg share card: Integrations, beside Warg's view of four workflows.",
  },
  docs: {
    title: "Warg documentation",
    line: "Shadow mode, scoring and the API",
    crop: "tasks",
    alt: "Warg share card: Warg documentation, beside Warg's view of four workflows.",
  },
  changelog: {
    title: "Changelog",
    line: "What shipped in Warg, and when",
    crop: "tasks",
    alt: "Warg share card: Changelog, beside Warg's view of four workflows.",
  },
  blog: {
    title: "Blog",
    line: "On putting AI agents into production",
    crop: "tasks",
    alt: "Warg share card: Blog, beside Warg's view of four workflows.",
  },
  templates: {
    title: "Templates",
    line: "Where to start testing AI on real work",
    crop: "tasks",
    alt: "Warg share card: Templates, beside Warg's workflows.",
  },
} satisfies Record<string, OgCard>;

/** The crop each product page's card shows: its own screen in the app. */
const PRODUCT_CROP: Record<ProductPage["slug"], string> = { shadow: "tasks", grading: "tasks", verdicts: "tasks", reports: "tasks" };

export function productCard(page: ProductPage): OgCard {
  return {
    title: page.title.replace(/\.$/, ""),
    line: page.seoTitle,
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
  return { title: `Warg for ${i.name}`, line: i.seoTitle, crop: INTEGRATION_CROP[i.kind], alt: `Warg share card: Warg for ${i.name}, beside the Warg app.` };
};

export const templateCardFor = (slug: string): OgCard => {
  const t = templateBySlug(slug);
  if (!t) return cards.templates;
  const name = getPolicy(t.policyId)?.name ?? "Policy template";
  return { title: name, line: "A policy template for AI agents", crop: "policies", alt: `Warg share card: the ${name} policy template, beside Warg's policy editor.` };
};

export const blogCardFor = (slug: string): OgCard => {
  const b = blogBySlug(slug);
  return b ? { title: b.title, line: b.category === "Company" ? "From the Warg team" : `Warg ${b.category.toLowerCase()}`, crop: b.crop, alt: `Warg blog: ${b.title}.` } : cards.blog;
};

export const changelogCardFor = (slug: string): OgCard => {
  const c = changelogBySlug(slug);
  return c ? { title: c.title, line: `Changelog, ${longDate(c.date)}`, crop: c.crop, alt: `Warg changelog: ${c.title}.` } : cards.changelog;
};
