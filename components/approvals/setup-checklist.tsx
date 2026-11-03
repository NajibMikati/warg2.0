"use client";

import { PlayCircle, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, IconButton } from "@/components/ui";
import { useAppState, type SetupStep } from "@/lib/store";
import { ProgressRing, SetupHeading, SetupSteps, setupItems } from "./setup-steps";

export { ProgressRing, setupItems };

/** Unify 16, made into a real guide: each step finishes when you actually do it, in any tab. */
export function SetupChecklist({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { setupDone, setTourOpen } = useAppState();
  const next = setupItems.find((i) => !setupDone.includes(i.id));
  const [open, setOpen] = useState<SetupStep | null>(next?.id ?? null);

  return (
    <aside aria-label="Guided setup" className="flex w-80 shrink-0 flex-col overflow-y-auto border-l border-border bg-panel p-5 max-lg:hidden">
      <div className="flex justify-end">
        <IconButton label="Close guided setup" onClick={onClose}>
          <X />
        </IconButton>
      </div>
      <SetupHeading done={setupDone.length}>
        <Button variant="soft" size="sm" className="mt-4" icon={<PlayCircle />} onClick={() => setTourOpen(true)}>
          Take the tour
        </Button>
      </SetupHeading>
      <SetupSteps done={setupDone} open={open} onToggle={setOpen} onStart={(href) => router.push(href)} />
    </aside>
  );
}
