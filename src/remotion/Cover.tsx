// Reel cover (2026-10-16): a real frame of Karim (no AI image) + the hook as a big title, in the reel's own style.
// Rendered at 1080x1920 × scale 2 = 4K by scripts/cover.ts. Instagram's profile grid crops the cover to 3:4
// (the middle 1080x1440), so everything important sits between y 0.125 and 0.875.
import React from "react";
import { AbsoluteFill, Img } from "remotion";
import { FONT_AR, FONT_LAT } from "./fonts";
import { GlossyTile } from "./Scenes";

export interface CoverProps {
  image: string;                              // the frame (4K PNG)
  face?: { x: number; y: number; w: number }; // for the face light
  big: string; bigAccent?: string;            // "3 حاجات" (bigAccent = the part in yellow, e.g. "3")
  line: string; pill?: string;                // "لازمك" + blue pill "SITE"
  sub?: string;                               // "لل projet متاعك"
  steps?: number;                             // glossy circles 1…n above the title
  bigSize?: number;                           // title size in px (default 250; ~170 for 2 words)
}

const YELLOW = "#FFD600", BLUE = "#2F6BFF";
// outline with shadows only: -webkit-text-stroke breaks the joins of Arabic letters
const outline = "0 0 4px rgba(0,0,0,0.9), 0 0 2px #000, 0 8px 0 rgba(0,0,0,0.3), 0 12px 34px rgba(0,0,0,0.6)";

export const Cover: React.FC<CoverProps> = ({ image, face, big, bigAccent, line, pill, sub, steps = 0, bigSize = 250 }) => {
  const W = 1080, H = 1920;
  const f = face ?? { x: 0.5, y: 0.3, w: 0.42 };
  const fx = f.x * W, fy = f.y * H + f.w * W * 0.12, rx = f.w * W * 0.95, ry = f.w * W * 1.2;
  const parts = bigAccent && big.includes(bigAccent) ? big.split(bigAccent) : null;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Img src={image} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "contrast(1.08) saturate(1.05)" }} />
      {/* same face light as the reel */}
      <AbsoluteFill style={{ mixBlendMode: "soft-light", background: `radial-gradient(ellipse ${rx}px ${ry}px at ${fx}px ${fy}px, rgba(255,238,220,0.6) 0%, rgba(255,238,220,0.24) 50%, rgba(255,238,220,0) 100%)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse ${rx * 2.6}px ${ry * 2.4}px at ${fx}px ${fy}px, rgba(0,0,0,0) 55%, rgba(0,0,0,0.15) 100%)` }} />
      {/* dark fade behind the title (lower half), brand blue glow */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(6,10,24,0) 40%, rgba(6,10,24,0.55) 62%, rgba(6,10,24,0.85) 100%)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(60% 22% at 50% 72%, rgba(47,107,255,0.28), transparent 70%)" }} />

      <div style={{ position: "absolute", top: H * 0.455, width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
        {steps > 0 && (
          <div style={{ display: "flex", gap: 26, marginBottom: 18 }}>
            {Array.from({ length: steps }, (_, i) => (
              <div key={i} style={{ position: "relative", width: 96, height: 96, borderRadius: 48, boxShadow: "0 0 30px rgba(47,107,255,0.7)" }}>
                <GlossyTile glyph="" size={96} round />
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_LAT, fontWeight: 900, fontSize: 54, color: "#fff" }}>{i + 1}</div>
              </div>
            ))}
          </div>
        )}
        <div dir="rtl" style={{ fontFamily: FONT_AR, fontWeight: 900, fontSize: bigSize, lineHeight: 1.0, whiteSpace: "nowrap", color: "#fff", textShadow: outline }}>
          {/* the accent is isolated LTR so "30%" never flips to "%30" inside the Arabic line */}
          {parts ? <>{parts[0]}<span dir="ltr" style={{ color: YELLOW, unicodeBidi: "isolate" }}>{bigAccent}</span>{parts[1]}</> : big}
        </div>
        <div dir="rtl" style={{ display: "flex", alignItems: "center", gap: 26, marginTop: 10 }}>
          <span style={{ fontFamily: FONT_AR, fontWeight: 900, fontSize: 98, color: "#fff", textShadow: outline }}>{line}</span>
          {pill ? (
            <span dir="ltr" style={{ fontFamily: FONT_LAT, fontWeight: 900, fontSize: 92, color: "#fff", background: BLUE, padding: "2px 28px 8px", borderRadius: 28,
              boxShadow: "0 0 40px rgba(47,107,255,0.75), 0 14px 30px rgba(0,0,0,0.45)" }}>{pill}</span>
          ) : null}
        </div>
        {sub ? <div dir="rtl" style={{ marginTop: 22, fontFamily: FONT_AR, fontWeight: 700, fontSize: 64, color: "rgba(255,255,255,0.92)", textShadow: outline }}>{sub}</div> : null}
      </div>
    </AbsoluteFill>
  );
};
