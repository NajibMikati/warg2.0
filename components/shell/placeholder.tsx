import { Hammer } from "lucide-react";
import { InlineState } from "@/components/ui";
import { PageHeader } from "./page-header";

/** Temporary page body for routes built in later steps, so every link in the shell resolves. */
export function Placeholder({ title, count, step }: { title: string; count?: string; step: number }) {
  return (
    <>
      <PageHeader title={title} count={count} />
      <div className="flex flex-1 items-center justify-center bg-section">
        <InlineState icon={<Hammer />} title={`${title} is built in step ${step}.`} description="The shell, navigation, and search already work here." />
      </div>
    </>
  );
}
