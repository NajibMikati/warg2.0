"use client";

import { useEffect, useRef } from "react";
import { WargLogo } from "@/components/brand/warg-mark";
import { InlineState, Toaster } from "@/components/ui";
import { NOW, TODAY } from "@/lib/clock";
import { AppStateProvider, useAppState } from "@/lib/store";
import { ReportPage } from "./report-page";

/** What an external auditor sees: one period's report, read-only, while the link is valid. Each visit is logged (ADDENDUM-02 B4.29). */
function Shared({ token }: { token: string }) {
  const { auditorLinks, logAuditorView } = useAppState();
  const link = auditorLinks.find((l) => l.token === token);
  const valid = !!link && !link.revoked && link.expiresOn >= TODAY;
  const logged = useRef(false);
  useEffect(() => {
    if (valid && !logged.current) {
      logged.current = true;
      logAuditorView(token, `/share/audit/${token}`, NOW.toISOString());
    }
  }, [valid, token, logAuditorView]);
  if (!valid)
    return (
      <InlineState
        title={link?.revoked ? "This link was turned off." : link ? "This link has expired." : "This link does not work."}
        description="Ask the person who shared it for a new one."
        className="h-full"
      />
    );
  return <ReportPage period={link!.period} readOnly share={link} />;
}

export function SharedReport({ token }: { token: string }) {
  return (
    <AppStateProvider>
      <div className="flex h-dvh flex-col bg-panel text-ink">
        <header className="flex h-14 shrink-0 items-center border-b border-border px-6">
          <WargLogo size="sm" />
        </header>
        <div className="flex min-h-0 flex-1 flex-col">
          <Shared token={token} />
        </div>
        <Toaster />
      </div>
    </AppStateProvider>
  );
}
