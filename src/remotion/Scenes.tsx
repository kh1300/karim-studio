// Scenes from Karim's visual guide (guides/VISUAL_GUIDE.md, 2026-10-14):
//   UiScene       Captions + UI: Karim darkened 40 % + blurred 12 px, glass card at 66 % height, 80 % width, blue glow
//   DevicesScene  full-screen reveal: laptop + phone playing real site recordings, light grid background, push-in
//   ChannelsScene half screen (top 50 %): Instagram bio link → Google Maps card → QR code
//   GlossyIcon    glossy brand-blue 3D icon family (white glyph on a blue glass tile)
//   (2026-10-16, "karim chy") UI kinds search / insta / comment / maps, ChapterScene (1·2·3), LostScene, EndCard.
//   Every business in them is invented and drawn with icons, never photos (Karim: no real names, no resto photos).
import React from "react";
import { AbsoluteFill, OffthreadVideo, Video, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { BrollProps, UiItem } from "../lib/types";
import { FONT_AR, FONT_LAT } from "./fonts";

const BLUE = "#2F6BFF";
const GLOW = "0 0 40px rgba(47,107,255,0.6)";
const isAr = (s: string) => /[؀-ۿ]/.test(s);
const font = (s: string) => (isAr(s) ? FONT_AR : FONT_LAT);

/** Fade/scale in over 8 frames, out over the last 6. */
function useInOut(duration: number) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 170 } });
  const total = Math.round(duration * fps);
  const exit = interpolate(frame, [total - 6, total], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return { frame, fps, enter, exit, k: Math.min(enter, exit) };
}

// ---------------- Captions + UI ----------------

export const UiScene: React.FC<BrollProps & { duration: number }> = (p) => {
  const { frame, fps, enter, exit, k } = useInOut(p.duration);
  const { width, height } = useVideoConfig();
  const w = width * 0.8;
  const items = p.uiItems ?? [];
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Karim stays visible behind: black 40 % + blur 12 px */}
      <AbsoluteFill style={{ background: `rgba(0,0,0,${0.4 * k})`, backdropFilter: `blur(${12 * k}px)`, WebkitBackdropFilter: `blur(${12 * k}px)` }} />
      <div style={{
        position: "absolute", left: (width - w) / 2, width: w, top: height * 0.66, transform: `translateY(-50%) scale(${0.92 + 0.08 * enter})`,
        opacity: exit * enter,
      }}>
        {p.ui === "list" && <UiList items={items} frame={frame} fps={fps} />}
        {p.ui === "notification" && <UiNotifications items={items} frame={frame} fps={fps} />}
        {(p.ui ?? "card") === "card" && <GlassCard emoji={p.emoji ?? "✨"} title={p.text} sub={p.subtitle} big />}
        {p.ui === "search" && <SearchCard query={p.text} items={items} frame={frame} fps={fps} />}
        {p.ui === "insta" && <InstaProfile name={p.text} bio={p.subtitle} frame={frame} fps={fps} />}
        {p.ui === "comment" && <CommentBox word={p.text} frame={frame} fps={fps} duration={p.duration} />}
        {p.ui === "maps" && <MapsCard title={p.text} sub={p.subtitle} w={w} h={w * 0.55} frame={frame} fps={fps} />}
        {p.ui === "whatsapp" && <WhatsAppChat name={p.subtitle ?? "Client"} msg={p.text} frame={frame} fps={fps} duration={p.duration} />}
      </div>
    </AbsoluteFill>
  );
};

const GlassCard: React.FC<{ emoji: string; title: string; sub?: string; big?: boolean; opacity?: number; dy?: number }> = ({ emoji, title, sub, big, opacity = 1, dy = 0 }) => (
  <div style={{
    display: "flex", alignItems: "center", gap: 30, padding: big ? "34px 36px" : "22px 28px", borderRadius: 32,
    background: "rgba(250,250,252,0.95)", boxShadow: `${GLOW}, 0 24px 50px rgba(0,0,0,0.35)`, opacity, transform: `translateY(${dy}px)`,
  }}>
    <GlossyTile glyph={emoji} size={big ? 120 : 92} />
    <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
      <div dir="auto" style={{ fontFamily: font(title), fontWeight: 900, fontSize: big ? 54 : 44, color: "#16161a", lineHeight: 1.15 }}>{title}</div>
      {sub ? <div dir="auto" style={{ fontFamily: font(sub), fontWeight: 600, fontSize: big ? 38 : 32, color: "#6e7078" }}>{sub}</div> : null}
    </div>
  </div>
);

/** Rows appear one by one at their `at` time (seconds from the scene start), newest at the bottom. */
const UiList: React.FC<{ items: UiItem[]; frame: number; fps: number }> = ({ items, frame, fps }) => {
  const shown = items.filter((it) => frame >= Math.round((it.at ?? 0) * fps));
  const visible = shown.slice(-4);                                   // max 4 rows on screen
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {visible.map((it, i) => {
        const s = spring({ frame: frame - Math.round((it.at ?? 0) * fps), fps, config: { damping: 15, stiffness: 190 } });
        return <GlassCard key={it.label + i} emoji={it.emoji ?? "✔️"} title={it.label} sub={it.sub} opacity={s} dy={(1 - s) * 40} />;
      })}
    </div>
  );
};

const UiNotifications: React.FC<{ items: UiItem[]; frame: number; fps: number }> = ({ items, frame, fps }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
    {items.filter((it) => frame >= Math.round((it.at ?? 0) * fps)).map((it, i) => {
      const s = spring({ frame: frame - Math.round((it.at ?? 0) * fps), fps, config: { damping: 14, stiffness: 200 } });
      return (
        <div key={i} style={{
          display: "flex", alignItems: "center", gap: 24, padding: "24px 28px", borderRadius: 34, background: "rgba(245,245,247,0.96)",
          boxShadow: `${GLOW}, 0 20px 44px rgba(0,0,0,0.35)`, opacity: s, transform: `translateY(${(1 - s) * -50}px)`,
        }}>
          <GlossyTile glyph={it.emoji ?? "🔔"} size={88} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontFamily: FONT_LAT, fontSize: 26, color: "#8a8d96", fontWeight: 600 }}>
              <span>NEWWEB AI</span><span>maintenant</span>
            </div>
            <div dir="auto" style={{ fontFamily: font(it.label), fontWeight: 800, fontSize: 42, color: "#16161a" }}>{it.label}</div>
            {it.sub ? <div dir="auto" style={{ fontFamily: font(it.sub), fontSize: 32, color: "#5b5e66" }}>{it.sub}</div> : null}
          </div>
        </div>
      );
    })}
  </div>
);

// ---------------- Glossy blue 3D icon family ----------------

