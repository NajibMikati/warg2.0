import { RunPage } from "@/components/tasks/runs";

export const metadata = { title: "Shadow run" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RunPage id={id} />;
}
