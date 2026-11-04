import type { DecisionRow } from "./mock/decisions";
import type { Action, Agent, Policy, User } from "./types";

/**
 * A signed-in person's real records. The screens read everything through lib/data's getters, and those look here first,
 * so one screen serves both the public demo and real data. Nothing is set here in the demo, or inside a landing page's
 * window, so the demo is untouched.
 */
export type LiveData = {
  me: User;
  workspaceName: string;
  mode: "live" | "test";
  people: User[];
  agents: Agent[];
  policies: (Omit<Policy, "stats"> & { version: number })[];
  actions: Action[];
  track: Record<string, { proposed: number; unchanged: number; changed: number; rejected: number }>;
  next: Record<string, { id: string; name: string } | undefined>;
  answers: Record<string, string>;
  /** The record, loaded when a screen that shows it is open. */
  records: DecisionRow[];
  /** What the Settings screens read, loaded when they are open. In dollars, like every screen. */
  settings?: { timeoutMinutes: number; authority: Record<string, { max: number | null; types: string[] }>; activity: { id: string; at: string; by: string; kind: string; target: string; before?: string; after?: string; from: string }[] };
};

let current: LiveData | null = null;
export const liveData = () => current;
export const setLiveData = (d: LiveData | null) => {
  current = d;
};

export const LIVE_COOKIE = "warg_live";

/** Set by the server at sign-in, and only a hint: every request is still checked against the real, hidden session. */
export const LIVE_HINT_SCRIPT = `try{if(window.self===window.top&&/(^|; )${LIVE_COOKIE}=1/.test(document.cookie))document.documentElement.dataset.live="pending"}catch(e){}`;
