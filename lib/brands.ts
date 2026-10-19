import { siGmail, siGoogle, siGoogledrive, siGusto, siIntercom, siJira, siOkta, siShopify, siStripe, siZendesk } from "simple-icons";

/**
 * Third-party brand marks for integrations and vendors. Data, not styling: these keep each brand's own color.
 * Marks come from simple-icons. Brands it does not carry get a neutral monogram in the brand color,
 * never a redrawn copy of their logo.
 */
export type Brand = { name: string; color: string; path?: string };

const icon = (name: string, i: { hex: string; path: string }): Brand => ({ name, color: `#${i.hex}`, path: i.path });

export const brands: Record<string, Brand> = {
  stripe: icon("Stripe", siStripe),
  shopify: icon("Shopify", siShopify),
  zendesk: icon("Zendesk", siZendesk),
  intercom: icon("Intercom", siIntercom),
  google: icon("Google", siGoogle),
  gmail: icon("Gmail", siGmail),
  drive: icon("Google Drive", siGoogledrive),
  okta: icon("Okta", siOkta),
  jira: icon("Jira", siJira),
  gusto: icon("Gusto", siGusto),
  slack: { name: "Slack", color: "#4A154B" },
  salesforce: { name: "Salesforce", color: "#00A1E0" },
  netsuite: { name: "NetSuite", color: "#C74634" },
  decagon: { name: "Decagon", color: "#1C1B19" },
  sierra: { name: "Sierra", color: "#2F5D50" },
  ada: { name: "Ada", color: "#6F3CE8" },
  klaviyo: { name: "Klaviyo", color: "#1C1B19" },
  rippling: { name: "Rippling", color: "#502D3C" },
  bank: { name: "Bank", color: "#4E4B46" },
  in_house: { name: "In-house", color: "#4E4B46" },
  custom: { name: "Custom API", color: "#4E4B46" },
};

/** Resolve a brand from a display name, such as an evidence system or an integration. */
export function brandFor(name: string): Brand | undefined {
  const k = name.toLowerCase().replace(/[^a-z]/g, "");
  const alias: Record<string, string> = { googledrive: "drive", customapi: "custom", inhouse: "in_house" };
  return brands[alias[k] ?? k];
}
