import { describe, expect, it } from "vitest";
import { llmsIndex, pageMarkdown } from "@/content/docs-markdown";
import { allDocs } from "@/content/docs-nav";

describe("docs as Markdown", () => {
  it("gives every page its title and no broken values", () => {
    for (const page of allDocs) {
      const md = pageMarkdown(page);
      expect(md.startsWith("# "), page.slug).toBe(true);
      expect(md.replace(/```[\s\S]*?```/g, "").replace(/`[^`]*`/g, ""), page.slug).not.toMatch(/\[object |undefined/);
      expect(md, page.slug).not.toContain("](/docs");
    }
  });
  it("keeps the engineering in it", () => {
    const page = allDocs.find((d) => d.slug === "architecture/decision-engine") ?? allDocs.find((d) => d.blocks.some((b) => "decisionTable" in b))!;
    expect(pageMarkdown(page)).toContain("One cent over");
  });
  it("lists written pages only, each at its Markdown address", () => {
    const index = llmsIndex();
    for (const page of allDocs) {
      if (page.slug && page.draft) expect(index).not.toContain(`/${page.slug}.md)`);
      if (page.slug && !page.draft) expect(index, page.slug).toContain(`/${page.slug}.md)`);
    }
  });
});
