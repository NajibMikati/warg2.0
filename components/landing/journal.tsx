"use client";

import Link from "next/link";
import { useState } from "react";
import type { BlogPost } from "@/content/blog";
import { cn } from "@/lib/cn";
import { longDate } from "@/lib/dates";


/** The blog's grid of covers, filtered by category, as on stitch.co/press. */
export function BlogGrid({ posts }: { posts: BlogPost[] }) {
  const categories = ["All", ...new Set(posts.map((p) => p.category))];
  const [on, setOn] = useState("All");
  const shown = posts.filter((p) => on === "All" || p.category === on);
  return (
    <>
      <div className="journal-filters" role="tablist" aria-label="Category">
        {categories.map((c) => (
          <button key={c} type="button" role="tab" aria-selected={on === c} className={cn("journal-filter", on === c && "journal-filter--on")} onClick={() => setOn(c)}>
            {c}
          </button>
        ))}
      </div>
      <ul className="journal-grid">
        {shown.map((p) => (
          <li key={p.slug}>
            <Link href={`/blog/${p.slug}`} className="journal-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/og/blog/${p.slug}`} alt="" width={1200} height={630} loading="lazy" decoding="async" className="journal-card__cover" />
              <span className="journal-card__meta">
                {longDate(p.date)}, {p.category}
              </span>
              <span className="journal-card__title">{p.title}</span>
              <span className="journal-card__by">By {p.author}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
