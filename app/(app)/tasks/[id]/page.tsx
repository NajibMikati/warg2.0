import { Suspense } from "react";
import { PageLoading } from "@/components/shell/page-header";
import { TaskDetail } from "@/components/tasks/task-detail";
import { getDemoTask, listDemoTasks } from "@/lib/tasks";

export function generateStaticParams() {
  return listDemoTasks().map((t) => ({ id: t.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: getDemoTask(id)?.name ?? "Task" };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // The page reads its view from the address, so it renders on the client inside a boundary.
  return (
    <Suspense fallback={<PageLoading title="Workflow" />}>
      <TaskDetail id={id} />
    </Suspense>
  );
}
