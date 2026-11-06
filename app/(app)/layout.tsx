import { AppShell } from "@/components/shell/app-shell";
import { DocumentPreview } from "@/components/shell/document-preview";
import { EmbedGuard } from "@/components/shell/embed-guard";
import { LIVE_HINT_SCRIPT } from "@/lib/live";

/** Before the first paint, so a window that shows a screen without the sidebar never shows it, not for a frame. */
const BARE_SCRIPT = `if(window.name==="warg-compact")document.documentElement.dataset.bare="true"`;

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Runs before the shell's markup, so a signed-in person never sees the demo's records, even for a moment. */}
      <script dangerouslySetInnerHTML={{ __html: LIVE_HINT_SCRIPT }} />
      <script dangerouslySetInnerHTML={{ __html: BARE_SCRIPT }} />
      <EmbedGuard />
      <AppShell>
        {children}
        <DocumentPreview />
      </AppShell>
    </>
  );
}
