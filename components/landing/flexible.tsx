import Link from "next/link";
import { flexible } from "@/content/landing";
import { docsHref } from "@/lib/seo";
import { LiveWindow } from "./live-window";
import { Panel, type PanelTone } from "./motion/panel";
import type { TourName } from "./tours";
import type { PersonKey } from "@/lib/mock/landing";

/** Each card's window: the real app, on a screen no other part of the landing page shows. */
const WINDOWS: Record<string, { src: string; tour: TourName; person: PersonKey; tone: PanelTone }> = {
  shadow: { src: "/shadow", tour: "shadow", person: "tom", tone: "stone" },
  authority: { src: "/settings/authority", tour: "authority", person: "jonah", tone: "petrol" },
  model: { src: "/agents/agt_support", tour: "model", person: "maya", tone: "clay" },
  versions: { src: "/policies/pol_refunds", tour: "versions", person: "priya", tone: "sage" },
  report: { src: "/audits/reports/2026-09", tour: "reportSigned", person: "leah", tone: "ink" },
  privacy: { src: "/customers/cus_7HX2Q", tour: "dataRequest", person: "leah", tone: "stone" },
};

/** Set it up once: six smaller cards, each a real screen playing when it comes into view, each going somewhere of its own. */
export function Flexible() {
  return (
    <section className="landing-section landing-container" aria-labelledby="flexible-title">
      <h2 id="flexible-title" className="type-feature text-ink">
        {flexible.title}
      </h2>
      <p className="type-feature text-ink-secondary">{flexible.line}</p>
      <div className="buy__grid mt-7">
        {flexible.cards.map((c) => {
          const w = WINDOWS[c.id]!;
          return (
            <article key={c.id} className="buy-card">
              <div className="buy-card__text">
                <h3 className="text-[17px] text-ink">{c.title}</h3>
                <p className="mt-1 text-[16px] leading-6 text-ink-secondary">{c.line}</p>
                <Link href={c.doc ? `${docsHref}/${c.doc}` : c.href!} className="learn-link feature-text__link mt-3">
                  {c.link} <span className="arrow">→</span>
                </Link>
              </div>
              <div className="buy-card__visual">
                <div className="absolute inset-0">
                  <Panel tone={w.tone} className="size-full">
                    <LiveWindow src={w.src} tour={w.tour} poster={`pp/${w.tour}-tile`} person={w.person} label={c.title} crop={0.55} viewport={900} place={{ left: 0, top: 0, width: 900, height: 713 }} dark={w.tone !== "stone"} />
                  </Panel>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
