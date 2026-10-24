import type { Metadata } from "next";
import "../../(marketing)/landing.css";
import { LiveWindow } from "@/components/landing/live-window";
import { Panel, type PanelTone } from "@/components/landing/motion/panel";
import type { TourName } from "@/components/landing/tours";
import type { PersonKey } from "@/lib/mock/landing";

export const metadata: Metadata = { title: "Record", robots: { index: false, follow: false } };

/**
 * One product window playing one story at 1300 by 812, on its painted panel: the stage the changelog videos are
 * recorded from (scripts record it with a headless browser). The whole window shows with a margin all round, the
 * camera holds still, and the app is drawn a little larger than on the landing page so it reads in a video.
 * Not linked from anywhere.
 */
export default async function RecordPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const q = await searchParams;
  const tone = (q.tone ?? "petrol") as PanelTone;
  return (
    <div className="landing" style={{ width: 1300, height: 812, overflow: "hidden" }}>
      <Panel tone={tone} className="hero-panel !mt-0 !h-[812px]" style={{ borderRadius: 0 }}>
        <LiveWindow
          src={q.src ?? "/approvals"}
          tour={(q.tour ?? "queue") as TourName}
          poster={q.poster ?? "hero"}
          person={(q.person ?? "priya") as PersonKey}
          label="Recording"
          frame={{ width: 1300, height: 812 }}
          place={{ left: 44, top: 44, width: 1212, height: 724 }}
          viewport={1180}
          camera={q.camera === "1"}
          compact={q.compact !== "0"}
          dark={tone !== "stone" && tone !== "mist"}
        />
      </Panel>
    </div>
  );
}
