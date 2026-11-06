import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter/opsz.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import { GeistSans } from "geist/font/sans";
import "./globals.css";
import { HOME_DESCRIPTION, HOME_TITLE, SITE_NAME, SITE_URL } from "@/lib/seo";
import { themeScript } from "@/lib/theme";
import { TooltipProvider } from "@/components/ui/tooltip";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: HOME_TITLE, template: "%s | Warg" },
  description: HOME_DESCRIPTION,
  applicationName: SITE_NAME,
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "technology",
  formatDetection: { telephone: false, email: false, address: false },
  // Rich previews in search: the large share image and full snippets. Private routes say noindex themselves.
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f1ee" },
    { media: "(prefers-color-scheme: dark)", color: "#121110" },
  ],
};

/**
 * Links to the docs open in a new tab from anywhere outside the docs, wherever the link was drawn. Setting the target
 * during the click's capture is also what tells Next's <Link> to leave the navigation to the browser.
 */
const docsNewTabScript = `document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(!a||location.pathname==="/docs"||location.pathname.indexOf("/docs/")===0||location.hostname.indexOf("docs.")===0)return;var u=new URL(a.href,location.href);if(u.pathname==="/docs"||u.pathname.indexOf("/docs/")===0||u.hostname.indexOf("docs.")===0){a.target="_blank";a.rel="noopener"}},true);`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" className={GeistSans.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: docsNewTabScript }} />
      </head>
      <body>
        <TooltipProvider>{children}</TooltipProvider>
      </body>
    </html>
  );
}
