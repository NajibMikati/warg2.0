import { blog } from "@/content/blog";
import { changelog } from "@/content/changelog";
import { blogCardFor, changelogCardFor } from "@/content/og";
import { ogImage } from "@/lib/og";

/** Covers for blog posts and changelog entries, the same card each page shares. */
export function generateStaticParams() {
  return [...blog.map((b) => ({ kind: "blog", slug: b.slug })), ...changelog.map((c) => ({ kind: "changelog", slug: c.slug }))];
}

export async function GET(_: Request, { params }: { params: Promise<{ kind: string; slug: string }> }) {
  const { kind, slug } = await params;
  return ogImage(kind === "blog" ? blogCardFor(slug) : changelogCardFor(slug));
}
