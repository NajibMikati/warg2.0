"use client";

import { Tooltip as T } from "radix-ui";
import { cn } from "@/lib/cn";
import { usePortalContainer } from "./portal";

/** 400ms before the first tooltip, then neighbors open instantly with no animation. */
export function TooltipProvider({ children }: { children: React.ReactNode }) {
  return (
    <T.Provider delayDuration={400} skipDelayDuration={300}>
      {children}
    </T.Provider>
  );
}

export function Tooltip({
  content,
  children,
  side = "top",
  shortcut,
}: {
  content: React.ReactNode;
  children: React.ReactElement;
  side?: "top" | "bottom" | "left" | "right";
  shortcut?: string;
}) {
  const container = usePortalContainer();
  return (
    <T.Root>
      <T.Trigger asChild>{children}</T.Trigger>
      <T.Portal container={container}>
        <T.Content
          side={side}
          sideOffset={6}
          collisionPadding={8}
          className={cn(
            "motion-tooltip z-60 flex items-center gap-2 rounded-control bg-ink px-2 py-1.5 text-label text-ink-inverse",
          )}
        >
          {content}
          {shortcut && <span className="text-ink-tertiary">{shortcut}</span>}
        </T.Content>
      </T.Portal>
    </T.Root>
  );
}
