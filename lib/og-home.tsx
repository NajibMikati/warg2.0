import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { OG_SIZE } from "./og";

/**
 * The site's main share card: a full-bleed blue, aqua and lime ground (baked, since the renderer bands soft radial
 * gradients), the promise in large white and lime type, and Apple emoji (public/og/emoji, drawn from Apple Color
 * Emoji at 320px) tumbling down the right side. All text sits inside the 1080 by 560 safe area.
 */
const file = (p: string) => readFile(join(process.cwd(), "public", p));
const png = async (p: string) => `data:image/png;base64,${(await file(p)).toString("base64")}`;
const jpg = async (p: string) => `data:image/jpeg;base64,${(await file(p)).toString("base64")}`;

const LIME = "#dcff7c";

/** Where each emoji floats: position, size and tilt. */
const FLOAT = [
  { name: "money", left: 889, top: 29, size: 172, turn: 12 },
  { name: "robot", left: 748, top: 188, size: 184, turn: -10 },
  { name: "check", left: 990, top: 240, size: 150, turn: 8 },
  { name: "receipt", left: 810, top: 410, size: 161, turn: 14 },
  { name: "lock", left: 1011, top: 441, size: 138, turn: -12 },
] as const;

export async function homeOgImage() {
  const [medium, wordmark, ground, mark, ...emoji] = await Promise.all([
    file("fonts/Inter-500.ttf"),
    file("fonts/Geist-SemiBold.ttf"),
    jpg("og/home-ground.jpg"),
    png("og/mark-light.png"),
    ...FLOAT.map((f) => png(`og/emoji/${f.name}.png`)),
  ]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", overflow: "hidden", background: "#1c48e6", color: "#ffffff", fontFamily: "Inter" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={ground} width={1200} height={630} alt="" style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 630 }} />

        {FLOAT.map((f, i) => (
          <div key={f.name} style={{ position: "absolute", left: f.left, top: f.top, display: "flex", transform: `rotate(${f.turn}deg)` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={emoji[i]} width={f.size} height={f.size} alt="" style={{ width: f.size, height: f.size }} />
          </div>
        ))}

        <div style={{ position: "absolute", left: 64, top: 60, display: "flex", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mark} height={40} alt="" style={{ height: 40 }} />
          <div style={{ marginLeft: 13, fontFamily: "Geist", fontSize: 38, fontWeight: 600, letterSpacing: -1.3 }}>Warg</div>
        </div>

        <div style={{ position: "absolute", left: 64, bottom: 60, width: 720, display: "flex", flexDirection: "column", fontSize: 74, fontWeight: 500, lineHeight: 1.02, letterSpacing: -3.2 }}>
          <div style={{ display: "flex" }}>Every dollar your</div>
          <div style={{ display: "flex" }}>agents move,</div>
          <div style={{ display: "flex", color: LIME }}>approved, checked</div>
          <div style={{ display: "flex", color: LIME }}>and on the record.</div>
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
