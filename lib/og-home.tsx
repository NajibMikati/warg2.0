import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { OG_SIZE } from "./og";

/**
 * The site's main share card: the Warg logo top left, and one sentence that says what Warg does, with the verbs and
 * the agents set in chips that carry a small piece of the product (the approved check, a money check, the locked
 * record, and the real marks of the vendors whose agents Warg governs).
 */
const file = (p: string) => readFile(join(process.cwd(), "public", p));
const dataUrl = async (p: string, type: string) => `data:${type};base64,${(await file(p)).toString("base64")}`;

const INK = "#1c1b19";
const CHIP = "#e9e6e1";

function Chip({ children, label, first }: { children: React.ReactNode; label: string; first?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "center", height: 64, padding: "0 22px 0 10px", margin: first ? "0 10px 0 0" : "0 10px", borderRadius: 999, background: CHIP }}>
      {children}
      <div style={{ display: "flex", marginLeft: 14 }}>{label}</div>
    </div>
  );
}

const Tile = ({ bg, children }: { bg: string; children: React.ReactNode }) => (
  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, borderRadius: 12, background: bg, boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18)" }}>{children}</div>
);

export async function homeOgImage() {
  const [regular, wordmark, mark, decagon, sierra, intercom] = await Promise.all([
    file("fonts/Inter-400.ttf"),
    file("fonts/Geist-SemiBold.ttf"),
    dataUrl("brand/warg-mark.png", "image/png"),
    dataUrl("logos/decagon.png", "image/png"),
    dataUrl("logos/sierra.svg", "image/svg+xml"),
    dataUrl("logos/intercom.svg", "image/svg+xml"),
  ]);
  const vendor = (src: string, i: number, fill = false) => (
    // eslint-disable-next-line @next/next/no-img-element
    <div key={src} style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, marginLeft: i ? -12 : 0, borderRadius: 999, background: "#ffffff", border: `3px solid ${CHIP}`, overflow: "hidden" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} width={fill ? 44 : 24} height={fill ? 44 : 24} alt="" style={{ width: fill ? 44 : 24, height: fill ? 44 : 24 }} />
    </div>
  );
  const line = { display: "flex", alignItems: "center", height: 80 } as const;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 64, background: "#f7f6f3", color: INK, fontFamily: "Inter", fontSize: 54, letterSpacing: -1.6 }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mark} height={46} alt="" style={{ height: 46 }} />
          <div style={{ marginLeft: 14, fontFamily: "Geist", fontSize: 46, fontWeight: 600, letterSpacing: -1.6 }}>Warg</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={line}>
            The control layer to
            <Chip label="approve">
              <Tile bg="#22663f">
                <svg width="28" height="28" viewBox="0 0 24 24">
                  <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Tile>
            </Chip>
            ,
          </div>
          <div style={line}>
            <Chip label="check" first>
              <Tile bg="#1d5c6b">
                <div style={{ display: "flex", color: "#ffffff", fontSize: 26, fontWeight: 400, letterSpacing: 0 }}>$</div>
              </Tile>
            </Chip>
            and
            <Chip label="record">
              <Tile bg={INK}>
                <svg width="26" height="26" viewBox="0 0 24 24">
                  <rect x="5" y="11" width="14" height="10" rx="2" fill="#ffffff" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="#ffffff" strokeWidth="2.4" />
                </svg>
              </Tile>
            </Chip>
            every action
          </div>
          <div style={line}>
            your
            <Chip label="AI agents">
              <div style={{ display: "flex" }}>{[vendor(decagon, 0, true), vendor(sierra, 1), vendor(intercom, 2)]}</div>
            </Chip>
            take.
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
