import { PolicyEditor } from "@/components/policies/policy-editor";
import { getPolicy, listPolicies } from "@/lib/data";

export function generateStaticParams() {
  return [...listPolicies().map((p) => ({ id: p.id })), { id: "pol_new_action" }, { id: "pol_new_check" }];
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: getPolicy(id)?.name ?? "New policy" };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PolicyEditor id={id} />;
}
