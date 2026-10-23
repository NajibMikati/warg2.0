/**
 * The public policy template library (/templates). Each template is one of the app's real policies
 * (lib/mock/policies.ts): its published sentence and its steps come from the policy itself, never retyped here.
 * DRAFT COPY: titles, descriptions and lines await the owner's approval before trywarg.com goes live.
 */
import type { PanelTone } from "@/components/landing/motion/panel";
import type { ProductSlug } from "./product";

export type Template = {
  slug: string;
  policyId: string;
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
