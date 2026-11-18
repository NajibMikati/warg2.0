import type { Metadata } from "next";
import { TaskPacksView } from "@/components/landing/task-packs";
import { Footer } from "@/components/landing/sections";
import { SiteHeader } from "@/components/landing/site-header/site-header";
import { breadcrumbs, jsonLd, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Task packs: where to start testing AI on real work",
  description: "Refund requests, IT access, invoice matching and damage claims: what each is graded on, a bar to start with, and a starter file.",
  path: "/templates",
});

export default function TemplatesPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbs([{ name: "Task packs", path: "/templates" }])) }} />
      <SiteHeader />
      <main>
        <TaskPacksView />
      </main>
      <Footer />
    </>
  );
}
