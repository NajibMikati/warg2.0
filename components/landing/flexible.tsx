import Link from "next/link";
import { flexible } from "@/content/landing";
import { docsHref } from "@/lib/seo";
import { LiveWindow } from "./live-window";
import { Panel, type PanelTone } from "./motion/panel";
import type { TourName } from "./tours";
import type { PersonKey } from "@/lib/mock/landing";

/**
 * Each card's window: the real app at its true size, on a screen no other part of the landing page shows. A large card
 * holds the whole width of a screen. A small card frames the part of one that fits.
 */
const WINDOWS: Record<string, { src: string; tour: TourName; person: PersonKey; tone: PanelTone; viewport: number; cropLeft?: number; large?: boolean }> = {
  shadow: { src: "/shadow", tour: "shadow", person: "tom", tone: "stone", viewport: 900, large: true },
  authority: { src: "/settings/authority", tour: "authority", person: "jonah", tone: "petrol", viewport: 768, cropLeft: 200 },
  report: { src: "/audits/reports/2026-09", tour: "reportSigned", person: "leah", tone: "sage", viewport: 900 },
  model: { src: "/agents/agt_support", tour: "model", person: "maya", tone: "clay", viewport: 900, large: true },
};

/** Set it up once: large and small cards in turn, each the real app at its true size, each going somewhere of its own. */
export function Flexible() {
  return (
    <section className="landing-section landing-container" aria-labelledby="flexible-title">
      <h2 id="flexible-title" className="type-feature text-ink">
        {flexible.title}
      </h2>
      <p className="type-feature text-ink-secondary">{flexible.line}</p>
      <div className="setup-grid mt-7">
        {flexible.cards.map((c) => {
          const w = WINDOWS[c.id]!;
          return (
            <article key={c.id} className="setup-card" data-size={w.large ? "large" : "small"}>
              <div className="setup-card__text">
                <h3 className="text-[17px] text-ink">{c.title}</h3>
                <p className="mt-1 text-[16px] leading-6 text-ink-secondary">{c.line}</p>
                <Link href={c.doc ? `${docsHref}/${c.doc}` : c.href!} className="learn-link feature-text__link mt-3">
                  {c.link} <span className="arrow">→</span>
                </Link>
              </div>
              <Panel tone={w.tone} className="setup-card__stage">
                <LiveWindow src={w.src} tour={w.tour} poster={`pp/${w.tour}-true`} person={w.person} label={c.title} crop={1} cropLeft={w.cropLeft} viewport={w.viewport} place={{ left: 0, top: 0, width: w.viewport, height: 700 }} dark={w.tone !== "stone"} />
              </Panel>
            </article>
          );
        })}
      </div>
    </section>
  );
}
