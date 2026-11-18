"use client";

import { useLive } from "@/components/live/live-provider";
import { DropdownMenu as M } from "radix-ui";
import { Keyboard, LogOut, RotateCcw, Monitor, Moon, Settings, Sun, SunMoon, User, UserRoundCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Select, usePortalContainer } from "@/components/ui";
import { floatingSurface, menuItem, menuSeparator } from "@/components/ui/menu-styles";
import { getWorkspace, listUsers } from "@/lib/workspace";
import { applyTheme, readThemeChoice, type ThemeChoice } from "@/lib/theme";
import { useMounted } from "@/lib/use-mounted";
import { resetDemo, useAppState, useIdentity } from "@/lib/store";
import { toast } from "@/components/ui";

/** Unify 236: workspace block, email, an inline theme select, links, sign out. Opens upward from the profile row. */
export function AvatarMenu({ children }: { children: React.ReactNode }) {
  const container = usePortalContainer();
  const router = useRouter();
  const live = useLive();
  const ident = useIdentity();
  const ws = { ...getWorkspace(), name: ident.company };
  const me = { email: ident.email };
  const members = listUsers().length;
  const mounted = useMounted();
  const [choice, setChoice] = useState<ThemeChoice>(() => (typeof window === "undefined" ? "system" : readThemeChoice()));
  const { setShortcutsOpen } = useAppState();

  return (
    <M.Root>
      <M.Trigger asChild>{children}</M.Trigger>
      <M.Portal container={container}>
        <M.Content side="top" align="start" sideOffset={6} collisionPadding={8} className={floatingSurface} style={{ width: 280 }}>
          <div className="px-2 pb-2 pt-1.5">
            <p className="truncate text-body font-medium text-ink">{ws.name}</p>
            <p className="text-small text-ink-secondary">
              {ws.plan}, {members} members
            </p>
            <p className="mt-2 truncate text-small text-ink-secondary">{me.email}</p>
          </div>
          <div className="flex h-10 items-center gap-2 rounded-control px-2 text-body text-ink">
            <SunMoon className="size-4 text-ink-secondary" aria-hidden />
            <span className="flex-1" id="theme-label">
              Theme
            </span>
            <Select
              aria-label="Theme"
              size="sm"
              className="w-32"
              value={mounted ? choice : "system"}
              onValueChange={(v) => {
                const c = v as ThemeChoice;
                setChoice(c);
                applyTheme(c);
              }}
              options={[
                { value: "light", label: "Light", icon: <Sun className="size-4 text-ink-secondary" /> },
                { value: "dark", label: "Dark", icon: <Moon className="size-4 text-ink-secondary" /> },
                { value: "system", label: "System", icon: <Monitor className="size-4 text-ink-secondary" /> },
              ]}
            />
          </div>
          <M.Separator className={menuSeparator} />
          <M.Item asChild className={menuItem}>
            <Link href="/settings/profile">
              <User aria-hidden />
              Profile
            </Link>
          </M.Item>
          <M.Item asChild className={menuItem}>
            <Link href="/settings/delegation">
              <UserRoundCheck aria-hidden />
              Delegate approvals
            </Link>
          </M.Item>
          <M.Item className={menuItem} onSelect={() => setShortcutsOpen(true)}>
            <Keyboard aria-hidden />
            Keyboard shortcuts
          </M.Item>
          <M.Item asChild className={menuItem}>
            <Link href="/settings/profile">
              <Settings aria-hidden />
              Settings
            </Link>
          </M.Item>
          {!live && (
          <M.Item
            className={menuItem}
            onSelect={() => {
              resetDemo();
              toast("Demo reset.", { tone: "neutral", body: "Every change is cleared, in every open tab." });
            }}
          >
            <RotateCcw aria-hidden />
            Reset demo
          </M.Item>
          )}
          <M.Separator className={menuSeparator} />
          <M.Item className={menuItem} onSelect={() => (live ? live.signOut() : router.push("/sign-in"))}>
            <LogOut aria-hidden />
            Sign out
          </M.Item>
        </M.Content>
      </M.Portal>
    </M.Root>
  );
}
