import type { Metadata } from "next";
import "../../(marketing)/landing.css";
import { LiveWindow } from "@/components/landing/live-window";
import { Panel, type PanelTone } from "@/components/landing/motion/panel";
import type { TourName } from "@/components/landing/tours";
import type { PersonKey } from "@/lib/mock/landing";

export const metadata: Metadata = { title: "Record", robots: { index: false, follow: false } };

/** A clip opens on its own screen: no poster under it and no fade from one, or a stale still shows through its first frames. */
const NO_POSTER = `.browser__poster{display:none}.live-frame{transition:none!important}`;

/**
 * One product window playing one story at 1300 by 812, on its painted panel: the stage the changelog videos are
 * recorded from (scripts record it with a headless browser). The whole window shows with a margin all round, the
 * camera holds still, and the app is drawn a little larger than on the landing page so it reads in a video.
 * Not linked from anywhere.
 */
export default async function RecordPage({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const q = await searchParams;
  const tone = (q.tone ?? "petrol") as PanelTone;
  // The docs' recordings (components/landing/docs-clip.tsx): the desktop app at full size, without its sidebar.
  if (q.docs) {
    return (
      <div className="landing" style={{ width: 1180, height: 700, overflow: "hidden" }}>
        <style>{`[data-cue-trigger]{height:700px!important;width:1180px}${NO_POSTER}`}</style>
        <Panel tone="stone" className="!mt-0" style={{ borderRadius: 0 }}>
          <LiveWindow src={q.src ?? "/approvals"} tour={(q.tour ?? "queue") as TourName} person={(q.person ?? "priya") as PersonKey} label="Recording" frame={{ width: 1180, height: 700 }} place={{ left: 0, top: 0, width: 1180, height: 700 }} viewport={1180} camera={false} compact />
        </Panel>
      </div>
    );
  }
  // The phones' recordings (components/landing/phone-video.tsx): the desktop app at full size. The recorder keeps only the crop in `view`.
  if (q.phone) {
    const width = Number(q.w);
    const height = Number(q.h);
    return (
      <div className="landing" style={{ width, height, overflow: "hidden" }}>
        {/* The fit code clears a panel's inline height, so this one is pinned from a stylesheet. */}
        <style>{`[data-cue-trigger]{height:${height}px!important;width:${width}px}${NO_POSTER}`}</style>
        <Panel tone="stone" className="!mt-0" style={{ borderRadius: 0 }}>
          <LiveWindow src={q.src ?? "/approvals"} tour={(q.tour ?? "hero") as TourName} poster={q.poster ?? "hero"} person={(q.person ?? "priya") as PersonKey} label="Recording" frame={{ width, height }} place={{ left: 0, top: 0, width, height }} viewport={width} view={{ x: Number(q.x ?? 0), width: Number(q.cw ?? 760) }} camera={false} compact={q.compact !== "0"} rail={q.rail === "1"} />
        </Panel>
      </div>
    );
  }
  return (
    <div className="landing" style={{ width: 1300, height: 812, overflow: "hidden" }}>
      <style>{NO_POSTER}</style>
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
