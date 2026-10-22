import type { Metadata } from "next";
import { meta } from "@/content/landing";
import { FIT_SCRIPT } from "@/components/landing/motion/fit-script";
import "./landing.css";

export const metadata: Metadata = {
  title: { absolute: meta.title },
  description: meta.description,
  openGraph: { title: meta.title, description: meta.description },
};

/** The marketing site. Its own calm page color, header and footer; the app keeps its shell under its own routes. */
/** If a marketing page ever opens inside one of the landing page's product windows, it sends itself to the app. */
const stayInApp = `if(window.self!==window.top){location.replace("/approvals")}`;

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="landing">
      <script dangerouslySetInnerHTML={{ __html: stayInApp + FIT_SCRIPT }} />
      {children}
    </div>
  );
}
