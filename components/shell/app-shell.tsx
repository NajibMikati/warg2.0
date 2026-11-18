"use client";

import { Menu as MenuIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { IconButton, PortalContainerProvider, Sheet, SheetContent, Toaster } from "@/components/ui";
import { Dialog as D } from "radix-ui";
import { AppStateProvider, useAppState } from "@/lib/store";
import { IncidentBanner } from "./incident";
import { DemoMode } from "./demo-mode";
import { cn } from "@/lib/cn";
import { isTyping, overlayOpen } from "@/lib/keyboard";
import { CommandDialog } from "./command-dialog";
import { ShortcutsDialog } from "./shortcuts-dialog";
import { Sidebar } from "./sidebar";
import { Tour } from "./tour";
import { LiveProvider, NotConnected, TestDataBanner, useLive, wiredToLive } from "@/components/live/live-provider";

const COLLAPSE_KEY = "warg-sidebar-collapsed";

/** Close any open menu, select, or popover so the command dialog always gets focus. */
function closeOpenLayers() {
  let closed = false;
  for (let i = 0; i < 3; i++) {
    if (!document.querySelector('[role="menu"], [role="listbox"], [data-radix-popper-content-wrapper]')) break;
    (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    closed = true;
  }
  return closed;
}

function Shell({ children }: { children: React.ReactNode }) {
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandInstant, setCommandInstant] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { shortcutsOpen, setShortcutsOpen } = useAppState();
  const live = !!useLive();
  const router = useRouter();
  const pathname = usePathname();
  const gPressed = useRef(0);

  // Per-viewer convenience, read after mount so the server render always matches.
  // A window on the marketing site is not the viewer's app: the landing hero always shows the whole sidebar, and a
  // product page's hero always keeps it minimized. The window stays hidden until this has run.
  useEffect(() => {
    if (window.self !== window.top) {
      // A window on the landing page names its frame; reading the name is only possible after mount.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (window.name === "warg-rail") setCollapsed(true);
      return;
    }
    try {
      if (localStorage.getItem(COLLAPSE_KEY) === "1") setCollapsed(true);
    } catch {
      // Storage can be blocked. The sidebar stays expanded.
    }
  }, []);

  const toggleCollapsed = useCallback(() => {
    if (window.self !== window.top) return;
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      } catch {}
      return !c;
    });
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandInstant(true);
        // A closing menu returns focus to its trigger, so open the dialog after that settles.
        if (closeOpenLayers()) window.setTimeout(() => setCommandOpen(true), 30);
        else setCommandOpen((o) => !o);
        return;
      }
      if (isTyping(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (overlayOpen()) return;
      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen(true);
        return;
      }
      const now = Date.now();
      const key = e.key.toLowerCase();
      // Check the chord first, so G then G reaches Agents instead of restarting the chord.
      if (now - gPressed.current < 800) {
        const map: Record<string, string> = { t: "/tasks", c: "/cases", p: "/past-cases", r: "/reports", g: "/agents", s: "/settings/profile" };
        const href = map[key];
        gPressed.current = 0;
        if (href) {
          e.preventDefault();
          // G then A must not also start an approval on the Approvals page.
          e.stopImmediatePropagation();
          router.push(href);
          return;
        }
      }
      if (key === "g") {
        gPressed.current = now;
        e.stopImmediatePropagation();
      }
    }
    // Capture phase: the shell sees keys before any page, so its chords win.
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [router, setShortcutsOpen]);

  // Close the mobile drawer on navigation.
  useEffect(() => setMobileOpen(false), [pathname]); // eslint-disable-line react-hooks/set-state-in-effect

  const openCommandByClick = () => {
    setCommandInstant(false);
    setCommandOpen(true);
  };

  return (
    <div className="warg-app flex h-dvh overflow-hidden bg-app text-ink">
      <a href="#main" className="focus-ring sr-only z-50 rounded-control bg-panel px-3 py-2 focus:not-sr-only focus:absolute focus:left-2 focus:top-2">
        Skip to content
      </a>
      <div className="shell-sidebar hidden md:flex">
        <Sidebar collapsed={collapsed} onToggleCollapsed={toggleCollapsed} onOpenCommand={openCommandByClick} />
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" width={280} className="md:hidden">
          <D.Title className="sr-only">Navigation</D.Title>
          <D.Description className="sr-only">Main navigation</D.Description>
          <Sidebar mobile collapsed={false} onToggleCollapsed={() => {}} onOpenCommand={openCommandByClick} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div
        ref={setPanel}
        id="main"
        className={cn(
          // Clip, not hidden: a hidden overflow can still be scrolled by script (scrollIntoView), which slid the whole page sideways.
          "relative isolate my-1.5 mr-1.5 flex min-w-0 flex-1 flex-col overflow-clip rounded-panel border border-border bg-panel",
          "max-md:m-0 max-md:rounded-none max-md:border-0",
        )}
      >
        <div className="flex h-12 shrink-0 items-center border-b border-border px-3 md:hidden">
          <IconButton label="Open navigation" onClick={() => setMobileOpen(true)}>
            <MenuIcon />
          </IconButton>
        </div>
        <PortalContainerProvider value={panel}>
          {live ? <TestDataBanner /> : <IncidentBanner />}
          {live && !wiredToLive(pathname) ? <NotConnected /> : children}
          {!live && <CommandDialog open={commandOpen} onOpenChange={setCommandOpen} instant={commandInstant} />}
          <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
          <Toaster inPanel />
          {!live && <Tour />}
          {!live && <DemoMode />}
        </PortalContainerProvider>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <LiveProvider>
      <AppStateProvider>
        <Shell>{children}</Shell>
      </AppStateProvider>
    </LiveProvider>
  );
}
