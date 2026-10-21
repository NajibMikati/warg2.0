import Link from "next/link";
import { WargLogo } from "@/components/brand/warg-mark";
import { valueReport } from "@/lib/data";
import { RecordFeed } from "./record-feed";

/** The side panel: right half, inset, 16px radius. The record, live, with last month's real totals. */
function CarouselPanel() {
  const v = valueReport();
  const [y, m] = v.lastPeriod.split("-").map(Number);
  const month = new Date(Date.UTC(y!, m! - 1, 15)).toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <aside aria-label="About Warg" className="sticky top-0 h-dvh w-1/2 shrink-0 p-3 max-lg:hidden">
      <RecordFeed totals={{ actions: v.last.actions, automaticShare: v.last.automaticShare, exceptions: v.last.exceptionsCaught, hours: v.last.hoursSaved, month }} />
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
      <CarouselPanel />
    </div>
  );
}
