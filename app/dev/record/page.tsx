import type { Metadata } from "next";
import "../../(marketing)/landing.css";
import { LiveWindow } from "@/components/landing/live-window";
import { Panel, type PanelTone } from "@/components/landing/motion/panel";
import type { TourName } from "@/components/landing/tours";
import type { PersonKey } from "@/lib/mock/landing";

export const metadata: Metadata = { title: "Record", robots: { index: false, follow: false } };

/**
 * One product window playing one story at 1300 by 720, on its painted panel: the stage the changelog videos are
 * recorded from (scripts record it with a headless browser). Not linked from anywhere.
 */
export default async function RecordPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const q = await searchParams;
  const tone = (q.tone ?? "petrol") as PanelTone;
  return (
    <div className="landing" style={{ width: 1300, height: 720, overflow: "hidden" }}>
      <Panel tone={tone} className="hero-panel !mt-0" style={{ height: 720, borderRadius: 0 }}>
        <LiveWindow
          src={q.src ?? "/approvals"}
          tour={(q.tour ?? "queue") as TourName}
          poster={q.poster ?? "hero"}
          person={(q.person ?? "priya") as PersonKey}
          label="Recording"
          frame={{ width: 1300, height: 720 }}
          place={{ left: 50, top: 50, width: 1200, height: 620 }}
          viewport={1360}
          compact={q.compact !== "0"}
          dark={tone !== "stone" && tone !== "mist"}
        />
      </Panel>
    </div>
  );
}
