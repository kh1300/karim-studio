// Split layout (Karim 2026-10-31, @klifi.karim "one tool / resource" reels, modelled on the format of @kraiem.ai and
// @ouerfelli_raed - the format only, never their content): dark navy stage, the tool on screen in a window on top with
// a title line, Karim's real face (never edited) in a rounded box below, one caption line in between.
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, Video, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { BrollProps } from "../lib/types";
import { FONT_AR, FONT_LAT } from "./fonts";

/** Layout in fractions of the frame (inside Instagram's safe zones: top bar ~8 %, bottom caption area ~14 %). */
export const SPLIT = {
  title: 0.155,                                   // centre of the title line
  screen: { top: 0.2, height: 0.255, side: 0.06 },
  caption: 0.515,                                  // caption centre, between the screen and the face
  face: { top: 0.58, height: 0.29, side: 0.06, radius: 48 },
};
const BLUE = "#2F6BFF", GOLD = "#F5C542", NAVY = "#0A1124";
const isAr = (s: string) => /[؀-ۿ]/.test(s);

/** The stage behind everything: navy, soft blue + gold glows, faint grid. */
export const SplitStage: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 50) * 30;
  return (
    <AbsoluteFill style={{ background: NAVY }}>
      <AbsoluteFill style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)", backgroundSize: "54px 54px" }} />
      <AbsoluteFill style={{ background: `radial-gradient(42% 22% at ${30 + drift / 10}% 92%, rgba(47,107,255,0.45), transparent 70%), radial-gradient(36% 20% at ${72 - drift / 10}% 95%, rgba(245,197,66,0.28), transparent 70%), radial-gradient(60% 30% at 50% 30%, rgba(47,107,255,0.14), transparent 70%)` }} />
    </AbsoluteFill>
  );
};

/** Karim's video, shown full-frame-sized but scaled into the rounded face box, centred on his face (ay). */
export const FaceBox: React.FC<{ ay: number; children: React.ReactNode }> = ({ ay, children }) => {
  const { width, height } = useVideoConfig();
  const f = SPLIT.face;
  const boxW = width * (1 - 2 * f.side), boxH = height * f.height, boxT = height * f.top;
  const s = boxW / width;                                          // the whole 9:16 frame at box width
  const y = Math.min(0, Math.max(boxH - height * s, boxH * 0.42 - ay * height * s));   // eyes a bit above the box centre
  return (
    <AbsoluteFill>
      <SplitStage />
      <div style={{ position: "absolute", left: width * f.side, top: boxT, width: boxW, height: boxH, borderRadius: f.radius, overflow: "hidden",
        boxShadow: `0 30px 70px rgba(0,0,0,0.55), 0 0 0 3px rgba(255,255,255,0.08), 0 0 60px rgba(47,107,255,0.25)` }}>
        <div style={{ position: "absolute", left: 0, top: y, width, height, transform: `scale(${s})`, transformOrigin: "0 0" }}>{children}</div>
      </div>
    </AbsoluteFill>
  );
};

/** Title with **highlighted** parts: highlight = white on a blue pill (Latin in italic black), like a keyword. */
const Title: React.FC<{ text: string; size: number }> = ({ text, size }) => {
  const parts = text.split(/(\*\*[^*]+\*\*)/).filter(Boolean);
  const ar = isAr(text);
  return (
    <div dir={ar ? "rtl" : "ltr"} style={{ fontFamily: ar ? FONT_AR : FONT_LAT, fontWeight: 900, fontSize: size, lineHeight: 1.25, color: "#fff", textAlign: "center", unicodeBidi: "plaintext" }}>
      {parts.map((p, i) => {
        const hi = p.startsWith("**");
        const t = hi ? p.slice(2, -2) : p;
        return hi
          ? <span key={i} dir={isAr(t) ? "rtl" : "ltr"} style={{ display: "inline-block", background: BLUE, borderRadius: size * 0.22, padding: `0 ${size * 0.22}px`, margin: `0 ${size * 0.08}px`,
              fontStyle: isAr(t) ? undefined : "italic", fontFamily: isAr(t) ? FONT_AR : FONT_LAT, boxShadow: "0 10px 30px rgba(47,107,255,0.45)", unicodeBidi: "isolate" }}>{t}</span>
          : <span key={i}>{t}</span>;
      })}
    </div>
  );
};

