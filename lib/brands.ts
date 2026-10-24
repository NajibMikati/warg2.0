import {
  siAdyen,
  siAfterpay,
  siAircall,
  siBrex,
  siGmail,
  siGusto,
  siHelpscout,
  siHubspot,
  siKlarna,
  siMailchimp,
  siPagerduty,
  siQuickbooks,
  siStripe,
  siWhatsapp,
  siXero,
  siZapier,
} from "simple-icons";

/**
 * Third-party brands and their real marks. Data, not styling.
 * - `src`: an official mark saved in public/logos (from gilbarbara/logos, CC0, or the brand's own site icon).
 * - `path`: a single-color mark from simple-icons, drawn in the brand's color.
 * - `fill`: the mark is a full app icon with its own background, so it fills the tile.
 * - `wordmark`: the brand is known by its name, not a symbol; the site shows this file instead of a squeezed tile.
 * There is no monogram fallback: every brand Warg shows has a real mark.
 */
export type Brand = { name: string; src?: string; path?: string; color?: string; fill?: boolean; wordmark?: string };

const si = (name: string, i: { hex: string; path: string }): Brand => ({ name, path: i.path, color: `#${i.hex}` });
const file = (name: string, f: string, fill = false): Brand => ({ name, src: `/logos/${f}`, fill });

export const brands: Record<string, Brand> = {
  // Agent vendors
  decagon: file("Decagon", "decagon.png", true),
  sierra: file("Sierra", "sierra.svg"),
  intercom: file("Intercom", "intercom.svg"),
  ada: file("Ada", "ada.png", true),
  kustomer: file("Kustomer", "kustomer.png", true),
  gorgias: file("Gorgias", "gorgias.png", true),
  zendesk: file("Zendesk", "zendesk.svg"),
  salesforce: file("Salesforce", "salesforce.svg"),
  freshdesk: file("Freshdesk", "freshdesk.png", true),
  helpscout: si("Help Scout", siHelpscout),
  // Chat and alerts
  slack: file("Slack", "slack.svg"),
  microsoftteams: file("Microsoft Teams", "microsoft-teams.svg"),
  gmail: si("Gmail", siGmail),
  pagerduty: si("PagerDuty", siPagerduty),
  whatsapp: si("WhatsApp", siWhatsapp),
  aircall: si("Aircall", siAircall),
  twilio: file("Twilio", "twilio.svg"),
  // Payments and money
  stripe: si("Stripe", siStripe),
  adyen: { ...si("Adyen", siAdyen), wordmark: "/logos/adyen.svg" },
  paypal: file("PayPal", "paypal.svg"),
  square: file("Square", "square.svg"),
  klarna: si("Klarna", siKlarna),
  afterpay: si("Afterpay", siAfterpay),
  brex: si("Brex", siBrex),
  ramp: file("Ramp", "ramp.png", true),
  plaid: file("Plaid", "plaid.png", true),
  bank: file("Bank, through Plaid", "plaid.png", true),
  // Commerce, finance, and ERP
  shopify: file("Shopify", "shopify.svg"),
  netsuite: file("NetSuite", "netsuite.png", true),
  quickbooks: si("QuickBooks", siQuickbooks),
  xero: si("Xero", siXero),
  // CRM and marketing
  hubspot: si("HubSpot", siHubspot),
  klaviyo: file("Klaviyo", "klaviyo.png", true),
  braze: { ...file("Braze", "braze.svg"), wordmark: "/logos/braze.svg" },
  mailchimp: si("Mailchimp", siMailchimp),
  // People, IT, and work
  okta: file("Okta", "okta.svg"),
  jira: file("Jira", "jira.svg"),
  gusto: { ...si("Gusto", siGusto), wordmark: "/logos/gusto.svg" },
  rippling: file("Rippling", "rippling.png", true),
  notion: file("Notion", "notion.svg"),
  asana: file("Asana", "asana.svg"),
  zapier: si("Zapier", siZapier),
  google: file("Google", "google.svg"),
  drive: file("Google Drive", "google-drive.svg"),
  // Data
  snowflake: file("Snowflake", "snowflake.svg"),
  segment: file("Segment", "segment.svg"),
  datadog: file("Datadog", "datadog.svg"),
};

const alias: Record<string, string> = {
  googledrive: "drive",
  drive: "drive",
  bank: "bank",
  microsoftteams: "microsoftteams",
  teams: "microsoftteams",
  helpscout: "helpscout",
  okta: "okta",
  klaviyo: "klaviyo",
};

/** Resolve a brand from a display name, such as an evidence system or an integration. Unknown names return nothing. */
export function brandFor(name: string): Brand | undefined {
  const k = name.toLowerCase().replace(/[^a-z]/g, "");
  return brands[alias[k] ?? k];
}
