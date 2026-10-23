import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { OG_SIZE } from "./og";

/**
 * The site's main share card, in the product's own language: the warm off-white page, ink type in Inter, the Warg
 * mark, and one sentence whose key words sit in neutral chips with the app's thin line icons (Lucide paths).
 */
const file = (p: string) => readFile(join(process.cwd(), "public", p));
const png = async (p: string) => `data:image/png;base64,${(await file(p)).toString("base64")}`;

const INK = "#1c1b19";
const PAPER = "#f7f6f3";
const CHIP = "#ebe8e2";
const EDGE = "rgba(28,27,25,0.08)";

/** Lucide icon bodies (24 by 24, stroke only). */
const ICONS = {
  bot: (
    <>
      <path d="M12 8V4H8" />
      <rect width="16" height="12" x="4" y="8" rx="2" />
      <path d="M2 14h2" />
      <path d="M20 14h2" />
      <path d="M15 13v2" />
      <path d="M9 13v2" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  receipt: (
    <>
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
      <path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" />
      <path d="M12 17.5v-11" />
    </>
  ),
  lock: (
    <>
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </>
  ),
};

function Chip({ icon, label, accent, first, tight }: { icon: keyof typeof ICONS; label: string; accent?: boolean; first?: boolean; tight?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", height: 66, padding: "0 22px 0 9px", margin: `0 ${tight ? 4 : 12}px 0 ${first ? 0 : 12}px`, borderRadius: 999, background: CHIP, boxShadow: `inset 0 0 0 1px ${EDGE}` }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 48, height: 48, borderRadius: 999, background: accent ? "#1d5c6b" : "#ffffff", boxShadow: `0 1px 2px ${EDGE}` }}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke={accent ? "#ffffff" : INK} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          {ICONS[icon]}
        </svg>
      </div>
      <div style={{ display: "flex", marginLeft: 14 }}>{label}</div>
    </div>
  );
}

export async function homeOgImage() {
  const [regular, wordmark, mark] = await Promise.all([file("fonts/Inter-400.ttf"), file("fonts/Geist-SemiBold.ttf"), png("brand/warg-mark.png")]);
  const line = { display: "flex", alignItems: "center", height: 84 } as const;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", background: PAPER, color: INK, fontFamily: "Inter", fontSize: 58, letterSpacing: -2 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mark} height={42} alt="" style={{ height: 42 }} />
            <div style={{ marginLeft: 13, fontFamily: "Geist", fontSize: 42, fontWeight: 600, letterSpacing: -1.5 }}>Warg</div>
          </div>
          <div style={{ display: "flex", fontSize: 22, letterSpacing: -0.2, color: "#67645e" }}>trywarg.com</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={line}>
            Every action your
            <Chip icon="bot" label="agents" />
            take,
          </div>
          <div style={line}>
            <Chip icon="check" label="approved" accent first tight />
            ,
            <Chip icon="receipt" label="checked" />
            and
          </div>
          <div style={line}>
            <Chip icon="lock" label="on the record" first tight />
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
