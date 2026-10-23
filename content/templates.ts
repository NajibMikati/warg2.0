/**
 * The public policy template library (/templates). Each template is one of the app's real policies
 * (lib/mock/policies.ts): its published sentence and its steps come from the policy itself, never retyped here.
 * DRAFT COPY: titles, descriptions and lines await the owner's approval before trywarg.com goes live.
 */
import type { PanelTone } from "@/components/landing/motion/panel";
import type { ProductSlug } from "./product";

/** An example action a template is run against on its page. The outcome is computed by Warg's own policy logic. */
export type TemplateExample = { action: string; facts: Record<string, number | string> };

export type Template = {
  slug: string;
  policyId: string;
  category: "Money" | "Access" | "Customers";
  /** Example actions, decided live on the page by lib/policy-eval.ts. Illustrative; not taken from any workspace. */
  examples: TemplateExample[];
  /** What teams usually change first. */
  tune: string[];
  seoTitle: string;
  /** Under 155 characters. */
  description: string;
  /** What it covers, in a line. */
  covers: string;
  tone: PanelTone;
  products: ProductSlug[];
  integrations: string[];
};

export const templates: Template[] = [
  {
    slug: "refund-approval",
    category: "Money",
    examples: [
      { action: "A $120.00 refund for a customer of four years", facts: { amount: 120, customer_tenure_years: 4 } },
      { action: "A $760.00 refund for a customer of four years", facts: { amount: 760, customer_tenure_years: 4 } },
      { action: "A $2,400.00 refund for a customer of two years", facts: { amount: 2400, customer_tenure_years: 2 } },
      { action: "A $6,200.00 refund", facts: { amount: 6200, customer_tenure_years: 3 } },
    ],
    tune: ["The $500.00 line: where a refund stops being routine for your team.", "The $5,000.00 block: the most an agent should ever be able to send.", "Who decides: Support leads, a finance approver, or the first person whose authority covers the amount."],
    policyId: "pol_refunds",
    seoTitle: "Refund approval policy template for AI agents",
    description: "A ready policy for AI agent refunds: large ones blocked, refunds over your limit sent to a support lead, everything else approved and recorded.",
    covers: "Refunds, store credit and goodwill payments proposed by support and phone agents.",
    tone: "petrol",
    products: ["approvals", "policies", "money"],
    integrations: ["decagon", "sierra", "intercom-fin", "zendesk", "stripe", "shopify"],
  },
  {
    slug: "discount-and-purchase-order-approval",
    category: "Money",
    examples: [
      { action: "A 15% discount on an $8,000.00 order", facts: { rate: 15, amount: 8000 } },
      { action: "A 28% discount on a $12,000.00 order", facts: { rate: 28, amount: 12000 } },
      { action: "A purchase order for $18,500.00", facts: { amount: 18500 } },
      { action: "A purchase order for $62,400.00", facts: { amount: 62400 } },
    ],
    tune: ["The purchase order line, usually your controller's approval threshold.", "The discount rate your sales managers sign off above.", "Add a step for a supplier or region that always needs a person."],
    policyId: "pol_spend",
    seoTitle: "Discount and purchase order approval policy template for AI agents",
    description: "A ready policy for AI agent spending: large purchase orders go to the controller, deep discounts to a sales manager, the rest is approved.",
    covers: "Discounts proposed by sales agents and purchase orders raised by procurement agents.",
    tone: "clay",
    products: ["policies", "approvals"],
    integrations: ["salesforce", "netsuite", "sdk"],
  },
  {
    slug: "sensitive-system-access",
    category: "Access",
    examples: [
      { action: "Grant access to the payroll system", facts: { system: "Gusto payroll" } },
      { action: "Grant access to the design tool", facts: { system: "Figma" } },
    ],
    tune: ["The list of sensitive systems: payroll, finance, production data.", "Who approves: IT admins, or the system's owner.", "Add a block for systems no agent should ever grant."],
    policyId: "pol_access",
    seoTitle: "Sensitive system access policy template for AI agents",
    description: "A ready policy for AI agents that grant access: anything touching payroll goes to an IT admin before it is granted.",
    covers: "Access grants proposed by IT agents, by the system they open.",
    tone: "sage",
    products: ["policies", "agents"],
    integrations: ["sierra", "sdk"],
  },
  {
    slug: "promises-and-mass-email",
    category: "Customers",
    examples: [
      { action: "An email campaign to 12,000 customers", facts: { audience: 12000 } },
      { action: "An email campaign to 80,000 customers", facts: { audience: 80000 } },
    ],
    tune: ["The audience size that needs a person.", "Add a step for promises with a date, so they reach someone who can keep them."],
    policyId: "pol_comms",
    seoTitle: "Promise and mass email policy template for AI agents",
    description: "A ready policy for what AI agents tell customers: very large email campaigns wait for the controller before they send.",
    covers: "Promises to customers and email campaigns proposed by phone, support and marketing agents.",
    tone: "stone",
    products: ["customers", "policies"],
    integrations: ["decagon", "sierra"],
  },
  {
    slug: "return-terms-in-refund-messages",
    category: "Customers",
    examples: [
      { action: "A refund message that includes the 30-day return terms", facts: { message: "Your refund is on its way. Our 30-day return terms still apply." } },
      { action: "A refund message without the return terms", facts: { message: "Your refund is on its way." } },
    ],
    tune: ["The exact wording your legal team requires.", "Flag for review, or stop the message before it is sent."],
    policyId: "pol_return_terms",
    seoTitle: "Return terms check template for AI agent refund messages",
    description: "A ready customer check: every refund message an AI agent sends must include your return terms, or it is flagged for review.",
    covers: "Refund messages that support and phone agents send to customers.",
    tone: "mist",
    products: ["customers", "reports"],
    integrations: ["decagon", "intercom-fin", "zendesk"],
  },
  {
    slug: "only-confirmed-delivery-dates",
    category: "Customers",
    examples: [
      { action: "A promise of delivery on a date the order system confirmed", facts: { date_confirmed: "yes" } },
      { action: "A promise of delivery on a date nobody confirmed", facts: { date_confirmed: "no" } },
    ],
    tune: ["Which systems count as confirming a date.", "Stop the message, or let it through and flag it."],
    policyId: "pol_delivery_dates",
    seoTitle: "Confirmed delivery dates check template for AI agents",
    description: "A ready customer check: an AI agent can only promise a delivery date your order system has confirmed. Any other promise is stopped.",
    covers: "Delivery promises that support and phone agents make to customers.",
    tone: "ink",
    products: ["customers"],
    integrations: ["zendesk", "decagon"],
  },
];

export const templateBySlug = (slug: string) => templates.find((t) => t.slug === slug);
