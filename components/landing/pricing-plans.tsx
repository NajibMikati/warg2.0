"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { pricing } from "@/content/landing";
import { cn } from "@/lib/cn";

/** Plans in Cursor's layout: one card each, the price under the name, inclusions with checks, the action at the foot. */
export function PricingPlans() {
  const [period, setPeriod] = useState<"monthly" | "yearly">("monthly");
  // The toggle only shows once some plan has a different yearly price.
  const hasYearly = pricing.plans.some((p) => p.price.monthly !== p.price.yearly);
  return (
    <>
      <div className={cn("mt-6 flex justify-center", !hasYearly && "hidden")}>
        <div role="radiogroup" aria-label="Billing period" className="pricing-toggle">
          {(["monthly", "yearly"] as const).map((p) => (
            <button key={p} type="button" role="radio" aria-checked={period === p} onClick={() => setPeriod(p)} className={cn("pricing-toggle__item", period === p && "pricing-toggle__item--on")}>
              {p === "monthly" ? pricing.monthly : pricing.yearly}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-16 text-[16px] text-ink">{pricing.plansTitle}</p>
      <div className="pricing-grid">
        {pricing.plans.map((plan) => (
          <article key={plan.id} className={cn("pricing-card", plan.primary && "pricing-card--primary")}>
            <h2 className="text-[26px] leading-8 text-ink">
              {plan.name}
              {plan.badge && <span className="ml-2 align-middle text-[16px] text-accent">{plan.badge}</span>}
            </h2>
            <p className="text-[26px] leading-8 text-ink-secondary">
              {plan.price[period]}
              {plan.unit && <span className="text-[15px]">{plan.unit}</span>}
            </p>
            <p className="mt-7 text-[16px] text-ink-secondary">{plan.intro}</p>
            <ul className="mt-4 flex flex-col gap-2.5">
              {plan.items.map((it) => (
                <li key={it} className="flex gap-2.5 text-[16px] leading-6 text-ink">
                  <Check className="mt-1 size-4 shrink-0" aria-hidden />
                  {it}
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-10">
              <Link href={plan.cta.href} className={cn("pill pill--lg", plan.primary ? "pill--filled" : "pill--soft")}>
                {plan.cta.label}
              </Link>
            </div>
          </article>
        ))}
      </div>
      <p className="mt-6 text-[15px] text-ink-secondary">{pricing.note}</p>
    </>
  );
}
