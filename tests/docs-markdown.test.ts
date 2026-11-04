import { describe, expect, it } from "vitest";
import { llmsIndex, pageMarkdown } from "@/content/docs-markdown";
import { allDocs } from "@/content/docs-nav";
import { outline } from "@/components/landing/prose";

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

describe("links between docs pages", () => {
  const anchors = (d: (typeof allDocs)[number]) => new Set(outline(d.blocks).map((h) => h.id));
  const links = allDocs.flatMap((d) => [...JSON.stringify(d.blocks).matchAll(/\]\((\/docs[^)\s]*)\)/g)].map((m) => ({ from: d.slug, to: m[1]! })));

  it("every link reaches a page that exists", () => {
    const slugs = new Set(allDocs.map((d) => d.slug));
    const broken = links.filter((l) => !slugs.has(l.to.split("#")[0]!.replace(/^\/docs\/?/, "")));
    expect(broken).toEqual([]);
  });
  it("every link to a section reaches a section that exists", () => {
    const broken = links.filter((l) => {
      const [path, hash] = l.to.split("#");
      if (!hash) return false;
      const page = allDocs.find((d) => d.slug === path!.replace(/^\/docs\/?/, ""));
      return !page || !anchors(page).has(hash);
    });
    expect(broken).toEqual([]);
  });
});
