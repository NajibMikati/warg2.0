"use client";

import { useLive } from "@/components/live/live-provider";
import { useAppState } from "@/lib/store";

/** Changing an agent: on the server for a signed-in person, in the browser for the public demo. */
export function useAgentControls() {
  const live = useLive();
  const { setAgentStatus, setAgentLimit } = useAppState();
  if (!live) return { setStatus: setAgentStatus, setLimit: setAgentLimit };
  return {
    setStatus: (id: string, status: "active" | "paused") => live.updateAgent(id, { status }),
    // The screen works in dollars, the server in cents.
    setLimit: (id: string, type: string, dollars: number) => live.updateAgent(id, { limits: { [type]: Math.round(dollars * 100) } }),
  };
}
