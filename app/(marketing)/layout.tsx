import type { Metadata } from "next";
import { meta } from "@/content/landing";
import "./landing.css";

export const metadata: Metadata = {
  title: { absolute: meta.title },
  description: meta.description,
  openGraph: { title: meta.title, description: meta.description },
};

/** The marketing site. Its own calm page color, header and footer; the app keeps its shell under its own routes. */
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return <div className="landing">{children}</div>;
}