/** White glyph on a glossy blue glass tile: one consistent icon family (brand #2F6BFF). */
export const GlossyTile: React.FC<{ glyph: string; size: number; round?: boolean }> = ({ glyph, size, round }) => (
  <div style={{
    width: size, height: size, borderRadius: round ? size / 2 : size * 0.28, flexShrink: 0, position: "relative",
    background: "radial-gradient(circle at 30% 25%, #8fb2ff 0%, #2F6BFF 45%, #1740b8 100%)",
    boxShadow: `inset 0 ${size * 0.06}px ${size * 0.08}px rgba(255,255,255,0.45), inset 0 -${size * 0.08}px ${size * 0.12}px rgba(0,20,80,0.45), 0 ${size * 0.12}px ${size * 0.25}px rgba(23,64,184,0.45)`,
    display: "flex", alignItems: "center", justifyContent: "center",
  }}>
    <div style={{ position: "absolute", left: "12%", right: "12%", top: "6%", height: "38%", borderRadius: size, background: "linear-gradient(rgba(255,255,255,0.55), rgba(255,255,255,0))" }} />
    <Glyph name={glyph} size={size * 0.56} />
  </div>
);

/** Simple white line icons (so the family stays one colour); falls back to a white-tinted emoji. */
export const Glyph: React.FC<{ name: string; size: number }> = ({ name, size }) => {
  const s = { width: size, height: size, position: "relative" as const };
  const stroke = { fill: "none", stroke: "#fff", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const k = name.toLowerCase();
  if (k === "clients" || k === "👥") return (
    <svg viewBox="0 0 24 24" style={s}><circle cx="9" cy="8" r="3.4" {...stroke} /><path d="M2.8 20c.6-3.6 3.2-5.6 6.2-5.6s5.6 2 6.2 5.6" {...stroke} /><circle cx="17" cy="9" r="2.6" {...stroke} /><path d="M16.5 14.2c2.6.1 4.3 1.9 4.8 4.8" {...stroke} /></svg>);
  if (k === "instagram" || k === "📸") return (
    <svg viewBox="0 0 24 24" style={s}><rect x="3" y="3" width="18" height="18" rx="5" {...stroke} /><circle cx="12" cy="12" r="4" {...stroke} /><circle cx="17.3" cy="6.7" r="1" fill="#fff" /></svg>);
  if (k === "maps" || k === "location" || k === "📍") return (
    <svg viewBox="0 0 24 24" style={s}><path d="M12 21s-6.5-6.1-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.9 12 21 12 21z" {...stroke} /><circle cx="12" cy="9.8" r="2.4" {...stroke} /></svg>);
  if (k === "48h" || k === "⚡") return (
    <svg viewBox="0 0 24 24" style={s}><path d="M13 2 4.5 13.5H12l-1 8.5L19.5 10.5H12z" {...stroke} /></svg>);
  if (k === "website" || k === "🌐") return (
    <svg viewBox="0 0 24 24" style={s}><circle cx="12" cy="12" r="9" {...stroke} /><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" {...stroke} /></svg>);
  if (k === "star" || k === "⭐" || k === "🏆") return (
    <svg viewBox="0 0 24 24" style={s}><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" {...stroke} /></svg>);
  if (k === "bell" || k === "🔔" || k === "notification") return (
    <svg viewBox="0 0 24 24" style={s}><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" {...stroke} /><path d="M10 20.5a2 2 0 0 0 4 0" {...stroke} /></svg>);
  if (k === "money" || k === "💰") return (
    <svg viewBox="0 0 24 24" style={s}><rect x="3" y="6" width="18" height="12" rx="2.5" {...stroke} /><circle cx="12" cy="12" r="2.8" {...stroke} /></svg>);
  if (k === "moneybag" || k === "dt") return (
    <svg viewBox="0 0 24 24" style={s}><path d="M9 3.5h6l-1.6 3.2h-2.8z" {...stroke} /><path d="M10.6 6.7C6.4 8.6 4 12.4 4 15.6 4 19 6.9 21 12 21s8-2 8-5.4c0-3.2-2.4-7-6.6-8.9" {...stroke} /><path d="M13.8 11.6c-.4-.7-1.1-1-1.9-1-1.1 0-1.9.6-1.9 1.4 0 1.9 3.9 1 3.9 3 0 .9-.9 1.5-2 1.5-.9 0-1.7-.4-2.1-1.1M12 9.5v1.1M12 16.5v1.1" {...stroke} /></svg>);
  if (k === "menu" || k === "🍽️" || k === "restaurant") return (
    <svg viewBox="0 0 24 24" style={s}><path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16 21V3c-2.2 1.2-3.5 3.6-3.5 7v3H16" {...stroke} /></svg>);
  if (k === "bag" || k === "produit" || k === "🛍️") return (
    <svg viewBox="0 0 24 24" style={s}><path d="M5 8h14l-1.2 12.5H6.2z" {...stroke} /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" {...stroke} /></svg>);
  if (k === "camera" || k === "photo" || k === "📷") return (
    <svg viewBox="0 0 24 24" style={s}><path d="M4 8h3.2L9 5.5h6L16.8 8H20v11H4z" {...stroke} /><circle cx="12" cy="13.3" r="3.3" {...stroke} /></svg>);
  if (k === "video" || k === "vidéo" || k === "🎬") return (
    <svg viewBox="0 0 24 24" style={s}><rect x="3" y="5" width="18" height="14" rx="3" {...stroke} /><path d="m10 9 5 3-5 3z" fill="#fff" stroke="none" /></svg>);
  if (k === "coffee" || k === "café" || k === "☕") return (
    <svg viewBox="0 0 24 24" style={s}><path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" {...stroke} /><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8 3.5c-.6 1 .6 1.8 0 3M12 3.5c-.6 1 .6 1.8 0 3" {...stroke} /></svg>);
  if (k === "clock" || k === "horaires" || k === "⏰" || k === "⏱️") return (
    <svg viewBox="0 0 24 24" style={s}><circle cx="12" cy="12" r="9" {...stroke} /><path d="M12 7v5l3.2 2" {...stroke} /></svg>);
  if (k === "briefcase" || k === "business" || k === "💼") return (
    <svg viewBox="0 0 24 24" style={s}><rect x="3" y="7" width="18" height="13" rx="2.5" {...stroke} /><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18" {...stroke} /></svg>);
  if (k === "ai" || k === "robot" || k === "🤖") return (
    <svg viewBox="0 0 24 24" style={s}><rect x="4.5" y="7.5" width="15" height="11.5" rx="3.5" {...stroke} /><path d="M12 7.5V4.5M9 13h.01M15 13h.01M9.5 16.2h5M2.5 12v3M21.5 12v3" {...stroke} /><circle cx="12" cy="3.6" r="1" fill="#fff" /></svg>);
  if (k === "chat" || k === "dm" || k === "💬") return (
    <svg viewBox="0 0 24 24" style={s}><path d="M4 5.5h16v10.5H10l-4.5 3.5V16H4z" {...stroke} /><path d="M8 10.5h.01M12 10.5h.01M16 10.5h.01" {...stroke} /></svg>);
  if (k === "code" || k === "💻") return (
    <svg viewBox="0 0 24 24" style={s}><path d="m8.5 7.5-5 4.5 5 4.5M15.5 7.5l5 4.5-5 4.5M13.5 5l-3 14" {...stroke} /></svg>);
  if (k === "gear" || k === "automation" || k === "⚙️") return (
    <svg viewBox="0 0 24 24" style={s}><circle cx="12" cy="12" r="3.2" {...stroke} /><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M5.5 18.5l1.9-1.9M16.6 7.4l1.9-1.9" {...stroke} /></svg>);
  if (k === "search" || k === "google" || k === "🔍") return (
    <svg viewBox="0 0 24 24" style={s}><circle cx="10.5" cy="10.5" r="6.5" {...stroke} /><path d="m15.5 15.5 5 5" {...stroke} /></svg>);
  if (k === "check" || k === "✅") return (
    <svg viewBox="0 0 24 24" style={s}><path d="m4.5 12.5 4.5 4.5 10.5-10.5" {...stroke} /></svg>);
  if (k === "x" || k === "❌") return (
    <svg viewBox="0 0 24 24" style={s}><path d="M6 6l12 12M18 6 6 18" {...stroke} /></svg>);
  if (k === "warning" || k === "⚠️") return (
    <svg viewBox="0 0 24 24" style={s}><path d="M12 3.5 21.5 20h-19z" {...stroke} /><path d="M12 10v4.5M12 17.3h.01" {...stroke} /></svg>);
  if (k === "news" || k === "📰") return (
    <svg viewBox="0 0 24 24" style={s}><rect x="3.5" y="4.5" width="14" height="15" rx="2" {...stroke} /><path d="M17.5 8.5h3V18a1.5 1.5 0 0 1-3 0M7 8.5h7M7 12h7M7 15.5h4" {...stroke} /></svg>);
  if (k === "phone" || k === "mobile" || k === "📱") return (
    <svg viewBox="0 0 24 24" style={s}><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" {...stroke} /><path d="M10.5 18.5h3" {...stroke} /></svg>);
  if (k === "chart" || k === "growth" || k === "📈") return (
    <svg viewBox="0 0 24 24" style={s}><path d="M3.5 20.5h17M5.5 16l4.5-4.5 3.5 3 6-6.5M15 8h4.5v4.5" {...stroke} /></svg>);
  if (k === "lock" || k === "🔒") return (
    <svg viewBox="0 0 24 24" style={s}><rect x="5" y="10.5" width="14" height="10" rx="2.5" {...stroke} /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" {...stroke} /></svg>);
  if (k === "idea" || k === "tip" || k === "💡") return (
    <svg viewBox="0 0 24 24" style={s}><path d="M9 17.5h6M10 20.5h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" {...stroke} /></svg>);
  if (k === "rocket" || k === "🚀") return (
    <svg viewBox="0 0 24 24" style={s}><path d="M12 2.5c3.5 2.5 5 6 4.5 11l-2 3h-5l-2-3c-.5-5 1-8.5 4.5-11z" {...stroke} /><circle cx="12" cy="9.5" r="1.8" {...stroke} /><path d="M7.5 13.5 4.5 16l1 3.5 3-1.5M16.5 13.5l3 2.5-1 3.5-3-1.5M10.5 19.5l1.5 2 1.5-2" {...stroke} /></svg>);
  if (k === "save" || k === "bookmark" || k === "📌") return (
    <svg viewBox="0 0 24 24" style={s}><path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" {...stroke} /></svg>);
  if (k === "cart" || k === "shop" || k === "🛒") return (
    <svg viewBox="0 0 24 24" style={s}><path d="M3 4h2.5l2.2 11h10.6l2-8H7" {...stroke} /><circle cx="9.5" cy="19.5" r="1.4" {...stroke} /><circle cx="17" cy="19.5" r="1.4" {...stroke} /></svg>);
  // any other glyph: the emoji itself (never tinted: a tinted emoji becomes a white square)
  return <div style={{ fontSize: size * 0.85, lineHeight: 1 }}>{name}</div>;
};

// ---------------- Full-screen reveal: laptop + phone ----------------

export const DevicesScene: React.FC<BrollProps & { duration: number; preview?: boolean }> = (p) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const push = interpolate(frame, [0, p.duration * fps], [1, 1.06]);              // camera push 100 → 106 %
  const laptopIn = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });
  const phoneIn = spring({ frame: frame - 4, fps, config: { damping: 14, stiffness: 140 } });
  const chipIn = spring({ frame: frame - 10, fps, config: { damping: 12, stiffness: 200 } });
  const V = p.preview ? Video : OffthreadVideo;
  const lw = width * 0.9, lh = lw * 0.625;
  const pw = width * 0.34, ph = pw * 2.1;
  return (
    <AbsoluteFill style={{ background: "#F7F7F8", overflow: "hidden" }}>
      {/* light background + 40 px grid */}
      <AbsoluteFill style={{ backgroundImage: "linear-gradient(#E6E7EB 1px, transparent 1px), linear-gradient(90deg, #E6E7EB 1px, transparent 1px)", backgroundSize: "40px 40px", opacity: 0.9 }} />
      <AbsoluteFill style={{ background: "radial-gradient(60% 40% at 50% 42%, rgba(47,107,255,0.16), transparent 70%)" }} />
      <AbsoluteFill style={{ transform: `scale(${push})` }}>
        {/* laptop (main object) */}
        <div style={{ position: "absolute", left: (width - lw) / 2, top: height * 0.24, width: lw, transform: `translateY(${(1 - laptopIn) * 80}px)`, opacity: laptopIn }}>
          <div style={{ height: lh, borderRadius: 26, background: "#111", padding: 16, boxShadow: "0 30px 60px rgba(20,30,60,0.25)" }}>
            <div style={{ width: "100%", height: "100%", borderRadius: 12, overflow: "hidden", background: "#000" }}>
              {p.desktopVideo ? <V src={p.desktopVideo} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : null}
            </div>
          </div>
          <div style={{ height: 26, margin: "0 -40px", borderRadius: "0 0 30px 30px", background: "linear-gradient(#d9dbe0, #b9bcc4)", boxShadow: "0 18px 30px rgba(20,30,60,0.2)" }} />
        </div>
        {/* phone (supporting, front right) */}
        <div style={{ position: "absolute", left: width * 0.6, top: height * 0.42, width: pw, height: ph, borderRadius: 54, background: "#0a0a0a", padding: 12,
          boxShadow: `0 40px 70px rgba(20,30,60,0.35), ${GLOW}`, transform: `translateY(${(1 - phoneIn) * 140}px) rotate(${interpolate(phoneIn, [0, 1], [8, 3])}deg)`, opacity: phoneIn }}>
          <div style={{ width: "100%", height: "100%", borderRadius: 44, overflow: "hidden", background: "#000", position: "relative" }}>
            {p.phoneVideo ? <V src={p.phoneVideo} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : null}
            <div style={{ position: "absolute", top: 12, left: "50%", width: 100, height: 28, marginLeft: -50, borderRadius: 14, background: "#000" }} />
          </div>
        </div>
        {/* data chip (supporting, left) */}
        {p.chip ? (
          <div style={{ position: "absolute", left: width * 0.08, top: height * 0.6, display: "flex", alignItems: "center", gap: 16, padding: "18px 28px 18px 18px", borderRadius: 999,
            background: "rgba(15,17,24,0.86)", boxShadow: GLOW, transform: `scale(${chipIn})` }}>
            <GlossyTile glyph={p.chipIcon ?? "48h"} size={70} round />
            <span style={{ fontFamily: FONT_LAT, fontWeight: 900, fontSize: 54, color: "#fff" }}>{p.chip}</span>
          </div>
        ) : null}
        {/* depth bits (blurred, around the outside) */}
        {[[0.08, 0.15, 60], [0.86, 0.18, 44], [0.12, 0.86, 50], [0.9, 0.9, 38]].map(([x, y, s], i) => (
          <div key={i} style={{ position: "absolute", left: x * width, top: y * height, width: s, height: s, borderRadius: s * 0.3, background: BLUE, opacity: 0.6, filter: "blur(7px)",
            transform: `translateY(${Math.sin((frame + i * 20) / 18) * 10}px)` }} />
        ))}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------- Half screen: Instagram link → Google Maps → QR ----------------

export const ChannelsScene: React.FC<BrollProps & { duration: number }> = (p) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const steps = p.steps?.length ? p.steps : [{ kind: "instagram" as const }, { kind: "maps" as const }, { kind: "qr" as const }];
  const per = (p.duration * fps) / steps.length;
  const idx = Math.min(steps.length - 1, Math.floor(frame / per));
  const local = frame - idx * per;
  const s = spring({ frame: local, fps, config: { damping: 15, stiffness: 170 } });
  const push = interpolate(frame, [0, p.duration * fps], [1, 1.06]);
  const st = steps[idx];
  const H = height * 0.4;
  return (
    <AbsoluteFill style={{ background: "#F7F7F8" }}>
      <AbsoluteFill style={{ backgroundImage: "linear-gradient(#E6E7EB 1px, transparent 1px), linear-gradient(90deg, #E6E7EB 1px, transparent 1px)", backgroundSize: "40px 40px" }} />
      {/* step dots */}
      <div style={{ position: "absolute", top: H * 0.2, width: "100%", display: "flex", justifyContent: "center", gap: 14 }}>
        {steps.map((_, i) => <div key={i} style={{ width: i === idx ? 44 : 14, height: 14, borderRadius: 7, background: i <= idx ? BLUE : "#cfd3dc" }} />)}
      </div>
      <AbsoluteFill style={{ transform: `scale(${push * (0.9 + 0.1 * s)})`, opacity: s, alignItems: "center", justifyContent: "center", paddingTop: H * 0.12 }}>
        {st.kind === "instagram" && <div style={{ transform: "scale(1.3)" }}><InstaBio title={st.title} sub={st.sub} w={width * 0.66} /></div>}
        {st.kind === "maps" && <MapsCard title={st.title} sub={st.sub} w={width * 0.74} h={H * 0.62} frame={local} fps={fps} />}
        {st.kind === "qr" && <QrCard title={st.title} size={H * 0.5} />}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const InstaBio: React.FC<{ title?: string; sub?: string; w: number }> = ({ title = "cafe.sousse", sub = "☕ Specialty coffee · Sousse", w }) => (
  <div style={{ width: w, borderRadius: 32, background: "#fff", boxShadow: `0 30px 60px rgba(20,30,60,0.18), ${GLOW}`, padding: 34, fontFamily: FONT_LAT }}>
    <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
      <div style={{ width: 120, height: 120, borderRadius: 60, padding: 5, background: "linear-gradient(45deg,#f9ce34,#ee2a7b,#6228d7)" }}>
        <div style={{ width: "100%", height: "100%", borderRadius: 60, background: "#3b2418", border: "5px solid #fff" }} />
      </div>
      <div style={{ display: "flex", gap: 30, fontSize: 30, color: "#111", textAlign: "center" }}>
        {[["128", "posts"], ["4.2K", "followers"], ["310", "following"]].map(([n, l]) => <div key={l}><b style={{ fontSize: 36 }}>{n}</b><div style={{ color: "#777", fontSize: 24 }}>{l}</div></div>)}
      </div>
    </div>
    <div style={{ marginTop: 22, fontSize: 32, fontWeight: 800, color: "#111" }}>{title}</div>
    <div style={{ fontSize: 28, color: "#444" }}>{sub}</div>
    <div style={{ marginTop: 14, display: "inline-flex", alignItems: "center", gap: 10, padding: "10px 18px", borderRadius: 14, background: "rgba(47,107,255,0.1)", color: BLUE, fontSize: 30, fontWeight: 800 }}>
      🔗 cafe-sousse.newwebai.app
    </div>
  </div>
);

const MapsCard: React.FC<{ title?: string; sub?: string; w: number; h: number; frame: number; fps: number }> = ({ title = "Café Sousse", sub = "★ 4.8 · 213 avis · Ouvert", w, h, frame, fps }) => {
  const drop = spring({ frame: frame - 6, fps, config: { damping: 9, stiffness: 160 } });
  return (
    <div style={{ width: w, borderRadius: 32, overflow: "hidden", background: "#fff", boxShadow: `0 30px 60px rgba(20,30,60,0.18), ${GLOW}`, fontFamily: FONT_LAT }}>
      <div style={{ height: h * 0.6, position: "relative", background: "linear-gradient(135deg,#e8f0e3,#dfe9f5)" }}>
        {/* simple map: roads + water */}
        <div style={{ position: "absolute", inset: 0, backgroundImage: "linear-gradient(90deg, transparent 47%, #fff 47%, #fff 53%, transparent 53%), linear-gradient(0deg, transparent 60%, #fff 60%, #fff 65%, transparent 65%)", opacity: 0.9 }} />
        <div style={{ position: "absolute", right: -40, top: -40, width: 220, height: 220, borderRadius: 110, background: "#b9d7f2" }} />
        <div style={{ position: "absolute", left: "50%", top: "50%", transform: `translate(-50%, ${-100 + drop * 40}%)`, opacity: drop }}>
          <GlossyTile glyph="maps" size={110} round />
        </div>
      </div>
      <div style={{ padding: "22px 30px" }}>
        <div style={{ fontSize: 40, fontWeight: 900, color: "#111" }}>{title}</div>
        <div style={{ fontSize: 30, color: "#5f6368" }}>{sub}</div>
      </div>
    </div>
  );
};

const QrCard: React.FC<{ title?: string; size: number }> = ({ title = "Scan · Menu", size }) => {
  // deterministic QR-like pattern (decorative, not scannable)
  const n = 21, cells: React.ReactNode[] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
    const on = finder ? (x % 6 === 0 || y % 6 === 0 || (x % 7 > 1 && x % 7 < 5 && y % 7 > 1 && y % 7 < 5) || (x > 13 && (x - 14) % 6 === 0)) : ((x * 7 + y * 13 + x * y) % 5 < 2);
    if (on) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#111" />);
  }
  return (
    <div style={{ borderRadius: 32, background: "#fff", padding: 30, boxShadow: `0 30px 60px rgba(20,30,60,0.18), ${GLOW}`, textAlign: "center", fontFamily: FONT_LAT }}>
      <svg viewBox={`0 0 ${n} ${n}`} style={{ width: size, height: size }} shapeRendering="crispEdges">{cells}</svg>
      <div style={{ marginTop: 14, fontSize: 36, fontWeight: 900, color: BLUE }}>{title}</div>
    </div>
  );
};

// ---------------- Half screen in the hook: 3 business types popping in ----------------

/** Light business background, 3 glossy tiles with labels (e.g. Resto · Café · Business), staggered pop-in. */
export const TrioScene: React.FC<BrollProps & { duration: number }> = (p) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const items = p.items?.length ? p.items : [{ emoji: "menu", label: "Resto" }, { emoji: "coffee", label: "Café" }, { emoji: "briefcase", label: "Business" }];
  const push = interpolate(frame, [0, p.duration * fps], [1, 1.06]);
  const H = height * 0.4, tile = width * 0.22;
  const join = p.text ? spring({ frame: frame - Math.round((p.textAt ?? p.duration * 0.7) * fps), fps, config: { damping: 13, stiffness: 180 } }) : 0;
  return (
    <AbsoluteFill style={{ background: "#EEF0F3" }}>
      <AbsoluteFill style={{ backgroundImage: "linear-gradient(#E1E4EA 1px, transparent 1px), linear-gradient(90deg, #E1E4EA 1px, transparent 1px)", backgroundSize: "40px 40px", opacity: 0.8 }} />
      <AbsoluteFill style={{ background: "radial-gradient(55% 45% at 50% 55%, rgba(47,107,255,0.14), transparent 70%)" }} />
      <AbsoluteFill style={{ transform: `scale(${push * (1 - 0.14 * join)}) translateY(${-join * H * 0.12}px)`, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: width * 0.05 * (1 - 0.5 * join), paddingTop: H * 0.1 }}>
        {items.map((it, i) => {
          // each tile pops exactly when its word is said (item.at), else staggered
          const s = spring({ frame: frame - (it.at !== undefined ? Math.round(it.at * fps) : i * 5), fps, config: { damping: 11, stiffness: 190, mass: 0.6 } });
          return (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22, transform: `translateY(${(1 - s) * 60}px) scale(${0.6 + 0.4 * s})`, opacity: s }}>
              <GlossyTile glyph={it.emoji ?? "star"} size={tile} />
              <div style={{ fontFamily: FONT_LAT, fontWeight: 900, fontStyle: "italic", fontSize: 54, color: "#1B1E27", letterSpacing: 0.5 }}>{it.label}</div>
            </div>
          );
        })}
      </AbsoluteFill>
      {p.text ? (
        <div style={{ position: "absolute", top: H * 0.76, width: "100%", display: "flex", justifyContent: "center", opacity: join, transform: `translateY(${(1 - join) * 40}px) scale(${0.8 + 0.2 * join})` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "14px 34px 14px 14px", borderRadius: 999, background: "#fff", boxShadow: `${GLOW}, 0 14px 30px rgba(20,30,60,0.18)` }}>
            <GlossyTile glyph="website" size={76} round />
            <span style={{ fontFamily: FONT_LAT, fontWeight: 900, fontSize: 50, color: "#1B1E27" }}>{p.text}</span>
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

// ---------------- 2026-10-16: UI kinds for "Captions + UI" ----------------

const CARD = { borderRadius: 32, background: "rgba(250,250,252,0.97)", boxShadow: `${GLOW}, 0 24px 50px rgba(0,0,0,0.35)` };
const popAt = (frame: number, fps: number, at: number) => spring({ frame: frame - Math.round(at * fps), fps, config: { damping: 15, stiffness: 190 } });
const typed = (text: string, frame: number, from: number, per = 2) => text.slice(0, Math.max(0, Math.floor((frame - from) / per)));

/** Maps-style search: the query types in, then the results pop (invented names, icons instead of photos). */
const SearchCard: React.FC<{ query: string; items: UiItem[]; frame: number; fps: number }> = ({ query, items, frame, fps }) => {
  const caret = Math.floor(frame / 8) % 2 === 0;
  return (
    <div style={{ ...CARD, padding: 26, fontFamily: FONT_LAT }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22, height: 104, borderRadius: 52, padding: "0 34px", background: "#fff", border: "2px solid #e3e5ea", fontSize: 44, color: "#202124" }}>
        <svg viewBox="0 0 24 24" style={{ width: 44, height: 44 }}><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="#5f6368" strokeWidth="2.4" /><path d="m15.5 15.5 5 5" stroke="#5f6368" strokeWidth="2.4" strokeLinecap="round" /></svg>
        <span>{typed(query, frame, 4)}<span style={{ opacity: caret ? 1 : 0, color: BLUE }}>|</span></span>
      </div>
      {items.map((it, i) => {
        const k = popAt(frame, fps, it.at ?? 0.9 + i * 0.25);
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 20, padding: "8px 8px", opacity: k, transform: `translateY(${(1 - k) * 30}px)` }}>
            <GlossyTile glyph={it.emoji ?? "coffee"} size={96} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 900, fontSize: 42, color: "#16161a" }}>{it.label}</div>
              {it.sub ? <div style={{ fontSize: 32, color: "#5f6368" }}><span style={{ color: "#e7a400" }}>★</span> {it.sub}</div> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** An Instagram profile with posts drawn as icon tiles, and no website link in the bio. */
const InstaProfile: React.FC<{ name: string; bio?: string; frame: number; fps: number }> = ({ name, bio, frame, fps }) => (
  <div style={{ ...CARD, padding: 32, fontFamily: FONT_LAT }}>
    <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
      <div style={{ width: 128, height: 128, borderRadius: 64, padding: 5, background: "linear-gradient(45deg,#f9ce34,#ee2a7b,#6228d7)", flexShrink: 0 }}>
        <div style={{ width: "100%", height: "100%", borderRadius: 64, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}><GlossyTile glyph="coffee" size={92} round /></div>
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 900, fontSize: 44, color: "#111" }}>{name}</div>
        <div style={{ display: "flex", gap: 26, fontSize: 28, color: "#555", marginTop: 6 }}><span><b style={{ color: "#111" }}>412</b> posts</span><span><b style={{ color: "#111" }}>8.1K</b> followers</span></div>
      </div>
    </div>
    {bio ? <div style={{ marginTop: 18, fontSize: 32, color: "#333" }}>{bio}</div> : null}
    <div style={{ marginTop: 10, fontSize: 30, color: "#b0b3ba", fontWeight: 700 }}>🔗 —</div>
    <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
      {["coffee", "menu", "camera"].map((g, i) => {
        const k = popAt(frame, fps, 0.15 + i * 0.12);
        return <div key={g} style={{ flex: 1, height: 190, borderRadius: 18, background: ["#f3e9df", "#e6eef7", "#efe8f7"][i], display: "flex", alignItems: "center", justifyContent: "center", opacity: k, transform: `scale(${0.85 + 0.15 * k})` }}><GlossyTile glyph={g} size={96} /></div>;
      })}
    </div>
  </div>
);

/** Instagram comment box: the word types in, the finger taps "Publier". */
const CommentBox: React.FC<{ word: string; frame: number; fps: number; duration: number }> = ({ word, frame, fps, duration }) => {
  const done = 6 + word.length * 3;
  const tapAt = Math.min(done + 8, Math.round(duration * fps) - 10);
  const tap = interpolate(frame, [tapAt - 8, tapAt, tapAt + 4], [0, 1, 0.85], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const pressed = frame >= tapAt && frame < tapAt + 5;
  const caret = Math.floor(frame / 8) % 2 === 0;
  return (
    <div style={{ ...CARD, padding: 28, fontFamily: FONT_LAT, position: "relative" }}>
      <div style={{ fontWeight: 800, fontSize: 34, color: "#16161a", textAlign: "center", marginBottom: 22 }}>Commentaires</div>
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <div style={{ width: 84, height: 84, borderRadius: 42, background: "linear-gradient(135deg,#8fb2ff,#2F6BFF)", flexShrink: 0 }} />
        <div style={{ flex: 1, height: 96, borderRadius: 48, border: "2px solid #e3e5ea", background: "#fff", display: "flex", alignItems: "center", padding: "0 30px", fontSize: 46, fontWeight: 900, color: "#111" }}>
          {frame < 6 ? <span style={{ color: "#a0a3aa", fontWeight: 500, fontSize: 34 }}>Ajouter un commentaire…</span> : <span>{typed(word, frame, 6, 3)}<span style={{ opacity: caret ? 1 : 0, color: BLUE }}>|</span></span>}
        </div>
        <div style={{ fontWeight: 900, fontSize: 38, color: frame >= done ? BLUE : "#b8c8f5", transform: `scale(${pressed ? 0.9 : 1})` }}>Publier</div>
      </div>
      <div style={{ position: "absolute", right: 40, bottom: -70, fontSize: 90, opacity: tap, transform: `translate(${(1 - tap) * 60}px, ${(1 - tap) * 60}px) scale(${pressed ? 0.88 : 1})` }}>👆</div>
    </div>
  );
};

// ---------------- Chapter circle 1 · 2 · 3 (overlay, between the face and the captions) ----------------

export const ChapterScene: React.FC<BrollProps & { duration: number }> = (p) => {
  const { frame, fps, k } = useInOut(p.duration);
  const { width, height } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 9, stiffness: 220, mass: 0.6 } });
  const ring = interpolate(frame, [0, 14], [0.9, 1.7], { extrapolateRight: "clamp" });
  const size = width * 0.2;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: (width - size) / 2, top: (p.y ?? 0.5) * height - size / 2, width: size, height: size, opacity: k }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: size, border: `6px solid ${BLUE}`, transform: `scale(${ring})`, opacity: interpolate(frame, [0, 14], [0.8, 0], { extrapolateRight: "clamp" }) }} />
        <div style={{ transform: `scale(${pop})`, position: "relative", width: size, height: size, borderRadius: size, boxShadow: GLOW }}>
          <GlossyTile glyph="" size={size} round />
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_LAT, fontWeight: 900, fontSize: size * 0.56, color: "#fff", textShadow: "0 4px 12px rgba(0,20,80,0.45)" }}>{p.text}</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------- Half screen: your site is not found → the click goes to the competitor ----------------

export const LostScene: React.FC<BrollProps & { duration: number }> = (p) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const H = height * 0.4;
  const sw = Math.round((p.textAt ?? p.duration / 2) * fps);
  const a = spring({ frame, fps, config: { damping: 15, stiffness: 170 } });
  const b = spring({ frame: frame - sw, fps, config: { damping: 14, stiffness: 170 } });
  const tap = frame >= sw + 10 && frame < sw + 15;
  const push = interpolate(frame, [0, p.duration * fps], [1, 1.06]);
  const w = width * 0.74;
  return (
    <AbsoluteFill style={{ background: "#F7F7F8" }}>
      <AbsoluteFill style={{ backgroundImage: "linear-gradient(#E6E7EB 1px, transparent 1px), linear-gradient(90deg, #E6E7EB 1px, transparent 1px)", backgroundSize: "40px 40px" }} />
      <AbsoluteFill style={{ height: H, top: 0, transform: `scale(${push})`, alignItems: "center", justifyContent: "center", paddingTop: H * 0.06 }}>
        {/* A: browser, "site introuvable" */}
        <div style={{ position: "absolute", width: w, borderRadius: 30, overflow: "hidden", background: "#fff", boxShadow: "0 30px 60px rgba(20,30,60,0.18)", fontFamily: FONT_LAT,
          opacity: a * (1 - b), transform: `translateX(${-b * width * 0.35}px) scale(${(0.9 + 0.1 * a) * (1 - 0.15 * b)})` }}>
          <div style={{ height: 64, background: "#eceef2", display: "flex", alignItems: "center", gap: 12, padding: "0 22px" }}>
            {["#ff5f57", "#febc2e", "#28c840"].map((c) => <div key={c} style={{ width: 20, height: 20, borderRadius: 10, background: c }} />)}
            <div style={{ flex: 1, marginLeft: 14, height: 38, borderRadius: 19, background: "#fff", fontSize: 24, color: "#888", display: "flex", alignItems: "center", padding: "0 18px" }}>{p.url ?? "ton-cafe.tn"}</div>
          </div>
          <div style={{ padding: "30px 40px 36px" }}>
            <div style={{ fontSize: 80 }}>🙁</div>
            <div style={{ fontSize: 50, fontWeight: 900, color: "#202124", marginTop: 8 }}>{p.text || "Site introuvable"}</div>
            <div style={{ fontSize: 26, color: "#5f6368", marginTop: 10, fontFamily: "monospace" }}>DNS_PROBE_FINISHED_NXDOMAIN</div>
          </div>
        </div>
        {/* B: the competitor's card gets the click */}
        <div style={{ position: "absolute", width: w, opacity: b, transform: `translateX(${(1 - b) * width * 0.4}px)` }}>
          <div style={{ position: "relative", display: "inline-block", marginBottom: 18, padding: "10px 22px", borderRadius: 999, background: "#16161a", color: "#fff", fontFamily: FONT_LAT, fontWeight: 900, fontSize: 30, letterSpacing: 1 }}>CONCURRENT</div>
          <div style={{ ...CARD, display: "flex", alignItems: "center", gap: 26, padding: "30px 32px", transform: `scale(${tap ? 0.96 : 1})`, fontFamily: FONT_LAT }}>
            <GlossyTile glyph="coffee" size={120} />
            <div>
              <div style={{ fontSize: 46, fontWeight: 900, color: "#16161a" }}>{p.subtitle ?? "Café d'en face"}</div>
              <div style={{ fontSize: 32, color: "#5f6368" }}><span style={{ color: "#e7a400" }}>★</span> 4.9 · Ouvert · Site web ✓</div>
            </div>
          </div>
          <div style={{ position: "absolute", right: 30, bottom: -64, fontSize: 84, opacity: interpolate(frame - sw, [2, 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), transform: `scale(${tap ? 0.88 : 1})` }}>👆</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------- 2026-10-26 (C0080 referral reel): chips, money counter, % ring, WhatsApp chat, step circles ----------------

/** Dark + glow background from the visual guide §5: #0B0D12, blue radial 35 % behind the main object, 30 % vignette. */
const DarkGlow: React.FC<{ cy?: number }> = ({ cy = 0.5 }) => (
  <>
    <AbsoluteFill style={{ background: "#0B0D12" }} />
    <AbsoluteFill style={{ background: `radial-gradient(60% 60% at 50% ${cy * 100}%, rgba(47,107,255,0.35), transparent 70%)` }} />
    <AbsoluteFill style={{ background: "radial-gradient(closest-side, transparent 70%, rgba(0,0,0,0.3))" }} />
  </>
);

/** Data chips: pills that pop one by one at their `at` (overlay, at the keyword-line height, never on the face). */
export const ChipsScene: React.FC<BrollProps & { duration: number }> = (p) => {
  const { frame, fps, exit } = useInOut(p.duration);
  const { height } = useVideoConfig();
  const items = p.items ?? [];
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: (p.y ?? 0.75) * height, width: "100%", display: "flex", justifyContent: "center", gap: 22, opacity: exit }}>
        {items.filter((it, i) => frame >= Math.round((it.at ?? i * 0.15) * fps)).map((it, i) => {
          const s = popAt(frame, fps, it.at ?? i * 0.15);
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 30px 14px 14px", borderRadius: 999, background: "rgba(15,17,24,0.72)",
              boxShadow: GLOW, opacity: s, transform: `scale(${0.6 + 0.4 * s})` }}>
              <GlossyTile glyph={it.emoji ?? "moneybag"} size={64} round />
              <span style={{ fontFamily: FONT_LAT, fontWeight: 800, fontSize: 50, color: "#fff", whiteSpace: "nowrap" }}>{it.label}</span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR").replace(/ | /g, " ");

/** Half screen: a glossy money tile + a counter 0 → count that lands at `textAt` (seconds from the scene start). */
export const CounterScene: React.FC<BrollProps & { duration: number }> = (p) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const H = height * 0.4;
  const land = Math.round((p.textAt ?? p.duration * 0.6) * fps);
  const t = interpolate(frame, [4, land], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (x) => 1 - Math.pow(1 - x, 3) });
  const tile = spring({ frame, fps, config: { damping: 11, stiffness: 170, mass: 0.7 } });
  const bump = spring({ frame: frame - land, fps, config: { damping: 8, stiffness: 260, mass: 0.5 } });
  const push = interpolate(frame, [0, p.duration * fps], [1, 1.06]);
  return (
    <AbsoluteFill>
      <DarkGlow cy={0.5} />
      <AbsoluteFill style={{ height: H, transform: `scale(${push})`, alignItems: "center", justifyContent: "center", gap: 26, paddingTop: H * 0.08 }}>
        <div style={{ transform: `scale(${tile}) rotate(${interpolate(tile, [0, 1], [-12, 0])}deg)`, filter: "drop-shadow(0 24px 40px rgba(47,107,255,0.45))" }}>
          <GlossyTile glyph="moneybag" size={width * 0.24} />
        </div>
        <div style={{ fontFamily: FONT_LAT, fontWeight: 900, fontSize: 130, color: "#fff", letterSpacing: -2, textShadow: "0 0 40px rgba(47,107,255,0.8)",
          transform: `scale(${1 + 0.08 * (frame >= land ? 1 - bump : 0) + (frame >= land ? 0.04 : 0)})` }}>
          {fmt((p.count ?? 3000) * t)} <span style={{ color: "#7FA6FF" }}>{p.text || "DT"}</span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Half screen: big "30%" + a progress ring 0 → count %, with a small line under it. */
export const PercentScene: React.FC<BrollProps & { duration: number }> = (p) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const H = height * 0.4, R = width * 0.15, C = 2 * Math.PI * R;          // ring sits under the 1·2·3 step circles (12 %)
  const pct = p.count ?? 30;
  const t = interpolate(frame, [6, 6 + fps * 1.1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (x) => 1 - Math.pow(1 - x, 3) });
  const pop = spring({ frame, fps, config: { damping: 11, stiffness: 180, mass: 0.7 } });
  const sub = spring({ frame: frame - Math.round(fps * 0.6), fps, config: { damping: 14, stiffness: 190 } });
  const push = interpolate(frame, [0, p.duration * fps], [1, 1.06]);
  return (
    <AbsoluteFill>
      <DarkGlow cy={0.45} />
      <AbsoluteFill style={{ height: H, transform: `scale(${push})`, transformOrigin: "50% 60%", alignItems: "center", justifyContent: "flex-start", paddingTop: height * 0.15 }}>
        <div style={{ position: "relative", width: R * 2 + 40, height: R * 2 + 40, transform: `scale(${0.7 + 0.3 * pop})`, opacity: pop }}>
          <svg viewBox={`0 0 ${R * 2 + 40} ${R * 2 + 40}`} style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }}>
            <circle cx={R + 20} cy={R + 20} r={R} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={26} />
            <circle cx={R + 20} cy={R + 20} r={R} fill="none" stroke={BLUE} strokeWidth={26} strokeLinecap="round"
              strokeDasharray={C} strokeDashoffset={C * (1 - (pct / 100) * t)} style={{ filter: "drop-shadow(0 0 18px rgba(47,107,255,0.9))" }} />
          </svg>
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_LAT, fontWeight: 900,
            fontSize: R * 0.82, color: "#fff", textShadow: "0 0 40px rgba(47,107,255,0.9)", flexDirection: "column", lineHeight: 1 }}>
            {p.chip ? <div dir="auto" style={{ fontFamily: font(p.chip), fontSize: R * 0.26, color: "#7FA6FF", marginBottom: R * 0.04 }}>{p.chip}</div> : null}
            {Math.round(pct * t)}%</div>
        </div>
        {p.subtitle ? (
          <div dir="auto" style={{ marginTop: 10, fontFamily: font(p.subtitle), fontWeight: 900, fontSize: 56, color: "#fff", opacity: sub, transform: `translateY(${(1 - sub) * 24}px)` }}>{p.subtitle}</div>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** WhatsApp chat card: the message types in, then it is sent (✓✓ turn blue). Invented contact, no real number. */
const WhatsAppChat: React.FC<{ name: string; msg: string; frame: number; fps: number; duration: number }> = ({ name, msg, frame, fps, duration }) => {
  // typing takes at most half the scene, so the sent bubble stays on screen
  const start = 4, per = Math.min(1.4, Math.max(0.3, (duration * fps * 0.5 - start) / Math.max(1, msg.length)));
  const done = start + msg.length * per;
  const sent = popAt(frame, fps, (done + 4) / fps);
  const read = frame > done + fps * 0.5;
  const caret = Math.floor(frame / 8) % 2 === 0;
  const shown = msg.slice(0, Math.max(0, Math.floor((frame - start) / per)));
  return (
    <div style={{ borderRadius: 32, overflow: "hidden", boxShadow: `${GLOW}, 0 24px 50px rgba(0,0,0,0.35)`, fontFamily: FONT_LAT }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20, padding: "22px 28px", background: "#075E54", color: "#fff" }}>
        <div style={{ width: 76, height: 76, borderRadius: 38, background: "#25D366", display: "flex", alignItems: "center", justifyContent: "center" }}><Glyph name="chat" size={44} /></div>
        <div><div style={{ fontWeight: 800, fontSize: 38 }}>{name}</div><div style={{ fontSize: 26, opacity: 0.8 }}>en ligne</div></div>
      </div>
      <div style={{ background: "#ECE5DD", padding: "34px 28px", minHeight: 210, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 18 }}>
        {frame >= done + 4 ? (
          <div style={{ maxWidth: "88%", background: "#DCF8C6", borderRadius: "26px 26px 6px 26px", padding: "20px 26px", fontSize: 42, color: "#111", boxShadow: "0 3px 8px rgba(0,0,0,0.12)",
            opacity: sent, transform: `translateY(${(1 - sent) * 30}px) scale(${0.9 + 0.1 * sent})` }}>
            {msg}
            <span style={{ marginLeft: 14, fontSize: 28, color: read ? "#34B7F1" : "#8a8d96", fontWeight: 900 }}>✓✓</span>
          </div>
        ) : null}
        <div style={{ alignSelf: "stretch", marginTop: "auto", height: 86, borderRadius: 43, background: "#fff", display: "flex", alignItems: "center", padding: "0 28px", fontSize: 38, color: "#111" }}>
          {frame >= done + 4 ? <span style={{ color: "#a0a3aa", fontSize: 32 }}>Message</span> : <span>{shown}<span style={{ opacity: caret ? 1 : 0, color: "#25D366" }}>|</span></span>}
        </div>
      </div>
    </div>
  );
};

/** Step circles 1 · 2 · 3 (visual guide §8): 72 px glossy circles at 12 % height; the current one fills blue. */
export const StepsScene: React.FC<BrollProps & { duration: number }> = (p) => {
  const { frame, fps, k } = useInOut(p.duration);
  const { height } = useVideoConfig();
  const n = p.count ?? 3, cur = Number(p.text) || 1, size = 72;
  const fill = spring({ frame: frame - 2, fps, config: { damping: 10, stiffness: 220, mass: 0.6 } });
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: (p.y ?? 0.12) * height - size / 2, width: "100%", display: "flex", justifyContent: "center", gap: 24, opacity: k }}>
        {Array.from({ length: n }, (_, i) => {
          const on = i + 1 < cur || (i + 1 === cur);
          const s = i + 1 === cur ? fill : 1;
          return (
            <div key={i} style={{ position: "relative", width: size, height: size, transform: `scale(${i + 1 === cur ? 0.7 + 0.3 * s : 1})` }}>
              {on ? <div style={{ position: "absolute", inset: 0, borderRadius: size, boxShadow: i + 1 === cur ? GLOW : undefined }}><GlossyTile glyph="" size={size} round /></div>
                : <div style={{ position: "absolute", inset: 0, borderRadius: size, background: "rgba(15,17,24,0.55)", border: "3px solid rgba(255,255,255,0.35)" }} />}
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_LAT, fontWeight: 900, fontSize: 38,
                color: "#fff", textShadow: "0 2px 6px rgba(0,20,80,0.5)" }}>{i + 1}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ---------------- End card (blurred last frame + brand) ----------------

export const EndCard: React.FC<BrollProps & { duration: number }> = (p) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const k = spring({ frame, fps, config: { damping: 16, stiffness: 150 } });
  const line = (i: number) => { const s = spring({ frame: frame - 3 - i * 3, fps, config: { damping: 14, stiffness: 190 } }); return { opacity: s, transform: `translateY(${(1 - s) * 30}px)` }; };
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ background: `rgba(6,10,24,${0.62 * k})`, backdropFilter: `blur(${24 * k}px)`, WebkitBackdropFilter: `blur(${24 * k}px)` }} />
      <AbsoluteFill style={{ background: "radial-gradient(50% 30% at 50% 40%, rgba(47,107,255,0.35), transparent 70%)", opacity: k }} />
      <div style={{ position: "absolute", top: height * 0.25, width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 26, fontFamily: FONT_LAT }}>
        <div style={{ ...line(0), fontWeight: 900, fontSize: 120, color: "#fff", letterSpacing: -2 }}>NewWeb <span style={{ color: "#7FA6FF", textShadow: "0 0 30px rgba(47,107,255,0.9)" }}>AI</span></div>
        <div style={{ ...line(1), display: "flex", alignItems: "center", gap: 16, fontWeight: 800, fontSize: 56, color: "#fff" }}><GlossyTile glyph="website" size={70} round />{p.url ?? "newwebai.app"}</div>
        {p.handle ? <div style={{ ...line(2), display: "flex", alignItems: "center", gap: 16, fontWeight: 800, fontSize: 52, color: "#fff" }}><GlossyTile glyph="instagram" size={66} round />{p.handle}</div> : null}
        <div style={{ ...line(3), marginTop: 16, padding: "20px 46px", borderRadius: 999, background: BLUE, boxShadow: GLOW, fontWeight: 900, fontSize: 62, color: "#fff" }}>{p.cta ?? "Comment SITE 👇"}</div>
      </div>
    </AbsoluteFill>
  );
};
