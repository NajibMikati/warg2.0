import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/**
 * The share card every page gets (1200 by 630), in the home card's language: the blue, aqua and lime ground, the white
 * Warg mark and wordmark, the page's title in large white type with its line in lime, and a crop of the page's real
 * product window bleeding off the right and bottom edges. All text sits inside the 1080 by 560 safe area that X and
 * some apps keep when they crop.
 */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_TYPE = "image/png";

export type OgCard = {
  title: string;
  line: string;
  /** A PNG in public/og, cropped from the page's real product window at 2x. */
  crop: string;
  /** What the card shows, for og:image:alt. */
  alt: string;
};

const LIME = "#dcff7c";

const file = (p: string) => readFile(join(process.cwd(), "public", p));
const png = async (p: string) => `data:image/png;base64,${(await file(p)).toString("base64")}`;
const jpg = async (p: string) => `data:image/jpeg;base64,${(await file(p)).toString("base64")}`;

export async function ogImage(card: OgCard) {
  const [medium, wordmark, ground, crop, mark] = await Promise.all([
    file("fonts/Inter-500.ttf"),
    file("fonts/Geist-SemiBold.ttf"),
    jpg("og/home-ground.jpg"),
    png(`og/${card.crop}.png`),
    png("og/mark-light.png"),
  ]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", overflow: "hidden", background: "#1c48e6", color: "#ffffff", fontFamily: "Inter" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ground} width={1200} height={630} alt="" style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 630 }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={crop}
          width={640}
          height={480}
          alt=""
          style={{
            position: "absolute",
            left: 740,
            top: 150,
            width: 640,
            height: 480,
            borderRadius: 16,
            border: "2px solid rgba(255,255,255,0.55)",
            boxShadow: "0 30px 80px rgba(6,23,60,0.45)",
          }}
        />
        <div style={{ position: "absolute", left: 64, top: 60, display: "flex", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mark} height={40} alt="" style={{ height: 40 }} />
          <div style={{ marginLeft: 13, fontFamily: "Geist", fontSize: 38, fontWeight: 600, letterSpacing: -1.3 }}>Warg</div>
        </div>
        <div style={{ position: "absolute", left: 64, bottom: 60, width: 620, display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 66, fontWeight: 500, lineHeight: 1.04, letterSpacing: -2.8 }}>{card.title}</div>
          <div style={{ display: "flex", marginTop: 22, fontSize: 28, fontWeight: 500, lineHeight: 1.25, letterSpacing: -0.6, color: LIME }}>{card.line}</div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: "Inter", data: medium, weight: 500, style: "normal" },
        { name: "Geist", data: wordmark, weight: 600, style: "normal" },
      ],
    },
  );
}
