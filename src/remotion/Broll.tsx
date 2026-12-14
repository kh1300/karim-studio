// Designed B-roll scenes. All text/colour customisable; full screen or half (top) layout.
import React from "react";
import { AbsoluteFill, Img, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { BrollProps } from "../lib/types";
import { FONT_AR, FONT_LAT } from "./fonts";
import { ScreenScene } from "./Split";
import { ChannelsScene, ChapterScene, ChipsScene, CounterScene, DevicesScene, EndCard, LostScene, PercentScene, StepsScene, TrioScene, UiScene } from "./Scenes";

const isAr = (s: string) => /[؀-ۿ]/.test(s);

export const Broll: React.FC<BrollProps & { duration: number; preview?: boolean }> = (props) => {
  const frame = useCurrentFrame();
  // overlays: the card sits on top of the video; pip is drawn by Main (the video itself shrinks)
  if (props.type === "card") return <CardScene {...props} />;
  if (props.type === "pip") return null;
  if (props.type === "ui") return <UiScene {...props} />;
  if (props.type === "chapter") return <ChapterScene {...props} />;
  if (props.type === "endcard") return <EndCard {...props} />;
  if (props.type === "chips") return <ChipsScene {...props} />;
  if (props.type === "steps") return <StepsScene {...props} />;
  if (props.type === "screen") return <ScreenScene {...props} />;
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 140 } });
  const exitStart = Math.max(1, Math.round(props.duration * fps) - 6);
  const exit = interpolate(frame, [exitStart, exitStart + 6], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const half = props.layout === "half";
  const Scene = ({ flatlay: Flatlay, phone: Phone, google: Google, notfound: NotFound, list: ListScene, devices: DevicesScene, channels: ChannelsScene, trio: TrioScene, lost: LostScene, counter: CounterScene, percent: PercentScene } as Record<string, React.FC<BrollProps & { duration: number }>>)[props.type] ?? Flatlay;
  return (
    <AbsoluteFill style={{
      top: 0, height: half ? "40%" : "100%", opacity: exit, overflow: "hidden",
      transform: `translateY(${interpolate(enter, [0, 1], [half ? -60 : 80, 0])}px) scale(${interpolate(enter, [0, 1], [1.06, 1])})`,
      borderBottomLeftRadius: half ? 48 : 0, borderBottomRightRadius: half ? 48 : 0,
      boxShadow: half ? "0 20px 60px rgba(0,0,0,0.5)" : undefined,
    }}>
      <Scene {...props} duration={props.duration} />
    </AbsoluteFill>
  );
};

