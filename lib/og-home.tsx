import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { OG_SIZE } from "./og";

/**
 * The site's main share card: the Warg logo top left, and one short, warm sentence whose key words sit in chips
 * with 3D emoji (Fluent Emoji 3D, MIT, public/og/emoji), the way people write in Slack and iMessage.
 */
const file = (p: string) => readFile(join(process.cwd(), "public", p));
const png = async (p: string) => `data:image/png;base64,${(await file(p)).toString("base64")}`;

const INK = "#1c1b19";

function Chip({ emoji, label, tint, first, tight }: { emoji: string; label: string; tint: string; first?: boolean; tight?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", height: 70, padding: "0 24px 0 10px", margin: `0 ${tight ? 4 : 12}px 0 ${first ? 0 : 12}px`, borderRadius: 999, background: tint }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={emoji} width={54} height={54} alt="" style={{ width: 54, height: 54 }} />
      <div style={{ display: "flex", marginLeft: 12 }}>{label}</div>
    </div>
  );
}

export async function homeOgImage() {
  const [regular, wordmark, mark, robot, check, receipt, lock, money] = await Promise.all([
    file("fonts/Inter-400.ttf"),
    file("fonts/Geist-SemiBold.ttf"),
    png("brand/warg-mark.png"),
    png("og/emoji/robot.png"),
    png("og/emoji/check.png"),
    png("og/emoji/receipt.png"),
    png("og/emoji/lock.png"),
    png("og/emoji/money.png"),
  ]);
  const line = { display: "flex", alignItems: "center", height: 86 } as const;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, background: "#ffffff", color: INK, fontFamily: "Inter", fontSize: 56, letterSpacing: -1.8 }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mark} height={46} alt="" style={{ height: 46 }} />
          <div style={{ marginLeft: 14, fontFamily: "Geist", fontSize: 46, fontWeight: 600, letterSpacing: -1.6 }}>Warg</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={line}>
            Let your
            <Chip emoji={robot} label="AI agents" tint="#ece8f8" />
            act.
          </div>
          <div style={line}>
            Warg will
            <Chip emoji={check} label="approve" tint="#e3f2e6" tight />
            ,
            <Chip emoji={receipt} label="check" tint="#fbefd9" />
          </div>
          <div style={line}>
            and
            <Chip emoji={lock} label="record" tint="#efece6" />
            every
            <Chip emoji={money} label="dollar" tint="#e2f0ea" tight />
            .
          </div>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: "Inter", data: regular, weight: 400, style: "normal" },
        { name: "Geist", data: wordmark, weight: 600, style: "normal" },
      ],
    },
  );
}
