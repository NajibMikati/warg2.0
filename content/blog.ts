/**
 * The blog (/blog). Posts about Warg and the problem it solves: no invented customers, quotes or figures.
 * DRAFT COPY: awaiting the owner's approval before trywarg.com goes live.
 */
import type { Block } from "@/components/landing/prose";
import type { PanelTone } from "@/components/landing/motion/panel";

export type BlogPost = {
  slug: string;
  date: string;
  category: "Company" | "Product" | "Guides";
  title: string;
  summary: string;
  author: string;
  minutes: number;
  tone: PanelTone;
  crop: string;
  blocks: Block[];
};

export const blog: BlogPost[] = [
  {
    slug: "try-it-on-last-month-first",
    date: "2026-10-22",
    category: "Guides",
    title: "Try your policies on last month first",
    summary: "How shadow mode lets you judge Warg on your own agents' real actions before a single one waits.",
    author: "The Warg team",
    minutes: 4,
    tone: "petrol",
    crop: "agents",
    blocks: [
      { p: "Turning on controls for agents that already work is a hard sell inside any company. The support team worries about slower replies, finance worries about money slipping through, and nobody can say in advance which it will be. So most teams do nothing, or write rules they never test." },
      { p: "Shadow mode exists to end that argument with data. You connect your agents, and Warg runs every policy and limit over their real actions without holding any of them. Every action goes through as it does today. Warg writes down what it would have decided." },
      { h2: "What you read at the end of it" },
      { list: ["How many actions Warg would have decided on its own, sent to a person, or blocked.", "How much money would have waited for review, agent by agent.", "Which steps of which policies did the deciding."] },
      { p: "If too much would have gone to people, raise a limit or narrow a step and run the period again. If something would have slipped through that should not have, you found it without it costing anything." },
      { h2: "One agent at a time" },
      { p: "Watch only is a setting for the whole workspace or for one agent. Teams usually turn Warg on for the agent they trust least first, and leave the rest watching until the record looks right." },
      { p: "Read [Shadow mode](/docs/shadow-mode) in the docs, or [run Warg in shadow](/sign-up?source=blog) on your own data." },
    ],
  },
  {
    slug: "every-agent-needs-a-limit",
    date: "2026-10-21",
    category: "Product",
    title: "Every AI agent needs a limit",
    summary: "Why a per-action limit, and a person above it, is the simplest control that actually holds.",
    author: "The Warg team",
    minutes: 5,
    tone: "sage",
    crop: "approvals",
    blocks: [
      { p: "An AI agent that can refund a customer can refund the wrong customer, or the right one twice. Most of the time it does the right thing, which is exactly what makes the rare mistake expensive: nobody is looking." },
      { p: "The control people reach for first is review: a person reads what the agent did. It does not scale, and it happens after the money has moved. The control that holds is older and simpler. Give the agent a limit for each kind of action, and put a person above it." },
      { h2: "Limits per action, not per agent" },
      { p: "A support agent might be trusted with refunds up to $500.00 and store credit up to $750.00, but never with a goodwill payment over $100.00. Limits belong to the action, because the risk does." },
      { h2: "A person who may decide" },
      { p: "Above the limit, the action should reach someone allowed to approve that kind of action at that amount, with the case in front of them: why it needs them, what happens if they approve, and how similar cases were decided. That is approval authority, and it is how finance teams have always worked." },
      { h2: "Limits that move with the record" },
      { p: "Limits set once go stale. When people approve the same kind of action unchanged, again and again, the limit is too low. When a vendor changes the model behind an agent, everything it learned is in question. Warg suggests a higher limit only from the record, and tightens limits the minute a model changes." },
      { p: "Read [Agents and limits](/docs/agents-and-limits) and [Approval authority](/docs/approval-authority) in the docs." },
    ],
  },
  {
    slug: "introducing-warg",
    date: "2026-10-20",
    category: "Company",
    title: "Introducing Warg",
    summary: "The control layer for every AI agent your company runs: approvals, checks and one record, across every vendor.",
    author: "The Warg team",
    minutes: 3,
    tone: "petrol",
    crop: "home",
    blocks: [
      { p: "Companies now run AI agents from several vendors at once: a support agent on one platform, a voice agent on another, a sales agent built in-house. Each acts on money and on customers. None of them answers to the same rules, and none of them keeps a record finance or an auditor can use." },
      { p: "Warg is the layer between those agents and the systems they act on." },
      { list: ["**Approvals**: every risky action reaches someone who can decide it, with the whole case.", "**Policies**: rules written as sentences and checked step by step.", "**Money checks**: every refund and credit matched against what Stripe, Shopify, NetSuite or your bank really did.", "**Customers**: one history per customer, with every promise tracked.", "**Reports**: a month's record that writes itself and closes with two signatures."] },
      { h2: "Start in shadow" },
      { p: "You do not have to trust Warg to try it. Connect your agents and Warg records what it would have decided, while every action runs as it does today. When the record looks right, turn it on, one agent at a time." },
      { p: "[Run Warg in shadow](/sign-up?source=blog), or read the [docs](/docs)." },
    ],
  },
];

export const blogBySlug = (slug: string) => blog.find((b) => b.slug === slug);