/** (a) Business flat-lay with a big 3D title. */
const ITEMS: Record<string, string[]> = {
  cafe: ["☕", "🥐", "🍰", "📱", "🧾", "🫘"], restaurant: ["🍽️", "🍕", "🥗", "📱", "🧾", "🍋"],
  gym: ["🏋️", "🥤", "⏱️", "📱", "🧴", "🍌"], agence: ["✈️", "🧳", "🗺️", "📱", "🎫", "🕶️"],
  default: ["📱", "💼", "🧾", "☕", "🖊️", "📈"],
};
const Flatlay: React.FC<BrollProps> = ({ text, color = "#F5E6D3" }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const key = Object.keys(ITEMS).find((k) => text.toLowerCase().includes(k)) ?? "default";
  const items = ITEMS[key];
  const s = spring({ frame: frame - 4, fps, config: { damping: 11, stiffness: 160 } });
  const depth = 14;
  const shadow = Array.from({ length: depth }, (_, i) => `${i + 1}px ${i + 1}px 0 #b3541e`).join(",");
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 40%, ${color}, #d9c3a5)` }}>
      {items.map((e, i) => {
        const ang = (i / items.length) * Math.PI * 2 + 0.4;
        const r = Math.min(width, height) * 0.36;
        const x = width / 2 + Math.cos(ang) * r - 90;
        const y = height * 0.42 + Math.sin(ang) * r * 1.3 - 90;
        const pop = spring({ frame: frame - i * 2, fps, config: { damping: 12 } });
        return <div key={i} style={{ position: "absolute", left: x, top: y, fontSize: 180, transform: `scale(${pop}) rotate(${(i * 37) % 40 - 20}deg)`, filter: "drop-shadow(0 20px 18px rgba(0,0,0,0.35))" }}>{e}</div>;
      })}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div dir={isAr(text) ? "rtl" : "ltr"} style={{
          fontFamily: isAr(text) ? FONT_AR : FONT_LAT, fontWeight: 900, fontSize: 150, color: "#FF7A2F", textShadow: shadow,
          transform: `scale(${s}) rotate(-4deg)`, textAlign: "center", lineHeight: 1, padding: "0 60px", textTransform: "uppercase",
        }}>{text}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** (b) Phone mockup with a website scrolling. */
const Phone: React.FC<BrollProps> = ({ text, color = "#0E1116", url }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const pw = width * 0.62;
  const ph = pw * 2.05;
  const scroll = interpolate(frame, [10, 4 * fps], [0, ph * 1.6], { extrapolateRight: "clamp", easing: (t) => t * t * (3 - 2 * t) });
  const tilt = interpolate(frame, [0, 3 * fps], [8, -4]);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 30%, #2b3a55, ${color})`, alignItems: "center", justifyContent: "center", perspective: 1600 }}>
      <div style={{ position: "absolute", top: height * 0.06, fontFamily: FONT_LAT, fontWeight: 900, fontSize: 70, color: "#fff", textAlign: "center", width: "100%" }}>{text}</div>
      <div style={{ width: pw, height: ph, borderRadius: 70, background: "#0a0a0a", padding: 16, transform: `rotateY(${tilt}deg) rotateX(4deg)`, boxShadow: "0 60px 120px rgba(0,0,0,0.6), 0 0 0 3px #3a3d45" }}>
        <div style={{ width: "100%", height: "100%", borderRadius: 56, overflow: "hidden", position: "relative", background: "#fff" }}>
          <div style={{ transform: `translateY(${-scroll}px)` }}>
            {url ? <Img src={url} style={{ width: "100%" }} /> : <FakeSite name={text} h={ph * 3} />}
          </div>
          <div style={{ position: "absolute", top: 14, left: "50%", width: 150, height: 40, marginLeft: -75, borderRadius: 20, background: "#000" }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const FakeSite: React.FC<{ name: string; h: number }> = ({ name, h }) => (
  <div style={{ height: h, fontFamily: FONT_LAT }}>
    <div style={{ height: h * 0.18, background: "linear-gradient(135deg,#1d2b44,#c86b3c)", color: "#fff", display: "flex", alignItems: "flex-end", padding: 36, fontSize: 56, fontWeight: 900 }}>{name}</div>
    {[0, 1, 2, 3, 4].map((i) => (
      <div key={i} style={{ margin: 28, height: h * 0.11, borderRadius: 24, background: ["#f3e9df", "#e6eef7", "#efe8f7", "#e8f4ec", "#f7efe2"][i], display: "flex", alignItems: "center", gap: 20, padding: 24 }}>
        <div style={{ width: 120, height: 120, borderRadius: 20, background: ["#c86b3c", "#3c6bc8", "#8a3cc8", "#3ca86b", "#c8a23c"][i] }} />
        <div style={{ flex: 1 }}>
          <div style={{ height: 22, width: "70%", background: "#2224", borderRadius: 8, marginBottom: 14 }} />
          <div style={{ height: 16, width: "90%", background: "#2222", borderRadius: 8 }} />
        </div>
      </div>
    ))}
  </div>
);

/** (c) Fake Google search typing the query. */
const Google: React.FC<BrollProps> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const chars = Math.floor(interpolate(frame, [6, 6 + text.length * 2.2], [0, text.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const typed = text.slice(0, chars);
  const doneAt = 6 + text.length * 2.2 + 6;
  const results = interpolate(frame, [doneAt, doneAt + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const caret = Math.floor(frame / (fps / 4)) % 2 === 0;
  const colors = ["#4285F4", "#EA4335", "#FBBC05", "#4285F4", "#34A853", "#EA4335"];
  return (
    <AbsoluteFill style={{ background: "#fff", alignItems: "center", paddingTop: 380, fontFamily: "Arial, sans-serif" }}>
      <div style={{ fontSize: 190, fontWeight: 500, letterSpacing: -6 }}>
        {"Google".split("").map((c, i) => <span key={i} style={{ color: colors[i] }}>{c}</span>)}
      </div>
      <div style={{ marginTop: 50, width: 920, height: 130, borderRadius: 65, border: "2px solid #dfe1e5", boxShadow: "0 4px 18px rgba(32,33,36,0.18)", display: "flex", alignItems: "center", padding: "0 44px", fontSize: 52, color: "#202124", gap: 28 }}>
        <span style={{ fontSize: 50 }}>🔍</span>
        <span>{typed}<span style={{ opacity: caret ? 1 : 0, color: "#4285F4" }}>|</span></span>
      </div>
      <div style={{ width: 920, marginTop: 60, opacity: results, transform: `translateY(${(1 - results) * 30}px)` }}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ marginBottom: 44 }}>
            <div style={{ height: 22, width: 300, background: "#e8eaed", borderRadius: 6, marginBottom: 14 }} />
            <div style={{ height: 34, width: 720, background: "#c6d4f5", borderRadius: 6, marginBottom: 12 }} />
            <div style={{ height: 22, width: 860, background: "#eceff1", borderRadius: 6 }} />
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** (d) "This webpage is not available" for the problem part. */
const NotFound: React.FC<BrollProps> = ({ text }) => {
  const frame = useCurrentFrame();
  const glitch = frame % 9 < 2 ? 8 : 0;
  return (
    <AbsoluteFill style={{ background: "#f1f3f4", padding: "420px 110px", fontFamily: "Arial, sans-serif", color: "#202124" }}>
      <div style={{ fontSize: 150, marginBottom: 40, transform: `translateX(${glitch}px)` }}>🙁</div>
      <div style={{ fontSize: 66, fontWeight: 700, marginBottom: 34 }}>{text || "This webpage is not available"}</div>
      <div style={{ fontSize: 40, color: "#5f6368", lineHeight: 1.5 }}>The site may be temporarily down or it may have moved permanently to a new address.</div>
      <div style={{ fontSize: 34, color: "#5f6368", marginTop: 40, fontFamily: "monospace" }}>ERR_NAME_NOT_RESOLVED</div>
      <div style={{ marginTop: 70, alignSelf: "flex-end", background: "#1a73e8", color: "#fff", fontSize: 40, padding: "22px 46px", borderRadius: 12, width: "fit-content" }}>Reload</div>
    </AbsoluteFill>
  );
};

// ---------------- v3 designed scenes (ported from newwebai-editor) ----------------

const THEMES: Record<string, { base: string; blobs: [string, number, number, number][] }> = {
  mint: { base: "#dff6ee", blobs: [["#7be0c3", 0.15, 0.2, 0.55], ["#8ec5ff", 0.9, 0.75, 0.6], ["#ffffff", 0.6, 0.45, 0.35]] },
  lavender: { base: "#efe9ff", blobs: [["#c9b6ff", 0.85, 0.2, 0.55], ["#ffc3e6", 0.15, 0.8, 0.6], ["#ffffff", 0.45, 0.5, 0.35]] },
  peach: { base: "#fff0e4", blobs: [["#ffc59a", 0.2, 0.25, 0.55], ["#ffb3c1", 0.85, 0.75, 0.55], ["#ffffff", 0.5, 0.5, 0.35]] },
  sky: { base: "#e6f2ff", blobs: [["#9cc8ff", 0.2, 0.2, 0.55], ["#b7f0ff", 0.85, 0.8, 0.55], ["#ffffff", 0.5, 0.5, 0.35]] },
};

/** Pastel gradient + big title + glass rows that slide in one by one ("فيه كل شي → Menu 3D / Adresse / Photos"). */
const ListScene: React.FC<BrollProps & { duration: number }> = ({ text, items = [], numbered, theme = "mint", accent = "#2F6BFF", duration }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const th = THEMES[theme] ?? THEMES.mint;
  const bg = [`radial-gradient(circle at 50% 50%, rgba(255,255,255,0.5), transparent 60%)`,
    ...th.blobs.map(([c, x, y, r]) => `radial-gradient(circle at ${x * 100}% ${y * 100}%, ${c} 0%, transparent ${r * 100}%)`)].join(",");
  const title = spring({ frame, fps, config: { damping: 14, stiffness: 160 } });
  // rows appear evenly over the first 60 % of the scene
  const step = Math.max(4, Math.floor((duration * fps * 0.6) / Math.max(1, items.length)));
  return (
    <AbsoluteFill style={{ background: `${bg}, ${th.base}` }}>
      <div dir={isAr(text) ? "rtl" : "ltr"} style={{ position: "absolute", top: height * 0.3, width: "100%", textAlign: "center",
        fontFamily: isAr(text) ? FONT_AR : FONT_LAT, fontWeight: 900, fontSize: 92, color: "#14161e",
        transform: `translateY(${(1 - title) * 40}px)`, opacity: title }}>{text}</div>
      {items.map((it, i) => {
        const s = spring({ frame: frame - 6 - i * step, fps, config: { damping: 15, stiffness: 170 } });
        return (
          <div key={i} style={{ position: "absolute", left: (width - 780) / 2, top: height * 0.39 + i * 190, width: 780, height: 150,
            borderRadius: 40, background: "rgba(255,255,255,0.92)", boxShadow: "0 18px 40px rgba(20,30,60,0.18)",
            display: "flex", alignItems: "center", gap: 30, padding: "0 30px", opacity: s, transform: `translateX(${(1 - s) * 120}px) scale(${0.9 + s * 0.1})` }}>
            <div style={{ width: 106, height: 106, borderRadius: numbered ? 53 : 26, background: numbered ? accent : "#f0f2f6",
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: numbered ? 56 : 64, fontWeight: 900, color: "#fff", fontFamily: FONT_LAT }}>
              {numbered ? i + 1 : it.emoji ?? "✔️"}
            </div>
            <div dir="auto" style={{ fontFamily: isAr(it.label) ? FONT_AR : FONT_LAT, fontWeight: 800, fontSize: 54, color: "#16161a" }}>{it.label}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** iOS-notification glass card under the face ("Karim Klifi · CIO", "Nouvelle commande", "Site web prêt"). */
const CardScene: React.FC<BrollProps & { duration: number }> = ({ text, subtitle, emoji = "✨", accent = "#2F6BFF", y = 0.71, duration }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 13, stiffness: 190, mass: 0.7 } });
  const out = interpolate(frame, [duration * fps - 6, duration * fps], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const w = 820;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: (width - w) / 2 - width * 0.03, top: y * height, width: w, height: 180, borderRadius: 46,
        background: "rgba(248,248,250,0.94)", boxShadow: "0 24px 50px rgba(0,0,0,0.35)", display: "flex", alignItems: "center", gap: 30, padding: "0 30px",
        opacity: Math.min(s, out), transform: `translateY(${(1 - s) * 60}px) scale(${0.92 + 0.08 * s})` }}>
        <div style={{ width: 110, height: 110, borderRadius: 28, background: accent, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 66 }}>{emoji}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
          <div dir="auto" style={{ fontFamily: isAr(text) ? FONT_AR : FONT_LAT, fontWeight: 900, fontSize: 46, color: "#16161a", whiteSpace: "nowrap" }}>{text}</div>
          {subtitle ? <div dir="auto" style={{ fontFamily: isAr(subtitle) ? FONT_AR : FONT_LAT, fontWeight: 600, fontSize: 36, color: "#6e7078", whiteSpace: "nowrap" }}>{subtitle}</div> : null}
        </div>
      </div>
    </AbsoluteFill>
  );
};
