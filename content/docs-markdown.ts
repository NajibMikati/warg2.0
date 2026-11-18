import { decisionCases } from "@/content/docs-engineering";
import { allDocs, docTabs, type DocEntry } from "@/content/docs-nav";
import type { Block } from "@/components/landing/prose";
import { docUrl } from "@/lib/seo";

/** Links between docs pages, absolute, so a page still works when it is pasted somewhere else. */
const links = (text: string) => text.replace(/\]\(\/docs\/?([^)]*)\)/g, (_, slug: string) => `](${docUrl(slug)})`);
const row = (cells: string[]) => `| ${cells.map((c) => c.replace(/\|/g, "\\|").replace(/\n/g, " ")).join(" | ")} |`;
const table = (head: string[], rows: string[][]) => [row(head), row(head.map(() => "---")), ...rows.map(row)].join("\n");
const fence = (code: string, lang = "") => `\`\`\`${lang}\n${code}\n\`\`\``;

function block(b: Block): string {
  if ("p" in b) return links(b.p);
  if ("h2" in b) return `## ${b.h2}`;
  if ("h3" in b) return `### ${b.h3}`;
  if ("list" in b) return b.list.map((i) => `- ${links(i)}`).join("\n");
  if ("steps" in b) return b.steps.map((s, i) => `${i + 1}. **${s.title}** ${links(s.body)}`).join("\n");
  if ("code" in b) return `${b.title ? `${b.title}\n\n` : ""}${fence(b.code)}`;
  if ("tabs" in b) return b.tabs.map((t) => `${t.label}\n\n${fence(t.code, t.lang)}`).join("\n\n");
  if ("api" in b) {
    const a = b.api;
    return [
      a.method && a.path ? `\`${a.method} ${a.path}\`` : "",
      a.desc ? links(a.desc) : "",
      a.fields?.length ? table(["Field", "Type", "Required", "Description"], a.fields.map((f) => [`\`${f.name}\``, f.type, f.required ? "Yes" : "No", links(f.desc)])) : "",
      ...(a.samples ?? []).map((s) => `${s.label}\n\n${fence(s.code, s.lang)}`),
      a.response ? `Response\n\n${fence(a.response, "json")}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  }
  if ("note" in b) return `> ${links(b.note)}`;
  if ("table" in b) return table(b.table.head, b.table.rows.map((r) => r.map(links)));
  if ("flow" in b) return [b.flow.caption, ...b.flow.rows.flat().map((n) => `- **${n.title}** ${n.body}`)].join("\n\n");
  if ("seq" in b) {
    const { actors, caption, steps } = b.seq;
    const lines = steps.map((s, i) => `${i + 1}. ${"self" in s ? `${actors[s.self]}: ${s.label}` : `${actors[s.from]} to ${actors[s.to]}: ${s.label}`}`);
    return [caption, lines.join("\n")].join("\n\n");
  }
  if ("decisionTable" in b) return table(["Case", "Answer", "Why"], decisionCases.map((c) => [c.name, `\`${c.outcome}\``, c.why]));
  if ("cards" in b) return b.cards.map((c) => `- [${c.title}](${c.href}): ${c.body}`.replace(/\]\(\/docs\/?([^)]*)\)/, (_, slug: string) => `](${docUrl(slug)})`)).join("\n");
  // Screens and recordings have no text form.
  return "";
}

/** A docs page as Markdown, for people pasting it into an AI assistant and for assistants reading it directly. */
export function pageMarkdown(page: DocEntry): string {
  const title = page.slug ? page.title : "Warg documentation";
  return [`# ${title}`, page.description, ...page.blocks.map(block)].filter(Boolean).join("\n\n") + "\n";
}

/** The index assistants read first (llmstxt.org): every written page, by section, as its Markdown address. */
export function llmsIndex(): string {
  const written = new Set(allDocs.filter((d) => !d.draft).map((d) => d.slug));
  const url = (slug: string) => `${docUrl(slug) .replace(/\/$/, "")}.md`;
  const sections = docTabs.flatMap((t) =>
    // Warg 2.0's pages are archived: they answer at their addresses, and the index leaves them out.
    t.groups.filter((g) => !g.hidden).map((g) => {
      const pages = g.pages.filter((p) => written.has(p.slug) && !p.hidden);
      return pages.length ? `## ${t.label}: ${g.title}\n\n${pages.map((p) => `- [${p.slug ? p.title : "Welcome"}](${url(p.slug)}): ${p.description}`).join("\n")}` : "";
    }),
  );
  return ["# Warg documentation", "> Warg shows which work AI can take over. It runs AI on a company's real cases beside the team, grades every answer against what really happened, and gives each recurring task a verdict: go, or not yet. The AI's actions are captured and never sent.", ...sections.filter(Boolean)].join("\n\n") + "\n";
}
