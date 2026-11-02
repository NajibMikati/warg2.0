import { AppShell } from "@/components/shell/app-shell";
import { EmbedGuard } from "@/components/shell/embed-guard";
import { LIVE_HINT_SCRIPT } from "@/lib/live";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Runs before the shell's markup, so a signed-in person never sees the demo's records, even for a moment. */}
      <script dangerouslySetInnerHTML={{ __html: LIVE_HINT_SCRIPT }} />
      <EmbedGuard />
      <AppShell>{children}</AppShell>
    </>
  );
}
