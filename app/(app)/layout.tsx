import { AppShell } from "@/components/shell/app-shell";
import { EmbedGuard } from "@/components/shell/embed-guard";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <EmbedGuard />
      <AppShell>{children}</AppShell>
    </>
  );
}
