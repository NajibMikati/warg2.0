"use client";

import { Check, Copy } from "lucide-react";
import { useRef, useState, useSyncExternalStore } from "react";
import { SegmentedControl } from "@/components/ui/tabs";
import { installLine } from "@/content/landing";
import { applyTheme, readThemeChoice, type ThemeChoice } from "@/lib/theme";

/** The copyable install line under "In Slack and in your code". Copying swaps the icon to a check for 1.2s. */
export function InstallLine() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  return (
    <div className="install-line">
      <code>{installLine}</code>
      <button
        type="button"
        aria-label={copied ? "Copied" : "Copy the install command"}
        onClick={() => {
          void navigator.clipboard?.writeText(installLine);
          setCopied(true);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => setCopied(false), 1200);
        }}
      >
        {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      </button>
    </div>
  );
}

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
};

/** Light, Dark, System, shared with the app's own theme setting. */
export function ThemeSwitcher() {
  const choice = useSyncExternalStore(subscribe, readThemeChoice, () => "system" as ThemeChoice);
  return (
    <SegmentedControl
      label="Theme"
      value={choice}
      onValueChange={(v) => {
        applyTheme(v);
        listeners.forEach((fn) => fn());
      }}
      options={[
        { value: "light", label: "Light" },
        { value: "dark", label: "Dark" },
        { value: "system", label: "System" },
      ]}
    />
  );
}
