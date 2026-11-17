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
  return <TaskDetail id={id} />;
}