/** Screen scene: the tool in a window on top (video or image), title above; without media, a big title card. */
export const ScreenScene: React.FC<BrollProps & { duration: number; preview?: boolean }> = (p) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 150 } });
  const end = Math.round(p.duration * fps);
  const exit = interpolate(frame, [end - 6, end], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const push = interpolate(frame, [0, Math.max(1, end)], [1, 1.04]);
  const sc = SPLIT.screen;
  const w = width * (1 - 2 * sc.side), h = height * sc.height, top = height * sc.top;
  const V = p.preview ? Video : OffthreadVideo;
  const isVideo = !!p.media && /\.(mp4|webm|mov)(\?|$)/i.test(p.media);
  const titleIn = spring({ frame: frame - 3, fps, config: { damping: 12, stiffness: 220, mass: 0.6 } });
  const titleSize = 64 * (width / 1080);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: exit }}>
      {p.text && p.media ? (
        <div style={{ position: "absolute", left: width * 0.05, right: width * 0.05, top: height * SPLIT.title - titleSize * 0.7,
          transform: `scale(${0.85 + 0.15 * titleIn})`, opacity: Math.min(1, titleIn * 1.5) }}>
          <Title text={p.text} size={titleSize} />
        </div>
      ) : null}
      {p.media ? (
        <div style={{ position: "absolute", left: width * sc.side, top, width: w, height: h,
          transform: `translateY(${(1 - enter) * 70}px) scale(${(0.94 + 0.06 * enter) * push})`, opacity: enter }}>
          <div style={{ width: "100%", height: "100%", borderRadius: 28, overflow: "hidden", background: "#fff",
            boxShadow: "0 30px 80px rgba(0,0,0,0.6), 0 0 0 2px rgba(255,255,255,0.12), 0 0 70px rgba(47,107,255,0.3)", display: "flex", flexDirection: "column" }}>
            {/* window bar: 3 dots + address (subtitle) */}
            <div style={{ height: 46, flexShrink: 0, background: "#F1F3F7", display: "flex", alignItems: "center", gap: 10, padding: "0 18px", borderBottom: "1px solid #E1E4EA" }}>
              {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <span key={c} style={{ width: 14, height: 14, borderRadius: 7, background: c }} />)}
              {p.subtitle ? <span style={{ marginLeft: 14, flex: 1, height: 28, borderRadius: 14, background: "#fff", color: "#6B7280", fontFamily: FONT_LAT, fontWeight: 800,
                fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center", letterSpacing: 0.5 }}>{p.subtitle}</span> : null}
            </div>
            <div style={{ flex: 1, position: "relative", background: "#000" }}>
              {isVideo
                ? <V src={p.media} muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: p.mediaFit ?? "cover", objectPosition: "top" }} />
                : <Img src={p.media} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: p.mediaFit ?? "cover", objectPosition: "top" }} />}
            </div>
          </div>
        </div>
      ) : (
        // no media: the title alone, big, in the screen area (e.g. "4 règles / **Claude Code**")
        <div style={{ position: "absolute", left: width * 0.06, right: width * 0.06, top, height: h, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
          transform: `scale(${0.8 + 0.2 * enter})`, opacity: enter }}>
          <Title text={p.text} size={titleSize * 1.45} />
          {p.subtitle ? <div style={{ marginTop: 22, fontFamily: isAr(p.subtitle) ? FONT_AR : FONT_LAT, fontWeight: 800, fontSize: titleSize * 0.6, color: GOLD, textAlign: "center" }}>{p.subtitle}</div> : null}
        </div>
      )}
    </AbsoluteFill>
  );
};
