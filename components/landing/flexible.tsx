import Link from "next/link";
import { features, featuresShown, flexible } from "@/content/landing";
import { ReadOnlyVisual } from "./mockups/buy-visuals";
import { ActivityVisual, AgentsVisual, AuthorityVisual, NotifyVisual, ReportVisual } from "./mockups/setup-visuals";

const VISUALS: Record<string, () => React.ReactNode> = { agents: AgentsVisual, shadow: ReadOnlyVisual, authority: AuthorityVisual, report: ReportVisual, activity: ActivityVisual, notify: NotifyVisual };

/** Pages the full feature windows already link to. A card does not link there again. */
const linked = new Set(features.filter((f) => featuresShown.includes(f.id)).map((f) => f.href));

/** Set it up once: six smaller cards, each a piece of the product that plays when it comes into view. */
export function Flexible() {
  return (
    <section className="landing-section landing-container" aria-labelledby="flexible-title">
      <h2 id="flexible-title" className="type-feature text-ink">
        {flexible.title}
      </h2>
      <p className="type-feature text-ink-secondary">{flexible.line}</p>
      <div className="buy__grid mt-7">
        {flexible.cards.map((c) => {
          const V = VISUALS[c.id]!;
          return (
            <article key={c.id} className="buy-card">
              <div className="buy-card__text">
                <h3 className="text-[17px] text-ink">{c.title}</h3>
                <p className="mt-1 text-[16px] leading-6 text-ink-secondary">{c.line}</p>
                {!linked.has(c.href) && (
                  <Link href={c.href} className="learn-link feature-text__link mt-3">
                    {c.link} <span className="arrow">→</span>
                  </Link>
                )}
              </div>
              <div className="buy-card__visual">
                <V />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
