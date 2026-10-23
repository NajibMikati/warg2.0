import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { PanelTone } from "@/components/landing/motion/panel";
import { SITE_HOST } from "./seo";

/**
 * The share card every page gets (1200 by 630): the page's panel color with the site's grain, the Warg mark and
 * wordmark, the page's title and one line, and a crop of the page's real product window bleeding off the right and
 * bottom edges. All text sits inside the 1080 by 560 safe area that X and some apps keep when they crop.
 */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_TYPE = "image/png";

/** The panel colors (app/(marketing)/landing.css) and whether off-white or ink reads on them. */
const PANEL: Record<PanelTone, { bg: string; dark: boolean }> = {
  petrol: { bg: "#16454f", dark: true },
  stone: { bg: "#e7e2d9", dark: false },
  ink: { bg: "#1c1b19", dark: true },
  sage: { bg: "#59684f", dark: true },
  mist: { bg: "#dce4e3", dark: false },
  clay: { bg: "#7c4f3e", dark: true },
};

export type OgCard = {
  title: string;
  line: string;
  tone: PanelTone;
  /** A PNG in public/og, cropped from the page's real product window at 2x. */
  crop: string;
  /** What the card shows, for og:image:alt. */
  alt: string;
};

const file = (p: string) => readFile(join(process.cwd(), "public", p));
const dataUrl = async (p: string) => `data:image/png;base64,${(await file(p)).toString("base64")}`;

export async function ogImage(card: OgCard) {
  const panel = PANEL[card.tone];
  const fg = panel.dark ? "#f2f1ee" : "#1c1b19";
  const [regular, medium, wordmark, grain, crop, mark] = await Promise.all([
    file("fonts/Inter-400.ttf"),
    file("fonts/Inter-500.ttf"),
    file("fonts/Geist-SemiBold.ttf"),
    dataUrl("og/grain.png"),
    dataUrl(`og/${card.crop}.png`),
    // On a dark panel the mark is drawn in one light color, as brand marks are on dark grounds.
    dataUrl(panel.dark ? "og/mark-light.png" : "brand/warg-mark.png"),
  ]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: panel.bg, color: fg, fontFamily: "Inter" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={grain} width={1200} height={630} alt="" style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 630, opacity: 0.06 }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={crop}
          width={640}
          height={480}
          alt=""
          style={{
            position: "absolute",
            left: 752,
            top: 196,
            width: 640,
            height: 480,
            borderRadius: 12,
            border: `1px solid ${panel.dark ? "rgba(255,255,255,0.16)" : "rgba(28,27,25,0.12)"}`,
            boxShadow: panel.dark ? "0 24px 64px rgba(0,0,0,0.38)" : "0 24px 64px rgba(28,27,25,0.18)",
          }}
        />
        <div style={{ position: "absolute", left: 64, top: 64, display: "flex", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mark} height={34} alt="" style={{ height: 34 }} />
          <div style={{ marginLeft: 12, fontSize: 32, fontFamily: "Geist", fontWeight: 600, letterSpacing: -1.1 }}>Warg</div>
        </div>
        <div style={{ position: "absolute", left: 64, top: 0, bottom: 0, width: 672, display: "flex", flexDirection: "column", justifyContent: "center" }}>
          <div style={{ fontSize: 60, fontWeight: 400, lineHeight: 1.1, letterSpacing: -1.8, display: "flex", maxWidth: 520 }}>{card.title}</div>
          <div style={{ marginTop: 24, fontSize: 26, fontWeight: 400, lineHeight: 1.3, opacity: 0.7, display: "flex" }}>{card.line}</div>
        </div>
        <div style={{ position: "absolute", left: 64, bottom: 64, fontSize: 20, opacity: 0.6, display: "flex" }}>{SITE_HOST}</div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: "Inter", data: regular, weight: 400, style: "normal" },
        { name: "Inter", data: medium, weight: 500, style: "normal" },
        { name: "Geist", data: wordmark, weight: 600, style: "normal" },
      ],
    },
  );
}
