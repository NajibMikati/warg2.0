import Link from "next/link";
import { WargLogo } from "@/components/brand/warg-mark";
import { Panel } from "@/components/landing/motion/panel";
import { hero } from "@/content/landing";

/**
 * The side panel: the landing hero's painted panel with the product's own Approvals screen at true scale, running
 * off the edge, and the one-line promise. Nothing moves; the page is for signing up.
 */
function ProductPanel() {
  return (
    <aside aria-label="About Warg" className="sticky top-0 h-dvh w-1/2 shrink-0 p-3 max-lg:hidden">
      <Panel tone="petrol" className="size-full rounded-dialog">
        <p className="max-w-120 px-12 pt-12 text-auth font-semibold max-xl:px-10 max-xl:text-greeting" style={{ color: "var(--on-solid)" }}>
          {hero.title}
        </p>
        <div className="screen absolute -bottom-12 left-12 w-[1200px] overflow-hidden max-xl:left-10" style={{ boxShadow: "var(--window-shadow-dark)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/landing/screens/hero-light.webp" alt="Warg's approvals queue" width={1200} height={620} className="block dark:hidden" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/landing/screens/hero-dark.webp" alt="" aria-hidden width={1200} height={620} className="hidden dark:block" />
        </div>
      </Panel>
    </aside>
  );
}

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-panel text-ink">
      <main className="flex w-1/2 flex-col max-lg:w-full">
        <header className="flex h-18 items-center gap-2 px-10 max-sm:px-5">
          <WargLogo />
        </header>
        <div className="flex flex-1 flex-col items-center justify-center px-5 pb-10">
          <div className="w-90 max-w-full">{children}</div>
        </div>
        <footer className="flex h-14 items-center gap-5 px-10 text-label text-ink-secondary max-sm:px-5">
          <span>Warg, Inc.</span>
          <Link href="#" className="focus-ring rounded-tiny hover:text-ink">
            Terms
          </Link>
          <Link href="#" className="focus-ring rounded-tiny hover:text-ink">
            Privacy
          </Link>
          <Link href="#" className="focus-ring rounded-tiny hover:text-ink">
            Security
          </Link>
        </footer>
      </main>
      <ProductPanel />
    </div>
  );
}
