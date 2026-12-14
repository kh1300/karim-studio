// Style 3 - voice layout (Karim 2026-11-02, voice-only reels for @klifi.karim, inspired by the format of
// @mrcreates.ai - the format only, never his content). Two looks:
//  - "headline" (default, like his Oct 28+ reels): header line + chapter tabs, a 2-line headline (bold + blue italic
//    serif) per beat, one clean UI scene, the spoken caption small at the bottom, Karim's cartoon avatar in the corner
//    (mouth moves with his voice, blinks), big in the middle when there is no scene (hook, CTA). Scenes can go dark.
//  - "rail" (like the EDITOR reel): kinetic caption on top + a progress rail with Karim's avatar and the chapter chip.
import React from "react";
import { AbsoluteFill, Img, interpolate, Sequence, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { BrollProps, CaptionProps, Item, Project, UiItem } from "../lib/types";
import { FONT_AR, FONT_SANS, FONT_SERIF } from "./fonts";
import { KarimAvatar } from "./KarimAvatar";

export const VOICE = {
  caption: 0.105,                 // rail mode: caption centre (fraction of the height)
  rail: 0.058,                    // rail mode: x of the progress rail
  chip: 0.205,                    // rail mode: y of the avatar + chapter chip
  area: { top: 0.27, bottom: 0.82, left: 0.12, right: 0.94 },   // rail mode scene area
  // headline mode
  label: 0.04, tabs: 0.066, headline: 0.15, bottom: 0.785,
  hArea: { top: 0.255, bottom: 0.735, left: 0.08, right: 0.92 },
  avatar: { x: 0.15, y: 0.705, size: 150 },                      // left side: clear of Instagram's buttons on the right
};
export const LIGHT = { dark: false, bg: "#FAFAFB", grid: "#ECEEF3", ink: "#0E1116", grey: "#9AA0AA", blue: "#2F6BFF", soft: "#E8EEFF", line: "#E3E6EC", card: "#FFFFFF", green: "#18A957", red: "#E5484D", shadow: "0 24px 60px rgba(20,30,60,0.10), 0 2px 6px rgba(20,30,60,0.05)" };
export const DARK = { dark: true, bg: "#0E1015", grid: "#191C23", ink: "#F4F6FA", grey: "#7C828E", blue: "#5B8CFF", soft: "#1B2540", line: "#2A2E37", card: "#161920", green: "#2FC46E", red: "#FF6369", shadow: "0 24px 60px rgba(0,0,0,0.5)" };
export type Pal = typeof LIGHT;
export const C = LIGHT;
const PalCtx = React.createContext<Pal>(LIGHT);
const usePal = () => React.useContext(PalCtx);
export const VoicePal: React.FC<{ dark?: boolean; children: React.ReactNode }> = ({ dark, children }) => <PalCtx.Provider value={dark ? DARK : LIGHT}>{children}</PalCtx.Provider>;
const cardOf = (P: Pal): React.CSSProperties => ({ background: P.card, borderRadius: 30, border: `1.5px solid ${P.line}`, boxShadow: P.shadow });
const isAr = (s: string) => /[؀-ۿ]/.test(s);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;


/** In an Arabic (RTL) line, consecutive Latin words must stay one LTR run ("les clients", not "clients les"):
 *  returns groups of word indexes (one group per Arabic word, one per Latin run). */
const latinRuns = (texts: string[], rtl: boolean): number[][] => {
  const out: number[][] = [];
  texts.forEach((w, i) => {
    const last = out[out.length - 1];
    if (rtl && !isAr(w) && last && !isAr(texts[last[last.length - 1]])) last.push(i); else out.push([i]);
  });
  return out;
};

const CONTENT = (t: string) => /^v(title|card|list|tree|network|code|steps|tiles|profile|level|progress|switch|stamp|drop|voice|shot|show|page)$/.test(t);
/** A scene with theme "dark" turns the whole stage dark while it is on. */
export const isDarkAt = (project: Project, t: number) =>
  project.tracks.broll.some((b) => CONTENT(b.props.type) && b.props.theme === "dark" && t >= b.start && t < b.end);

/** Grid stage (light or dark) with a soft blue glow at the bottom. */
export const VoiceStage: React.FC<{ dark?: boolean }> = ({ dark }) => {
  const P = dark ? DARK : LIGHT;
  return (
    <AbsoluteFill style={{ background: P.bg }}>
      <AbsoluteFill style={{ backgroundImage: `linear-gradient(${P.grid} 1.5px, transparent 1.5px), linear-gradient(90deg, ${P.grid} 1.5px, transparent 1.5px)`, backgroundSize: "54px 54px" }} />
      <AbsoluteFill style={{ background: `radial-gradient(80% 30% at 50% 108%, rgba(47,107,255,${dark ? 0.28 : 0.16}), transparent 70%)` }} />
    </AbsoluteFill>
  );
};

/** Voice loudness 0..1 at output time t (waveform.json: 50 values per SOURCE second) - opens the avatar's mouth. */
export const voiceLevel = (project: Project, env: number[] | undefined, t: number) => {
  if (!env?.length) return 0;
  const clip = project.tracks.video.find((c) => t >= c.start && t < c.end);
  if (!clip) return 0;
  const k = Math.floor((clip.props.in + (t - clip.start)) * 50);
  const v = ((env[k] ?? 0) + (env[k - 1] ?? 0) + (env[k + 1] ?? 0)) / 3;
  return Math.min(1, v / 0.3);
};

/** 0 = a scene is on (avatar small in the corner), 1 = no scene (avatar big in the middle: hook, CTA, punchlines). */
const heroAt = (project: Project, t: number, total: number) => {
  const sc = project.tracks.broll.filter((b) => CONTENT(b.props.type)).map((b) => [b.start, b.end] as [number, number]).sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const [a, b] of sc) { const m = merged[merged.length - 1]; if (m && a <= m[1] + 0.15) m[1] = Math.max(m[1], b); else merged.push([a, b]); }
  if (merged.some(([a, b]) => t >= a && t < b)) return 0;
  const prevEnd = Math.max(0, ...merged.filter(([, b]) => b <= t).map(([, b]) => b));
  const nextStart = Math.min(total, ...merged.filter(([a]) => a > t).map(([a]) => a));
  const r = 0.22;
  const kIn = prevEnd > 0 ? Math.min(1, (t - prevEnd) / r) : 1, kOut = nextStart < total ? Math.min(1, (nextStart - t) / r) : 1;
  const k = Math.max(0, Math.min(kIn, kOut));
  return k * k * (3 - 2 * k);
};

/** Headline mode: where the small avatar docks while a scene is on (x, y = centre as a fraction of the frame, s = size). */
const DOCKS: Record<string, { x: number; y: number; s: number }> = {
  corner: { x: VOICE.avatar.x, y: VOICE.avatar.y, s: VOICE.avatar.size },
  top: { x: 0.5, y: 0.272, s: 132 },
  bottom: { x: 0.5, y: 0.712, s: 140 },
};
/** Everything around the scenes: rail (rail mode) or header + chapter tabs + the avatar (headline mode). */
export const VoiceChrome: React.FC<{ project: Project; duration: number; voiceEnv?: number[]; dark?: boolean }> = ({ project, duration, voiceEnv, dark }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const P = dark ? DARK : LIGHT;
  if (project.voiceMode === "rail") return <VoiceRail project={project} duration={duration} />;
  const chapters = project.tracks.broll.filter((b) => b.props.type === "vchapter").sort((a, b) => a.start - b.start);
  const idx = chapters.reduce((k, c, i) => (t >= c.start ? i : k), -1);
  const hero = heroAt(project, t, duration);
  const mouth = voiceLevel(project, voiceEnv, t);
  const blink = frame % 113 < 3;
  const starts = project.tracks.broll.filter((b) => CONTENT(b.props.type)).map((b) => b.start).filter((s) => s <= t).sort((a, b) => b - a);
  const q = starts.length ? Math.min(1, (t - starts[0]) / 0.35) : 1;
  const bounce = Math.sin(q * Math.PI) * (1 - q);
  // where the small avatar sits while a scene is on (scene prop dock: corner / top / bottom); it glides between docks
  const scs = project.tracks.broll.filter((b) => CONTENT(b.props.type)).sort((a, b) => a.start - b.start);
  const curI = scs.findIndex((b) => t >= b.start && t < b.end);
  const near = curI >= 0 ? curI : (() => { let k = -1, d = 1e9; scs.forEach((b, i) => { const dd = Math.min(Math.abs(t - b.start), Math.abs(t - b.end)); if (dd < d) { d = dd; k = i; } }); return k; })();
  const dockOf = (i: number) => DOCKS[(i >= 0 && scs[i].props.dock) || "corner"];
  let D = dockOf(near);
  if (curI > 0 && scs[curI - 1].end >= scs[curI].start - 0.15) {
    const from = dockOf(curI - 1), e = 1 - Math.pow(1 - Math.min(1, (t - scs[curI].start) / 0.3), 3);
    D = { x: from.x + (D.x - from.x) * e, y: from.y + (D.y - from.y) * e, s: from.s + (D.s - from.s) * e };
  }
  const size = D.s + (380 - D.s) * hero;
  const cx = width * (D.x + (0.5 - D.x) * hero), cy = height * (D.y + (0.46 - D.y) * hero) - bounce * 26 + Math.sin(frame / 22) * 4;
  const pad = width * 0.06;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* header: series label + handle, then the chapter tabs */}
      <div style={{ position: "absolute", left: pad, right: pad, top: height * VOICE.label - 14, display: "flex", justifyContent: "space-between", fontFamily: FONT_SANS, fontWeight: 700, fontSize: 21, letterSpacing: 2.2, color: P.grey, textTransform: "uppercase" }}>
        <span>{project.series ?? "KARIM / AI WORKFLOWS"}</span><span style={{ letterSpacing: 0.5, textTransform: "none" }}>{project.igHandle ?? "@klifi.karim"}</span>
      </div>
      <div style={{ position: "absolute", left: pad, right: pad, top: height * VOICE.label + 18, height: 1.5, background: P.line }} />
      {chapters.length ? (
        <div style={{ position: "absolute", left: pad, right: pad, top: height * VOICE.tabs, display: "flex", gap: 14 }}>
          {chapters.map((c, i) => {
            const on = i === idx, past = i < idx;
            const fill = on ? interpolate(t, [c.start, c.end], [0, 1], clamp) : past ? 1 : 0;
            return (
              <div key={c.id} style={{ flex: 1, minWidth: 0 }}>
                <div style={{ height: 5, borderRadius: 3, background: P.line, overflow: "hidden" }}><div style={{ width: `${fill * 100}%`, height: "100%", background: P.blue, opacity: on ? 1 : 0.55 }} /></div>
                <div dir={isAr(c.props.text) ? "rtl" : "ltr"} style={{ marginTop: 8, fontFamily: isAr(c.props.text) ? FONT_AR : FONT_SANS, fontWeight: 700, fontSize: 20, color: on ? P.blue : P.grey, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", letterSpacing: 0.6 }}>
                  {String(i + 1).padStart(2, "0")} {c.props.text}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
      {/* Karim's cartoon avatar: talks with his voice, blinks, bounces when a new scene comes in */}
      <div style={{ position: "absolute", left: cx - size / 2, top: cy - size * 0.55, width: size, filter: `drop-shadow(0 ${10 + 10 * hero}px ${18 + 12 * hero}px rgba(20,30,60,${dark ? 0.5 : 0.18}))` }}>
        <div style={{ width: size, height: size * 1.1, borderRadius: size, overflow: "hidden", background: P.card, border: `${3 + hero * 2}px solid ${hero > 0.5 ? P.card : P.line}`, display: "flex", justifyContent: "center", paddingTop: size * 0.05 }}>
          <KarimAvatar size={size * 0.94} mouth={mouth} blink={blink} bg={P.card} ink={dark ? "#F4F6FA" : "#0E1116"} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Rail mode: grey line, blue progress, Karim's avatar + the current chapter chip. */
export const VoiceRail: React.FC<{ project: Project; duration: number }> = ({ project, duration }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const chapters = project.tracks.broll.filter((b) => b.props.type === "vchapter").sort((a, b) => a.start - b.start);
  const idx = chapters.reduce((k, c, i) => (t >= c.start ? i : k), -1);
  const ch = idx >= 0 ? chapters[idx] : null;
  const x = width * VOICE.rail, y = height * VOICE.chip, r = 34;
  const progress = Math.min(1, t / Math.max(0.1, duration));
  const pop = ch ? spring({ frame: frame - Math.round(ch.start * fps), fps, config: { damping: 13, stiffness: 200, mass: 0.6 } }) : 0;
  const ring = ch ? interpolate(frame - Math.round(ch.start * fps), [0, 14], [0, 1], clamp) : 1;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: x - 3, top: 0, width: 6, height, background: C.line, borderRadius: 3 }} />
      <div style={{ position: "absolute", left: x - 3, top: 0, width: 6, height: height * progress, background: C.blue, borderRadius: 3, boxShadow: "0 0 18px rgba(47,107,255,0.45)" }} />
      {ring < 1 ? <div style={{ position: "absolute", left: x - r * (1 + ring), top: y - r * (1 + ring), width: 2 * r * (1 + ring), height: 2 * r * (1 + ring), borderRadius: "50%", border: `3px solid ${C.blue}`, opacity: 1 - ring }} /> : null}
      <div style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", overflow: "hidden", background: "#fff", border: `4px solid #fff`, boxShadow: `0 0 0 3px ${C.blue}, 0 8px 20px rgba(20,30,60,0.2)`, display: "flex", justifyContent: "center" }}>
        {project.avatar && project.avatar !== "cartoon" ? <Img src={project.avatar} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 30%" }} /> : <KarimAvatar size={2 * r * 0.95} blink={frame % 113 < 3} />}
      </div>
      {ch ? (
        <div style={{ position: "absolute", left: x + r + 14, top: y - 24, height: 48, display: "flex", alignItems: "center", gap: 10, padding: "0 20px 0 8px", borderRadius: 24, background: C.blue, color: "#fff",
          fontFamily: isAr(ch.props.text) ? FONT_AR : FONT_SANS, fontWeight: 700, fontSize: 25, transform: `translateX(${(1 - pop) * -30}px)`, opacity: pop, boxShadow: "0 8px 22px rgba(47,107,255,0.35)" }}>
          <span style={{ background: "rgba(255,255,255,0.22)", borderRadius: 16, padding: "2px 10px", fontFamily: FONT_SANS, fontSize: 21 }}>{String(idx + 1).padStart(2, "0")}</span>
          <span dir={isAr(ch.props.text) ? "rtl" : "ltr"}>{ch.props.text}</span>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** Kinetic caption: the words of the phrase appear as they are said (blur → sharp), earlier words go grey, the
 *  `hl` words sit in a light-blue box (Latin in the italic serif). */
export const VoiceCaption: React.FC<{ item: Item<CaptionProps>; mode?: "headline" | "rail"; dark?: boolean; pill?: boolean }> = ({ item, mode = "headline", dark, pill }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = item.start + frame / fps;
  if (mode === "headline") return <BottomCaption item={item} t={t} dark={dark} pill={pill} />;
  const words = item.props.words.length ? item.props.words : [{ text: item.props.text, start: item.start, end: item.end }];
  const ar = isAr(item.props.text);
  const size = (item.props.size ?? 60) * (width / 1080);
  const hl = new Set(item.props.hl ?? []);
  const lastSaid = words.reduce((k, w, i) => (t >= w.start - 0.02 ? i : k), 0);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div dir={ar ? "rtl" : "ltr"} style={{ position: "absolute", left: width * 0.11, right: width * 0.05, top: height * (item.props.y ?? VOICE.caption) - size * 0.75,
        display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "baseline", columnGap: size * 0.26, rowGap: size * 0.1, textAlign: "center" }}>
        {words.map((w, i) => {
          const local = (t - w.start) * fps;
          const k = interpolate(local, [-1, 5], [0, 1], clamp);
          if (k <= 0) return null;
          const isHl = hl.has(i), wAr = isAr(w.text);
          const recent = i >= lastSaid - 1;
          const style: React.CSSProperties = {
            display: "inline-block", opacity: k, filter: k < 1 ? `blur(${(1 - k) * 8}px)` : undefined, transform: `translateY(${(1 - k) * 10}px)`,
            fontFamily: wAr ? FONT_AR : FONT_SANS, fontWeight: wAr ? 800 : 600, fontSize: size, lineHeight: 1.25, color: recent ? C.ink : C.grey, unicodeBidi: "isolate",
          };
          if (isHl) {
            const boxIn = interpolate(local, [0, 6], [0, 1], clamp);
            Object.assign(style, {
              color: wAr ? C.blue : "#1C3FAA", fontFamily: wAr ? FONT_AR : FONT_SERIF, fontStyle: wAr ? undefined : "italic", fontWeight: wAr ? 900 : 400,
              fontSize: wAr ? size : size * 1.12, background: `rgba(232,238,255,${boxIn})`, border: `2px solid rgba(47,107,255,${0.45 * boxIn})`, borderRadius: 8, padding: `0 ${size * 0.14}px`,
            });
          }
          return <span key={i} dir={wAr ? "rtl" : "ltr"} style={style}>{w.text}</span>;
        })}
      </div>
    </AbsoluteFill>
  );
};


/** Headline mode: the spoken words, small, at the bottom; they appear as said, keywords (hl) and the word being said
 *  in blue. */
const BottomCaption: React.FC<{ item: Item<CaptionProps>; t: number; dark?: boolean; pill?: boolean }> = ({ item, t, dark, pill }) => {
  const { fps, width, height } = useVideoConfig();
  const P = dark ? DARK : LIGHT;
  const words = item.props.words.length ? item.props.words : [{ text: item.props.text, start: item.start, end: item.end }];
  const ar = isAr(item.props.text);
  const size = (item.props.size ?? 40) * (width / 1080);
  const hl = new Set(item.props.hl ?? []);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: width * 0.08, right: width * 0.08, top: height * (item.props.y ?? VOICE.bottom) - size * (pill ? 0.95 : 0.7), display: "flex", justifyContent: "center" }}>
      {/* pill (style 2): a frosted white backing so the line reads over his video too */}
      <div dir={ar ? "rtl" : "ltr"} style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "baseline", columnGap: size * 0.28, rowGap: 2, textAlign: "center",
        ...(pill ? { background: dark ? "rgba(22,25,32,0.82)" : "rgba(255,255,255,0.86)", borderRadius: size * 0.6, padding: `${size * 0.16}px ${size * 0.5}px`, boxShadow: "0 10px 30px rgba(20,30,60,0.15)" } : {}) }}>
        {latinRuns(words.map((w) => w.text), ar).map((g, gi) => {
          const ws = g.map((i) => words[i]);
          const k = interpolate((t - ws[0].start) * fps, [-1, 4], [0, 1], clamp);
          if (k <= 0) return null;
          const wAr = isAr(ws[0].text);
          const now = ws.some((w) => t >= w.start && t < w.end + 0.08);
          return <span key={gi} dir={wAr ? "rtl" : "ltr"} style={{ display: "inline-block", opacity: k, transform: `translateY(${(1 - k) * 8}px)`, unicodeBidi: "isolate",
            fontFamily: wAr ? FONT_AR : FONT_SANS, fontWeight: wAr ? 800 : 600, fontSize: size, lineHeight: 1.3, color: g.some((i) => hl.has(i)) || now ? P.blue : P.ink }}>{ws.map((w) => w.text).join(" ")}</span>;
        })}
      </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- scenes ---------- */

type SceneP = BrollProps & { duration: number };
const useEnter = (duration: number, instant?: boolean) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = instant ? 1 : spring({ frame, fps, config: { damping: 16, stiffness: 260, mass: 0.7 } });
  const end = Math.round(duration * fps);
  const exit = interpolate(frame, [end - 6, end], [1, 0], clamp);
  return { frame, fps, enter, exit, t: frame / fps };
};
const appear = (t: number, at = 0, fps = 30) => spring({ frame: Math.round((t - at) * fps), fps, config: { damping: 15, stiffness: 280, mass: 0.55 } });   // 10 Dec: snappier (Karim: "more fast animation")

/** Scene wrapper: centred in the scene area, scales in, fades out, slow push-in. */
const AreaCtx = React.createContext(VOICE.area);
const Area: React.FC<{ duration: number; children: React.ReactNode; top?: number; instant?: boolean }> = ({ duration, children, top, instant }) => {
  const { enter, exit, frame } = useEnter(duration, instant);
  const { width, height, fps } = useVideoConfig();
  const a = React.useContext(AreaCtx);
  const push = interpolate(frame, [0, Math.max(1, duration * fps)], [1, 1.04], clamp);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: exit }}>
      <div style={{ position: "absolute", left: width * a.left, width: width * (a.right - a.left), top: height * (top ?? a.top), height: height * (a.bottom - (top ?? a.top)),
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", transform: `scale(${(0.9 + 0.1 * enter) * push})`, opacity: enter }}>
        {children}
      </div>
    </AbsoluteFill>
  );
};

/** Icon: an emoji, or an image URL (logo / screenshot). */
const Glyph: React.FC<{ g?: string; size: number; tile?: boolean }> = ({ g, size, tile = true }) => {
  const C = usePal();
  const inner = g && /^(https?:|\/|data:)/.test(g)
    ? <Img src={g} style={{ width: size * 0.62, height: size * 0.62, objectFit: "contain" }} />
    : <span style={{ fontSize: size * 0.5, lineHeight: 1 }}>{g ?? "✦"}</span>;
  if (!tile) return inner;
  return <div style={{ width: size, height: size, borderRadius: size * 0.26, background: C.card, border: `1.5px solid ${C.line}`, boxShadow: "0 10px 24px rgba(20,30,60,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>{inner}</div>;
};

/** Inline icon: an emoji, or an image URL (a real logo) drawn at the same size. */
const Em: React.FC<{ g: string; size: number }> = ({ g, size }) => /^(https?:|\/|data:)/.test(g)
  ? <Img src={g} style={{ width: size, height: size, objectFit: "contain", flexShrink: 0 }} />
  : <span style={{ fontSize: size, lineHeight: 1 }}>{g}</span>;

/** Mixed-script text: Arabic in Cairo, Latin in Inter; `*word*` = blue italic serif accent. */
const Rich: React.FC<{ text: string; size: number; weight?: number; color?: string; accent?: string }> = ({ text, size, weight = 800, color: color0, accent: accent0 }) => {
  const P = usePal(); const color = color0 ?? P.ink, accent = accent0 ?? P.blue;
  // one span per word (spaces stay OUTSIDE the isolated spans, or the bidi order of "3 ملايين" / "حتى 30%" breaks)
  const words = text.split(/(\*[^*]+\*)/).filter(Boolean).flatMap((p) => {
    const acc = p.startsWith("*") && p.endsWith("*") && p.length > 2;
    return (acc ? p.slice(1, -1) : p).split(/\s+/).filter(Boolean).map((w) => ({ w, acc }));
  });
  const rtl = isAr(text);
  const runs = latinRuns(words.map((x) => x.w), rtl).flatMap((g) => {   // split a run where the accent changes
    const parts: number[][] = [];
    g.forEach((i) => { const l = parts[parts.length - 1]; if (l && words[l[0]].acc === words[i].acc) l.push(i); else parts.push([i]); });
    return parts;
  }).map((g) => ({ w: g.map((i) => words[i].w).join(" "), acc: words[g[0]].acc }));
  return (
    <div dir={rtl ? "rtl" : "ltr"} style={{ fontSize: size, lineHeight: 1.15, color, textAlign: "center" }}>
      {runs.map(({ w, acc }, i) => {
        const ar = isAr(w);
        return (
          <React.Fragment key={i}>
            {i ? " " : null}
            <span dir={ar ? "rtl" : "ltr"} style={{ fontFamily: acc && !ar ? FONT_SERIF : ar ? FONT_AR : FONT_SANS, fontStyle: acc && !ar ? "italic" : undefined, fontWeight: acc && !ar ? 400 : ar ? 900 : weight,
              color: acc ? accent : color, fontSize: acc && !ar ? size * 1.1 : size, unicodeBidi: "isolate" }}>{w}</span>
          </React.Fragment>
        );
      })}
    </div>
  );
};

/** vtitle: big title (text) + italic serif second line (subtitle), e.g. "3 missing" / "layers." */
export const VTitle: React.FC<SceneP> = (p) => {
  const C = usePal(); const CARD = cardOf(C);
  const { t, fps } = useEnter(p.duration);
  const { width } = useVideoConfig();
  const k2 = p.instant ? 1 : appear(t, p.textAt ?? 0.25, fps);
  return (
    <Area duration={p.duration} instant={p.instant}>
      {p.count !== undefined ? (
        <div dir="ltr" style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: width * (String(p.count).length > 3 ? 0.22 : 0.3), lineHeight: 1, color: C.blue, letterSpacing: -6, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
          {Math.round(p.count * interpolate(t, [0.1, 0.8], [0, 1], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 3) })).toLocaleString("en-US")}<span style={{ fontSize: "0.55em", letterSpacing: 0 }}>{p.chip ?? ""}</span>
        </div>
      ) : null}
      <Rich text={p.text} size={width * (p.count !== undefined ? 0.06 : 0.105)} />
      {p.subtitle ? <div style={{ marginTop: 10, opacity: k2, transform: `translateY(${(1 - k2) * 20}px)` }}><Rich text={`*${p.subtitle}*`} size={width * 0.1} /></div> : null}
      {p.uiItems?.length ? (
        <div style={{ marginTop: 50, display: "flex", gap: 22, flexWrap: "wrap", justifyContent: "center" }}>
          {p.uiItems.map((it, i) => { const k = appear(t, it.at ?? 0.4 + i * 0.25, fps); return (
            <div key={i} style={{ ...CARD, borderRadius: 999, padding: "14px 28px", display: "flex", alignItems: "center", gap: 12, opacity: k, transform: `scale(${0.7 + 0.3 * k})` }}>
              {it.emoji ? <Em g={it.emoji} size={38} /> : null}<span style={{ fontFamily: isAr(it.label) ? FONT_AR : FONT_SANS, fontWeight: 700, fontSize: 32, color: C.ink }}>{it.label}</span>
            </div>); })}
        </div>
      ) : null}
    </Area>
  );
};

/** vcard: an app / tool card: icon, name, sub, and a button (cta) that gets clicked at textAt. */
export const VCard: React.FC<SceneP> = (p) => {
  const C = usePal(); const CARD = cardOf(C);
  const { t, fps } = useEnter(p.duration);
  const { width } = useVideoConfig();
  const at = p.textAt ?? Math.min(1.2, p.duration * 0.5);
  const click = interpolate(t, [at - 0.15, at, at + 0.25], [1, 0.9, 1], clamp);
  const done = t >= at;
  const ring = interpolate(t, [at, at + 0.5], [0, 1], clamp);
  const w = width * 0.74;
  return (
    <Area duration={p.duration} instant={p.instant}>
      <div style={{ ...CARD, width: w, padding: 40, display: "flex", alignItems: "center", gap: 34 }}>
        <Glyph g={p.emoji} size={150} />
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6 }}>
          <div style={{ fontFamily: isAr(p.text) ? FONT_AR : FONT_SANS, fontWeight: 800, fontSize: 52, color: C.ink }}>{p.text}</div>
          {p.subtitle ? <div style={{ fontFamily: isAr(p.subtitle) ? FONT_AR : FONT_SANS, fontWeight: 500, fontSize: 28, color: C.grey }}>{p.subtitle}</div> : null}
          {p.cta ? (
            <div style={{ position: "relative", marginTop: 14 }}>
              <div style={{ transform: `scale(${click})`, background: done ? C.blue : C.soft, color: done ? "#fff" : C.blue, borderRadius: 999, padding: "12px 38px", fontFamily: FONT_SANS, fontWeight: 800, fontSize: 28, letterSpacing: 1 }}>
                {done ? (p.chip ?? p.cta) : p.cta}
              </div>
              {ring > 0 && ring < 1 ? <div style={{ position: "absolute", left: "50%", top: "50%", width: 160 * ring + 40, height: 160 * ring + 40, marginLeft: -(80 * ring + 20), marginTop: -(80 * ring + 20), borderRadius: "50%", border: `3px solid ${C.blue}`, opacity: 1 - ring }} /> : null}
            </div>
          ) : null}
        </div>
      </div>
      {p.uiItems?.length ? (
        <div style={{ marginTop: 34, display: "flex", gap: 16 }}>
          {p.uiItems.map((it, i) => { const on = t >= (it.at ?? 99); return (
            <div key={i} style={{ padding: "12px 30px", borderRadius: 999, border: `2px solid ${on ? C.blue : C.line}`, background: on ? "#fff" : "transparent", color: on ? C.blue : C.grey, fontFamily: isAr(it.label) ? FONT_AR : FONT_SANS, fontWeight: 700, fontSize: 28 }}>{it.label}</div>); })}
        </div>
      ) : null}
    </Area>
  );
};

/** vlist: a checklist card (title = text); each row ticks at its time. theme "strike" = the old way, crossed out. */
export const VList: React.FC<SceneP> = (p) => {
  const C = usePal(); const CARD = cardOf(C);
  const { t, fps } = useEnter(p.duration);
  const { width } = useVideoConfig();
  const strike = p.theme === "strike";
  return (
    <Area duration={p.duration} instant={p.instant}>
      <div style={{ ...CARD, width: width * 0.76, padding: "36px 40px", display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div dir={isAr(p.text) ? "rtl" : "ltr"} style={{ fontFamily: isAr(p.text) ? FONT_AR : FONT_SANS, fontWeight: 800, fontSize: 40, color: C.ink }}>{p.text}</div>
          {strike && p.chip && t >= (p.textAt ?? 1) ? <div style={{ padding: "6px 18px", borderRadius: 999, background: "#FDECEC", color: C.red, fontFamily: FONT_SANS, fontWeight: 800, fontSize: 22 }}>✕ {p.chip}</div> : null}
        </div>
        {(p.uiItems ?? []).map((it, i) => {
          const k = appear(t, it.at ?? 0.2 + i * 0.3, fps);
          const ticked = !strike && t >= (it.at ?? 0.2 + i * 0.3) + 0.25;
          const ar = isAr(it.label);
          return (
            <div key={i} dir={ar ? "rtl" : "ltr"} style={{ display: "flex", alignItems: "center", gap: 20, opacity: k, transform: `translateX(${(1 - k) * (ar ? 30 : -30)}px)` }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, flexShrink: 0, border: `2.5px solid ${ticked ? C.blue : C.line}`, background: ticked ? C.blue : "#fff", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, fontWeight: 900 }}>{ticked ? "✓" : ""}</div>
              {it.emoji ? <Em g={it.emoji} size={44} /> : null}
              <div style={{ fontFamily: ar ? FONT_AR : FONT_SANS, fontWeight: ar ? 700 : 600, fontSize: 34, color: strike ? C.grey : C.ink, textDecoration: strike && t >= (p.textAt ?? 1) ? "line-through" : undefined }}>{it.label}</div>
            </div>
          );
        })}
      </div>
    </Area>
  );
};

/** vtree: a folder (text) with sub-folders / files (uiItems) branching under it at their times. */
export const VTree: React.FC<SceneP> = (p) => {
  const C = usePal(); const CARD = cardOf(C);
  const { t, fps } = useEnter(p.duration);
  const { width } = useVideoConfig();
  const items = p.uiItems ?? [];
  const n = Math.max(1, items.length);
  const span = width * 0.68, step = n > 1 ? span / (n - 1) : 0;
  const bar = interpolate(t, [items[0]?.at ?? 0.3, (items[0]?.at ?? 0.3) + 0.3], [0, 1], clamp);
  return (
    <Area duration={p.duration} instant={p.instant}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        {p.subtitle ? <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: 24, color: C.grey, marginBottom: 10 }}>💻 {p.subtitle}</div> : null}
        <Em g={p.emoji ?? "📁"} size={170} />
        <div style={{ marginTop: 6, padding: "6px 22px", borderRadius: 10, background: "#fff", border: `1.5px solid ${C.line}`, fontFamily: isAr(p.text) ? FONT_AR : FONT_SANS, fontWeight: 800, fontSize: 34, color: C.ink }}>{p.text}</div>
        {items.length ? (
          <div style={{ position: "relative", width: span + 220, height: 330, marginTop: 10 }}>
            <div style={{ position: "absolute", left: "50%", top: 0, width: 4, height: 50 * bar, background: C.blue, marginLeft: -2 }} />
            <div style={{ position: "absolute", left: 110 + span * (1 - bar) / 2, top: 50, width: span * bar, height: 4, background: C.blue }} />
            {items.map((it, i) => {
              const k = appear(t, it.at ?? 0.4 + i * 0.3, fps);
              const x = 110 + (n > 1 ? i * step : span / 2);
              return (
                <div key={i} style={{ position: "absolute", left: x - 110, top: 50, width: 220, display: "flex", flexDirection: "column", alignItems: "center", opacity: k, transform: `translateY(${(1 - k) * 30}px)` }}>
                  <div style={{ width: 4, height: 50 * k, background: C.blue }} />
                  <Em g={it.emoji ?? "📂"} size={110} />
                  <div style={{ fontFamily: isAr(it.label) ? FONT_AR : FONT_SANS, fontWeight: 700, fontSize: 28, color: C.ink, textAlign: "center" }}>{it.label}</div>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    </Area>
  );
};

/** vnetwork: a centre tile (emoji + text) and tools (uiItems) connecting to it around a circle, with an n/N counter. */
export const VNetwork: React.FC<SceneP> = (p) => {
  const C = usePal(); const CARD = cardOf(C);
  const { t, fps } = useEnter(p.duration);
  const { width } = useVideoConfig();
  const items = p.uiItems ?? [];
  const R = width * 0.3, box = width * 0.82, c = box / 2;
  const shown = items.filter((it, i) => t >= (it.at ?? 0.3 + i * 0.4)).length;
  return (
    <Area duration={p.duration} instant={p.instant}>
      <div style={{ position: "relative", width: box, height: box }}>
        <div style={{ position: "absolute", left: c - R, top: c - R, width: 2 * R, height: 2 * R, borderRadius: "50%", border: `2px dashed ${C.line}` }} />
        <svg width={box} height={box} style={{ position: "absolute", inset: 0 }}>
          {items.map((it, i) => {
            const k = interpolate(t, [(it.at ?? 0.3 + i * 0.4), (it.at ?? 0.3 + i * 0.4) + 0.3], [0, 1], clamp);
            const a = -Math.PI / 2 + (2 * Math.PI * i) / items.length;
            return <line key={i} x1={c} y1={c} x2={c + Math.cos(a) * R * k} y2={c + Math.sin(a) * R * k} stroke={C.blue} strokeWidth={4} strokeLinecap="round" />;
          })}
        </svg>
        <div style={{ position: "absolute", left: c - 80, top: c - 80, width: 160, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Glyph g={p.emoji} size={160} />
          {items.length ? <div style={{ marginTop: -16, padding: "4px 14px", borderRadius: 999, background: shown === items.length ? C.green : C.blue, color: "#fff", fontFamily: FONT_SANS, fontWeight: 800, fontSize: 22 }}>{shown}/{items.length} {p.chip ?? "tools"}</div> : null}
        </div>
        {items.map((it, i) => {
          const k = appear(t, it.at ?? 0.3 + i * 0.4, fps);
          const a = -Math.PI / 2 + (2 * Math.PI * i) / items.length;
          const x = c + Math.cos(a) * R, y = c + Math.sin(a) * R;
          return (
            <div key={i} style={{ position: "absolute", left: x - 90, top: y - 60, width: 180, display: "flex", flexDirection: "column", alignItems: "center", opacity: k, transform: `scale(${0.5 + 0.5 * k})` }}>
              <Glyph g={it.emoji} size={110} />
              <div style={{ marginTop: 8, fontFamily: isAr(it.label) ? FONT_AR : FONT_SANS, fontWeight: 800, fontSize: 28, color: C.ink, textAlign: "center" }}>{it.label}</div>
              {it.sub ? <div style={{ fontFamily: isAr(it.sub) ? FONT_AR : FONT_SANS, fontWeight: 600, fontSize: 21, color: C.blue, textAlign: "center" }}>{it.sub}</div> : null}
            </div>
          );
        })}
      </div>
    </Area>
  );
};

/** vcode: a prompt / file card (subtitle = file name), lines typed in at their times; sub "hl" = highlighted line,
 *  "del" = removed (red), "add" = added (green). */
export const VCode: React.FC<SceneP> = (p) => {
  const C = usePal(); const CARD = cardOf(C);
  const { t } = useEnter(p.duration);
  const { width } = useVideoConfig();
  return (
    <Area duration={p.duration} instant={p.instant}>
      <div style={{ ...CARD, width: width * 0.78, overflow: "hidden" }}>
        <div style={{ height: 58, display: "flex", alignItems: "center", gap: 10, padding: "0 24px", borderBottom: `1.5px solid ${C.line}`, background: "#F6F7F9" }}>
          {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <span key={c} style={{ width: 14, height: 14, borderRadius: 7, background: c }} />)}
          <span style={{ marginLeft: 12, fontFamily: "Consolas, monospace", fontSize: 24, color: C.grey }}>{p.subtitle ?? "prompt.md"}</span>
          {p.chip ? <span style={{ marginLeft: "auto", padding: "4px 14px", borderRadius: 8, background: C.blue, color: "#fff", fontFamily: FONT_SANS, fontWeight: 800, fontSize: 20 }}>{p.chip}</span> : null}
        </div>
        <div style={{ padding: "26px 28px", display: "flex", flexDirection: "column", gap: 10 }}>
          {(p.uiItems ?? []).map((it, i) => {
            const at = it.at ?? 0.2 + i * 0.35;
            const chars = Math.max(0, Math.round((t - at) * 45));
            if (t < at) return null;
            const kind = it.sub;
            const bg = kind === "hl" ? C.soft : kind === "del" ? "#FDECEC" : kind === "add" ? "#E6F6EC" : "transparent";
            const col = kind === "del" ? C.red : kind === "add" ? C.green : i === 0 ? C.ink : "#3A3F47";
            const ar = isAr(it.label);
            return (
              <div key={i} style={{ display: "flex", gap: 18, background: bg, borderRadius: 8, padding: "4px 10px" }}>
                <span style={{ fontFamily: "Consolas, monospace", fontSize: 24, color: C.grey, width: 28, textAlign: "right" }}>{i + 1}</span>
                <span dir={ar ? "rtl" : "ltr"} style={{ fontFamily: ar ? FONT_AR : "Consolas, 'Cascadia Mono', monospace", fontWeight: kind === "hl" || i === 0 ? 700 : 400, fontSize: ar ? 30 : 27, color: col,
                  textDecoration: kind === "del" ? "line-through" : undefined }}>{kind === "del" ? "− " : kind === "add" ? "+ " : ""}{it.label.slice(0, chars)}</span>
              </div>
            );
          })}
        </div>
      </div>
    </Area>
  );
};

/** vsteps: the whole workflow as a vertical list; each step fills blue at its time (the recap before the CTA). */
export const VSteps: React.FC<SceneP> = (p) => {
  const C = usePal(); const CARD = cardOf(C);
  const { t, fps } = useEnter(p.duration);
  const { width } = useVideoConfig();
  const items = p.uiItems ?? [];
  const doneN = items.filter((it, i) => t >= (it.at ?? 0.2 + i * 0.12)).length;
  return (
    <Area duration={p.duration} top={0.25}>
      <div style={{ position: "relative", display: "flex", flexDirection: "column", gap: 16, width: width * 0.66 }}>
        <div style={{ position: "absolute", left: 21, top: 22, width: 4, height: `calc(${(100 * Math.max(0, doneN - 1)) / Math.max(1, items.length - 1)}% - 44px)`, background: C.blue }} />
        {items.map((it, i) => {
          const on = t >= (it.at ?? 0.2 + i * 0.12);
          const k = appear(t, it.at ?? 0.2 + i * 0.12, fps);
          const ar = isAr(it.label);
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 22 }}>
              <div style={{ width: 46, height: 46, borderRadius: "50%", flexShrink: 0, background: on ? C.blue : "#fff", border: `3px solid ${on ? C.blue : C.line}`, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, fontWeight: 900, transform: `scale(${on ? 0.85 + 0.15 * k : 1})`, zIndex: 1 }}>{on ? "✓" : ""}</div>
              <div dir={ar ? "rtl" : "ltr"} style={{ fontFamily: ar ? FONT_AR : FONT_SANS, fontWeight: on ? 800 : 600, fontSize: 34, color: on ? C.ink : C.grey }}>{it.label}</div>
            </div>
          );
        })}
      </div>
    </Area>
  );
};

/** vtiles: the comment keyword (text) typed in an Instagram comment bar, letters as tiles, then a DM notification
 *  (subtitle) at textAt. */
export const VTiles: React.FC<SceneP> = (p) => {
  const C = usePal(); const CARD = cardOf(C);
  const { t, fps } = useEnter(p.duration);
  const { width } = useVideoConfig();
  const letters = [...(p.text || "SITE")];
  const per = 0.12;
  const typed = Math.min(letters.length, Math.max(0, Math.floor((t - 0.2) / per) + 1));
  const at = p.textAt ?? 0.4 + letters.length * per + 0.5;
  const n = appear(t, at, fps);
  return (
    <Area duration={p.duration} instant={p.instant}>
      <div style={{ ...CARD, borderRadius: 999, width: width * 0.7, height: 96, display: "flex", alignItems: "center", gap: 18, padding: "0 30px" }}>
        <span style={{ fontSize: 40 }}>💬</span>
        <span style={{ flex: 1, fontFamily: FONT_SANS, fontWeight: 800, fontSize: 40, letterSpacing: 8, color: C.ink }}>{letters.slice(0, typed).join("")}<span style={{ color: C.blue }}>{typed < letters.length ? "|" : ""}</span></span>
        <div style={{ width: 58, height: 58, borderRadius: "50%", background: C.blue, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28 }}>➤</div>
      </div>
      <div style={{ marginTop: 50, display: "flex", gap: 16 }}>
        {letters.map((l, i) => { const k = appear(t, 0.2 + i * per, fps); return (
          <div key={i} style={{ width: 104, height: 116, borderRadius: 22, background: i < typed ? C.blue : "#fff", color: i < typed ? "#fff" : C.ink, border: `2px solid ${i < typed ? C.blue : C.line}`,
            boxShadow: i < typed ? "0 12px 0 #1F4FD0, 0 18px 30px rgba(47,107,255,0.35)" : "0 10px 0 #E1E4EA", display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: FONT_SANS, fontWeight: 900, fontSize: 60, transform: `translateY(${(1 - k) * -40}px)`, opacity: k }}>{l}</div>); })}
      </div>
      {p.subtitle ? (
        <div style={{ ...CARD, marginTop: 70, padding: "22px 30px", display: "flex", alignItems: "center", gap: 20, opacity: n, transform: `translateY(${(1 - n) * 40}px)` }}>
          <div style={{ width: 62, height: 62, borderRadius: 18, background: "linear-gradient(45deg,#F58529,#DD2A7B,#8134AF)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34 }}>✉</div>
          <div dir={isAr(p.subtitle) ? "rtl" : "ltr"} style={{ fontFamily: isAr(p.subtitle) ? FONT_AR : FONT_SANS, fontWeight: 700, fontSize: 30, color: C.ink }}>{p.subtitle}</div>
          <div style={{ width: 30, height: 30, borderRadius: "50%", background: C.red, color: "#fff", fontFamily: FONT_SANS, fontWeight: 800, fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>1</div>
        </div>
      ) : null}
    </Area>
  );
};

/** vprofile: the follow card: Karim's real photo in a story ring, handle, followers counting up (count), and the
 *  Follow button turning into Following at textAt. */
export const VProfile: React.FC<SceneP & { avatar?: string }> = (p) => {
  const C = usePal(); const CARD = cardOf(C);
  const { t, fps } = useEnter(p.duration);
  const at = p.textAt ?? Math.min(1.4, p.duration * 0.6);
  const followed = t >= at;
  const k = appear(t, at, fps);
  const base = p.count ?? 0;
  return (
    <Area duration={p.duration} instant={p.instant}>
      <div style={{ width: 250, height: 250, borderRadius: "50%", padding: 9, background: "linear-gradient(45deg,#F58529,#DD2A7B,#8134AF,#515BD4)" }}>
        <div style={{ width: "100%", height: "100%", borderRadius: "50%", border: "8px solid #fff", overflow: "hidden", background: "#fff" }}>
          {p.avatar && p.avatar !== "cartoon" ? <Img src={p.avatar} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 30%" }} /> : <div style={{ display: "flex", justifyContent: "center", paddingTop: 10 }}><KarimAvatar size={210} bg={C.card} ink={C.ink} /></div>}
        </div>
      </div>
      <div style={{ marginTop: 26, fontFamily: FONT_SANS, fontWeight: 800, fontSize: 60, color: C.ink }}>{p.handle ?? "@klifi.karim"}</div>
      {p.subtitle ? <div dir={isAr(p.subtitle) ? "rtl" : "ltr"} style={{ fontFamily: isAr(p.subtitle) ? FONT_AR : FONT_SANS, fontWeight: 600, fontSize: 28, color: C.grey, marginTop: 4 }}>{p.subtitle}</div> : null}
      {base ? <div style={{ marginTop: 18, fontFamily: FONT_SANS, fontWeight: 800, fontSize: 36, color: C.blue }}>{(base + (followed ? 1 : 0)).toLocaleString("en-US")} <span style={{ color: C.grey, fontWeight: 600, fontSize: 24 }}>followers</span></div> : null}
      <div style={{ marginTop: 30, padding: "18px 80px", borderRadius: 999, background: followed ? "#fff" : C.blue, color: followed ? C.ink : "#fff", border: `2px solid ${followed ? C.line : C.blue}`,
        fontFamily: FONT_SANS, fontWeight: 800, fontSize: 34, transform: `scale(${followed ? 0.94 + 0.06 * k : 1})`, boxShadow: followed ? undefined : "0 14px 30px rgba(47,107,255,0.35)" }}>
        {followed ? <span><span style={{ color: C.green }}>✓</span> Following</span> : (p.cta ?? "Follow")}
      </div>
    </Area>
  );
};


/** vhead (headline mode): the beat's headline: line 1 bold (text), line 2 blue italic serif (subtitle, at textAt). */
export const VHead: React.FC<SceneP> = (p) => {
  const C = usePal();
  const { t, fps, exit } = useEnter(p.duration, p.instant);
  const { width, height } = useVideoConfig();
  const ar = isAr(p.text);
  const raw = p.text.split(/\s+/).filter(Boolean);
  const words = latinRuns(raw, ar).map((g) => g.map((i) => raw[i]).join(" "));
  const k2 = p.instant ? 1 : appear(t, p.textAt ?? 0.45, fps);
  const subRaw = (p.subtitle ?? "").split(/\s+/).filter(Boolean);
  const subWords = latinRuns(subRaw, isAr(p.subtitle ?? "")).map((g) => g.map((i) => subRaw[i]).join(" "));
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: exit }}>
      <div style={{ position: "absolute", left: width * 0.06, right: width * 0.06, top: height * VOICE.headline - width * 0.05, textAlign: "center" }}>
        <div dir={ar ? "rtl" : "ltr"} style={{ fontSize: width * 0.072, lineHeight: 1.12 }}>
          {words.map((w, i) => { const k = p.instant ? 1 : interpolate((t - i * 0.07) * fps, [0, 6], [0, 1], clamp); return (
            <React.Fragment key={i}>{i ? " " : null}<span dir={isAr(w) ? "rtl" : "ltr"} style={{ display: "inline-block", unicodeBidi: "isolate", opacity: k, filter: k < 1 ? `blur(${(1 - k) * 10}px)` : undefined,
              fontFamily: isAr(w) ? FONT_AR : FONT_SANS, fontWeight: isAr(w) ? 900 : 800, color: C.ink, letterSpacing: isAr(w) ? 0 : -1.5 }}>{w}</span></React.Fragment>); })}
        </div>
        {p.subtitle ? (
          <div dir={isAr(p.subtitle) ? "rtl" : "ltr"} style={{ marginTop: 4, opacity: k2, filter: k2 < 1 ? `blur(${(1 - k2) * 10}px)` : undefined, transform: `translateY(${(1 - k2) * 14}px)`,
            fontFamily: isAr(p.subtitle) ? FONT_AR : FONT_SERIF, fontStyle: isAr(p.subtitle) ? undefined : "italic", fontWeight: isAr(p.subtitle) ? 900 : 400,
            fontSize: width * (isAr(p.subtitle) ? 0.068 : 0.078), lineHeight: 1.1, color: C.blue }}>
            {/* one isolated span per word, spaces outside: "حتى 30%" keeps its order */}
            {subWords.map((w, i) => <React.Fragment key={i}>{i ? " " : null}<span dir={isAr(w) ? "rtl" : "ltr"} style={{ unicodeBidi: "isolate",
              fontFamily: isAr(w) ? FONT_AR : FONT_SERIF, fontStyle: isAr(w) ? undefined : "italic", fontWeight: isAr(w) ? 900 : 400 }}>{w}</span></React.Fragment>)}
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/** vlevel: a game-like "LEVEL n · name ★" ribbon sweeping across (a new step / unlock). */
export const VLevel: React.FC<SceneP> = (p) => {
  const C = usePal();
  const { t, fps } = useEnter(p.duration);
  const { width } = useVideoConfig();
  const k = appear(t, 0, fps);
  return (
    <Area duration={p.duration} instant={p.instant}>
      <div style={{ width: width * 1.2, transform: `rotate(-7deg) translateX(${(1 - k) * -width}px)`, background: C.blue, padding: "26px 0", display: "flex", justifyContent: "center", alignItems: "baseline", gap: 26,
        boxShadow: "0 24px 50px rgba(47,107,255,0.35)" }}>
        <span style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 30, letterSpacing: 6, color: "rgba(255,255,255,0.75)" }}>LEVEL {p.count ?? 1}</span>
        <span dir={isAr(p.text) ? "rtl" : "ltr"} style={{ fontFamily: isAr(p.text) ? FONT_AR : FONT_SERIF, fontStyle: isAr(p.text) ? undefined : "italic", fontWeight: isAr(p.text) ? 900 : 400, fontSize: 92, color: "#fff" }}>{p.text}</span>
        <span style={{ fontSize: 50, color: "#fff" }}>★</span>
      </div>
      {p.subtitle ? <div style={{ marginTop: 60, fontFamily: isAr(p.subtitle) ? FONT_AR : FONT_SANS, fontWeight: 700, fontSize: 34, color: C.grey }}>{p.subtitle}</div> : null}
    </Area>
  );
};

/* ---------- demo scenes (Karim 27 Nov 2026, MONTAGE v2: "show it happening, don't write the word") ---------- */

/** vprogress: an app download: icon + name, a bar filling to 100 % at textAt, then the button (cta) appears and is clicked. */
export const VProgress: React.FC<SceneP> = (p) => {
  const C = usePal(); const CARD = cardOf(C);
  const { t, fps } = useEnter(p.duration);
  const at = p.textAt ?? p.duration * 0.6;
  const pct = Math.round(interpolate(t, [0.15, at], [0, 100], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 2) }));
  const done = t >= at, k = appear(t, at, fps);
  const click = interpolate(t, [at + 0.35, at + 0.45, at + 0.6], [1, 0.88, 1], clamp);
  return (
    <Area duration={p.duration} instant={p.instant}>
      <div style={{ ...CARD, width: 760, padding: 40, display: "flex", alignItems: "center", gap: 34 }}>
        <Glyph g={p.emoji} size={150} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 52, color: C.ink }}>{p.text}</div>
          {p.subtitle ? <div style={{ fontFamily: isAr(p.subtitle) ? FONT_AR : FONT_SANS, fontWeight: 500, fontSize: 26, color: C.grey }}>{p.subtitle}</div> : null}
          {!done ? (
            <div style={{ marginTop: 12, height: 50, borderRadius: 25, background: C.soft, position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: `${pct}%`, background: C.blue, opacity: 0.9 }} />
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_SANS, fontWeight: 800, fontSize: 24, color: pct > 55 ? "#fff" : C.blue }}>{pct}%</div>
            </div>
          ) : (
            <div style={{ marginTop: 12, alignSelf: "flex-start", padding: "12px 48px", borderRadius: 999, background: C.blue, color: "#fff", fontFamily: FONT_SANS, fontWeight: 800, fontSize: 28,
              transform: `scale(${(0.7 + 0.3 * k) * click})`, boxShadow: "0 12px 26px rgba(47,107,255,0.35)" }}>{p.cta ?? "OPEN"}</div>
          )}
        </div>
      </div>
    </Area>
  );
};

/** vswitch: a 2-option toggle (uiItems[0] / uiItems[1]) that flips to the 2nd at textAt; text = card title above,
 *  subtitle = the folder line that appears under it, uiItems[2+] = small ✓ chips at their at. */
export const VSwitch: React.FC<SceneP> = (p) => {
  const C = usePal(); const CARD = cardOf(C);
  const { t, fps } = useEnter(p.duration);
  const at = p.textAt ?? p.duration * 0.4;
  const [a, b, ...rest] = p.uiItems ?? [{ label: "Cloud" }, { label: "Local" }];
  const s = appear(t, at, fps), k2 = appear(t, at + 0.25, fps);
  return (
    <Area duration={p.duration} instant={p.instant}>
      <div style={{ ...CARD, width: 800, padding: 36, display: "flex", flexDirection: "column", gap: 26 }}>
        {p.text ? <div style={{ display: "flex", alignItems: "center", gap: 18 }}>{p.emoji ? <Em g={p.emoji} size={52} /> : null}
          <span style={{ fontFamily: isAr(p.text) ? FONT_AR : FONT_SANS, fontWeight: 800, fontSize: 38, color: C.ink }}>{p.text}</span></div> : null}
        <div dir="ltr" style={{ position: "relative", height: 110, borderRadius: 55, background: C.soft, display: "flex" }}>
          <div style={{ position: "absolute", top: 8, bottom: 8, width: 348, left: 8 + s * 368, borderRadius: 47, background: C.blue, boxShadow: "0 10px 24px rgba(47,107,255,0.35)" }} />
          {[a, b].map((it, i) => { const on = i === (s > 0.5 ? 1 : 0); return (
            <div key={i} style={{ flex: 1, zIndex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 12, color: on ? "#fff" : C.grey, fontFamily: isAr(it.label) ? FONT_AR : FONT_SANS, fontWeight: 800, fontSize: 38 }}>
              {it.emoji ? <Em g={it.emoji} size={40} /> : null}{it.label}</div>); })}
        </div>
        {p.subtitle ? <div dir="ltr" style={{ opacity: k2, transform: `translateY(${(1 - k2) * 14}px)`, display: "flex", alignItems: "center", gap: 14, padding: "18px 24px", borderRadius: 18, border: `1.5px solid ${C.line}`, fontFamily: "monospace", fontSize: 28, color: C.ink }}>
          <span>📁</span><span style={{ flex: 1 }}>{p.subtitle}</span><span style={{ color: C.green, fontWeight: 900 }}>✓</span></div> : null}
        {rest.length ? <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>{rest.map((it, i) => { const k = appear(t, it.at ?? at + 0.5 + i * 0.25, fps); return (
          <div key={i} style={{ opacity: k, transform: `scale(${0.7 + 0.3 * k})`, padding: "10px 22px", borderRadius: 999, background: "rgba(24,169,87,0.12)", color: C.green, fontFamily: isAr(it.label) ? FONT_AR : FONT_SANS, fontWeight: 800, fontSize: 26 }}>✓ {it.label}</div>); })}</div> : null}
      </div>
    </Area>
  );
};

/** vstamp: a card (emoji + text title, subtitle line, uiItems rows: empty boxes, or sub "button" = a dark button)
 *  and a rubber stamp (chip) that slams on it at textAt (red; theme "ok" = green). */
export const VStamp: React.FC<SceneP> = (p) => {
  const C = usePal(); const CARD = cardOf(C);
  const { t, fps } = useEnter(p.duration);
  const at = p.textAt ?? p.duration * 0.55;
  const k = spring({ frame: Math.round((t - at) * fps), fps, config: { damping: 11, stiffness: 260, mass: 0.6 } });
  const col = p.theme === "ok" ? C.green : C.red;
  const shake = t >= at && t < at + 0.2 ? Math.sin((t - at) * 90) * 6 : 0;
  return (
    <Area duration={p.duration} instant={p.instant}>
      <div style={{ position: "relative", transform: `translateX(${shake}px)` }}>
        <div style={{ ...CARD, width: 780, padding: 40, display: "flex", flexDirection: "column", gap: 18, filter: t >= at ? "grayscale(0.6)" : undefined }}>
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>{p.emoji ? <Glyph g={p.emoji} size={110} /> : null}
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontFamily: isAr(p.text) ? FONT_AR : FONT_SANS, fontWeight: 800, fontSize: 44, color: C.ink }}>{p.text}</span>
              {p.subtitle ? <span style={{ fontFamily: isAr(p.subtitle) ? FONT_AR : FONT_SANS, fontWeight: 600, fontSize: 28, color: C.grey }}>{p.subtitle}</span> : null}
            </div></div>
          {(p.uiItems ?? []).map((it, i) => { const kk = p.instant && (it.at ?? 0) <= 0 ? 1 : appear(t, it.at ?? 0.2 + i * 0.15, fps); const btn = it.sub === "button"; return (
            <div key={i} dir={isAr(it.label) ? "rtl" : "ltr"} style={{ opacity: kk, display: "flex", alignItems: "center", gap: 16, padding: btn ? "20px" : "6px 0", borderRadius: 16,
              background: btn ? C.ink : undefined, justifyContent: btn ? "center" : undefined }}>
              {btn ? null : <div style={{ width: 34, height: 34, borderRadius: 9, border: `2.5px solid ${C.line}`, flexShrink: 0 }} />}
              <span style={{ fontFamily: isAr(it.label) ? FONT_AR : FONT_SANS, fontWeight: 700, fontSize: 30, color: btn ? "#fff" : C.ink }}>{it.label}</span></div>); })}
        </div>
        {t >= at - 0.05 ? (
          <div style={{ position: "absolute", left: "50%", top: "50%", transform: `translate(-50%,-50%) rotate(-12deg) scale(${2.2 - 1.2 * k})`, opacity: Math.min(1, k * 1.5),
            padding: "14px 40px", border: `8px solid ${col}`, borderRadius: 20, color: col, background: "rgba(255,255,255,0.85)", fontFamily: isAr(p.chip ?? "") ? FONT_AR : FONT_SANS, fontWeight: 900, fontSize: 64, whiteSpace: "nowrap" }}>{p.chip ?? "✗"}</div>
        ) : null}
      </div>
    </Area>
  );
};

/** vdrop: files (uiItems: emoji/logo + label) fall one by one into a folder (emoji, subtitle = folder name) and land at their at. */
export const VDrop: React.FC<SceneP> = (p) => {
  const C = usePal();
  const { t } = useEnter(p.duration);
  const items = p.uiItems ?? [];
  const lands = items.map((it, i) => it.at ?? 0.6 + i * 0.4);
  const landed = lands.filter((l) => t >= l).length;
  const lastAt = Math.max(0, ...lands.filter((l) => t >= l));
  const bump = landed ? interpolate(t - lastAt, [0, 0.08, 0.3], [1, 1.08, 1], clamp) : 1;
  return (
    <Area duration={p.duration} instant={p.instant}>
      <div style={{ position: "relative", width: 760, height: 720 }}>
        {items.map((it, i) => {
          const land = lands[i], fall = interpolate(t, [land - 0.55, land], [0, 1], { ...clamp, easing: (x) => x * x });
          if (t < land - 0.55 || t > land + 0.05) return null;
          const x = 380 + ((i % 3) - 1) * 120;
          return (
            <div key={i} style={{ position: "absolute", left: x, top: 10 + fall * 400, transform: `translateX(-50%) scale(${1 - fall * 0.45}) rotate(${(i % 2 ? 1 : -1) * 8 * fall}deg)`,
              display: "flex", alignItems: "center", gap: 12, padding: "16px 26px", borderRadius: 20, background: C.card, border: `1.5px solid ${C.line}`, boxShadow: C.shadow, whiteSpace: "nowrap" }}>
              {it.emoji ? <Em g={it.emoji} size={44} /> : null}<span style={{ fontFamily: FONT_SANS, fontWeight: 700, fontSize: 30, color: C.ink }}>{it.label}</span></div>
          );
        })}
        <div style={{ position: "absolute", left: 380, top: 410, transform: `translateX(-50%) scale(${bump})`, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Em g={p.emoji ?? "📁"} size={230} />
          <div style={{ marginTop: 4, padding: "8px 26px", borderRadius: 12, background: C.card, border: `1.5px solid ${C.line}`, fontFamily: isAr(p.subtitle ?? "") ? FONT_AR : FONT_SANS, fontWeight: 800, fontSize: 34, color: C.ink, whiteSpace: "nowrap" }}>{p.subtitle ?? p.text}</div>
          {landed ? <div style={{ marginTop: 12, padding: "6px 20px", borderRadius: 999, background: C.blue, color: "#fff", fontFamily: FONT_SANS, fontWeight: 800, fontSize: 24 }}>+{landed}</div> : null}
        </div>
      </div>
    </Area>
  );
};

/** vvoice: a voice-note bubble playing (subtitle = its label, e.g. "vocal" / "AI voice"), text = what it says (shown
 *  under it); chip = a card that grows big at textAt (the change he asked for), or nothing. */
export const VVoice: React.FC<SceneP> = (p) => {
  const C = usePal(); const CARD = cardOf(C);
  const { t, fps } = useEnter(p.duration);
  const at = p.textAt ?? p.duration * 0.6;
  const g = appear(t, at, fps);
  const bars = Array.from({ length: 28 }, (_, i) => 0.25 + 0.75 * Math.abs(Math.sin(i * 1.7 + t * 9) * Math.cos(i * 0.6 - t * 4)));
  const played = Math.min(1, t / Math.max(0.5, at));
  return (
    <Area duration={p.duration} instant={p.instant}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
        <div dir="ltr" style={{ ...CARD, borderRadius: 60, padding: "22px 34px", display: "flex", alignItems: "center", gap: 22 }}>
          <div style={{ width: 70, height: 70, borderRadius: "50%", background: C.red, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 30 }}>▶</div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, height: 70 }}>
            {bars.map((h, i) => <div key={i} style={{ width: 8, height: 70 * h, borderRadius: 4, background: i / bars.length < played ? C.blue : C.line }} />)}
          </div>
          {p.subtitle ? <span style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 26, color: C.blue, padding: "6px 16px", borderRadius: 999, background: C.soft }}>{p.subtitle}</span> : null}
        </div>
        {p.text ? <Rich text={p.text} size={60} /> : null}
        {p.chip ? (
          <div style={{ ...CARD, padding: "26px 54px", transform: `scale(${1 + 0.45 * g})`, marginTop: 30 * g, borderColor: g > 0.1 ? C.blue : C.line, display: "flex", alignItems: "center", gap: 16 }}>
            <span style={{ fontFamily: isAr(p.chip) ? FONT_AR : FONT_SANS, fontWeight: 900, fontSize: 44, color: C.ink, letterSpacing: isAr(p.chip) ? 0 : 2 }}>{p.chip}</span>
            {g > 0.1 ? <span style={{ fontFamily: FONT_SANS, fontWeight: 900, fontSize: 30, color: C.green }}>✓</span> : null}
          </div>
        ) : null}
      </div>
    </Area>
  );
};

/** vshot: a real screenshot (media) in an app window (subtitle = window title) that slides up, then zooms (count =
 *  zoom, default 2.2) on focus = [x, y] (0..1 of the image) at textAt. text = small caption chip under it. */
export const VShot: React.FC<SceneP> = (p) => {
  const C = usePal(); const CARD = cardOf(C);
  const { t, fps } = useEnter(p.duration);
  const at = p.textAt ?? 99;
  const z = interpolate(t, [at, at + 0.8], [1, p.count ?? 2.2], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 3) });
  const [fx, fy] = p.focus ?? [0.5, 0.5];
  const up = appear(t, 0, fps);
  return (
    <Area duration={p.duration} instant={p.instant}>
      <div style={{ ...CARD, width: 860, overflow: "hidden", padding: 0, transform: `translateY(${(1 - up) * 120}px)` }}>
        <div style={{ height: 50, display: "flex", alignItems: "center", gap: 10, padding: "0 20px", borderBottom: `1.5px solid ${C.line}` }}>
          {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <div key={c} style={{ width: 14, height: 14, borderRadius: 7, background: c }} />)}
          <span style={{ marginLeft: 12, fontFamily: FONT_SANS, fontWeight: 700, fontSize: 22, color: C.grey }}>{p.subtitle ?? ""}</span>
        </div>
        <div style={{ width: 860, height: 560, overflow: "hidden", position: "relative", background: "#0E1015" }}>
          {p.media ? <Img src={p.media} style={{ width: 860, height: 560, objectFit: "cover", objectPosition: "50% 0%", transformOrigin: `${fx * 100}% ${fy * 100}%`, transform: `scale(${z})` }} /> : null}
        </div>
      </div>
      {p.text ? <div style={{ marginTop: 26, padding: "10px 26px", borderRadius: 999, background: C.blue, color: "#fff", fontFamily: isAr(p.text) ? FONT_AR : FONT_SANS, fontWeight: 800, fontSize: 30 }}>{p.text}</div> : null}
    </Area>
  );
};

/** vshow: a frame-0 showreel: the promise in big text (text, `*accent*`; subtitle = 2nd line) and under it the real
 *  scenes (scenes) playing one after the other, scaled down. The first one is on from frame 0 (no fade-in). */
export const VShow: React.FC<SceneP> = (p) => {
  const { width, height, fps } = useVideoConfig();
  const kids = p.scenes ?? [];
  const outer = React.useContext(AreaCtx);                                   // a smaller scene area (e.g. room for subtitles) shrinks the showreel too
  const kidBottom = Math.min(0.5, (outer.bottom - 0.43) / 0.86 - 0.02);
  const per = Math.max(1, Math.floor((p.duration * fps) / Math.max(1, kids.length)));
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: width * 0.1, right: width * 0.04, top: height * 0.245, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <Rich text={p.text} size={width * 0.095} />
        {p.subtitle ? <div style={{ marginTop: 6 }}><Rich text={`*${p.subtitle}*`} size={width * 0.075} /></div> : null}
      </div>
      <div style={{ position: "absolute", left: width * 0.04, top: height * 0.43, width, height, transform: "scale(0.86)", transformOrigin: "0 0" }}>
        <AreaCtx.Provider value={{ top: 0.02, bottom: kidBottom, left: 0.08, right: 0.98 }}>
          {kids.map((k, i) => (
            <Sequence key={i} from={i * per} durationInFrames={per}>
              <VoiceScene {...k} instant={i === 0 || k.instant} duration={per / fps} />
            </Sequence>
          ))}
        </AreaCtx.Provider>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- vpage: the scrolling page (Karim 2 Dec 2026, from @mrcreates.ai's EDITOR reel: the format only) ----------
 * One chapter = one page that builds up: each item (scenes[i], at its `from` seconds) slides in UNDER the previous ones,
 * the page scrolls up to keep the newest item in view, older items stay visible above, and at the end of the page the
 * cards scatter away. Items are compact versions of the demo scenes, drawn inline (no Area). */
const PAGE_W = 860;
const itemH = (p: BrollProps): number => {
  const n = p.uiItems?.length ?? 0;
  switch (p.type) {
    case "vprogress": return 180;
    case "vcard": return n ? 250 : 180;
    case "vcode": return 92 + 52 * Math.max(1, n);
    case "vlist": return 70 + 64 * Math.max(1, n);
    case "vswitch": return (p.subtitle ? 260 : 190) + (n > 2 ? 60 : 0);
    case "vtree": return 330;
    case "vstamp": return 130 + 50 * n;
    case "vdrop": return 300;
    case "vvoice": return p.chip ? 270 : 190;
    case "vtitle": return (p.text.replace(/\*/g, "").length > 14 ? 250 : 150) + (n ? 95 : 0);   // long titles wrap to 2 lines
    case "vhead": return p.subtitle ? 210 : 150;
    default: return 160;
  }
};

const PageItem: React.FC<{ p: BrollProps; t: number }> = ({ p, t }) => {
  const C = usePal(); const CARD = cardOf(C);
  const { fps } = useVideoConfig();
  const at = p.textAt ?? 0.6;
  const k = appear(t, at, fps);
  const done = t >= at;
  const label = (s: string, size: number, color = C.ink, w = 800) => <span dir={isAr(s) ? "rtl" : "ltr"} style={{ fontFamily: isAr(s) ? FONT_AR : FONT_SANS, fontWeight: w, fontSize: size, color, unicodeBidi: "isolate" }}>{s}</span>;
  switch (p.type) {
    case "vprogress": {
      const pct = Math.round(interpolate(t, [0.05, at], [0, 100], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 2) }));
      return (
        <div style={{ ...CARD, padding: 30, display: "flex", alignItems: "center", gap: 28 }}>
          <Glyph g={p.emoji} size={120} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
            {label(p.text, 44)}{p.subtitle ? label(p.subtitle, 24, C.grey, 500) : null}
            {!done ? <div style={{ marginTop: 8, height: 40, borderRadius: 20, background: C.soft, position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: `${pct}%`, background: C.blue }} />
              <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_SANS, fontWeight: 800, fontSize: 20, color: pct > 55 ? "#fff" : C.blue }}>{pct}%</div></div>
              : <div style={{ marginTop: 8, alignSelf: "flex-start", padding: "8px 40px", borderRadius: 999, background: C.blue, color: "#fff", fontFamily: FONT_SANS, fontWeight: 800, fontSize: 24, transform: `scale(${0.7 + 0.3 * k})` }}>{p.cta ?? "OPEN"}</div>}
          </div>
        </div>);
    }
    case "vcard":
      return (
        <div style={{ ...CARD, padding: 30, display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <Glyph g={p.emoji} size={110} />
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}>{label(p.text, 42)}{p.subtitle ? label(p.subtitle, 22, C.grey, 500) : null}</div>
            {p.cta ? <div style={{ padding: "10px 30px", borderRadius: 999, background: done ? "#fff" : C.blue, border: `2px solid ${C.blue}`, color: done ? C.blue : "#fff", fontFamily: FONT_SANS, fontWeight: 800, fontSize: 24 }}>{done ? (p.chip ?? p.cta) : p.cta}</div> : null}
          </div>
          {p.uiItems?.length ? <div style={{ display: "flex", gap: 14 }}>{p.uiItems.map((it, i) => { const on = t >= (it.at ?? 99); return (
            <div key={i} style={{ flex: 1, textAlign: "center", padding: "12px 0", borderRadius: 999, border: `2px solid ${on ? C.blue : C.line}`, background: on ? C.blue : "transparent", color: on ? "#fff" : C.grey, fontFamily: FONT_SANS, fontWeight: 800, fontSize: 26 }}>{it.label}</div>); })}</div> : null}
        </div>);
    case "vcode":
      return (
        <div style={{ ...CARD, padding: 0, overflow: "hidden" }}>
          <div style={{ height: 46, display: "flex", alignItems: "center", gap: 9, padding: "0 20px", borderBottom: `1.5px solid ${C.line}` }}>
            {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <div key={c} style={{ width: 13, height: 13, borderRadius: 7, background: c }} />)}
            <span style={{ marginLeft: 10, fontFamily: "monospace", fontSize: 20, color: C.grey, flex: 1 }}>{p.subtitle ?? ""}</span>
            {p.chip ? <span style={{ padding: "3px 12px", borderRadius: 8, background: C.blue, color: "#fff", fontFamily: FONT_SANS, fontWeight: 800, fontSize: 16 }}>{p.chip}</span> : null}
          </div>
          <div style={{ padding: "16px 24px", display: "flex", flexDirection: "column", gap: 10 }}>
            {(p.uiItems ?? []).map((it, i) => {
              const a = it.at ?? 0.2 + i * 0.4; if (t < a) return null;
              const chars = Math.floor((t - a) * 70); const txt = it.label.slice(0, chars);
              return <div key={i} dir={isAr(it.label) ? "rtl" : "ltr"} style={{ fontFamily: isAr(it.label) ? FONT_AR : "monospace", fontSize: 26, fontWeight: it.sub === "hl" ? 800 : 500, color: it.sub === "hl" ? C.blue : C.ink,
                background: it.sub === "hl" ? C.soft : undefined, borderRadius: 8, padding: "2px 10px", textAlign: isAr(it.label) ? "right" : "left" }}>{txt}{chars < it.label.length ? "▍" : ""}</div>;
            })}
          </div>
        </div>);
    case "vlist":
      return (
        <div style={{ ...CARD, padding: "22px 30px", display: "flex", flexDirection: "column", gap: 12 }}>
          {(p.uiItems ?? []).map((it, i) => { const kk = appear(t, it.at ?? 0.2 + i * 0.3, fps); const strike = p.theme === "strike"; const hit = t >= (p.textAt ?? (it.at ?? 0) + 0.4); return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 18, opacity: kk }}>
              {it.emoji ? <Em g={it.emoji} size={44} /> : <div style={{ width: 38, height: 38, borderRadius: 10, background: hit && !strike ? C.green : C.soft, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 24 }}>{hit && !strike ? "✓" : ""}</div>}
              <span style={{ flex: 1, fontFamily: isAr(it.label) ? FONT_AR : FONT_SANS, fontWeight: 700, fontSize: 32, color: strike && hit ? C.grey : C.ink, textDecoration: strike && hit ? "line-through" : undefined }}>{it.label}</span>
              {strike && hit ? <span style={{ color: C.red, fontWeight: 900, fontSize: 34 }}>✗</span> : null}
            </div>); })}
        </div>);
    case "vswitch": {
      const [a, b, ...rest] = p.uiItems ?? [{ label: "Cloud" }, { label: "Local" }];
      const s = appear(t, at, fps);
      return (
        <div style={{ ...CARD, padding: 28, display: "flex", flexDirection: "column", gap: 18 }}>
          {p.text ? <div style={{ display: "flex", alignItems: "center", gap: 14 }}>{p.emoji ? <Em g={p.emoji} size={40} /> : null}{label(p.text, 32)}</div> : null}
          <div dir="ltr" style={{ position: "relative", height: 92, borderRadius: 46, background: C.soft, display: "flex" }}>
            <div style={{ position: "absolute", top: 7, bottom: 7, width: (PAGE_W - 56) / 2 - 7, left: 7 + s * ((PAGE_W - 56) / 2 - 7), borderRadius: 40, background: C.blue }} />
            {[a, b].map((it, i) => { const on = i === (s > 0.5 ? 1 : 0); return <div key={i} style={{ flex: 1, zIndex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, color: on ? "#fff" : C.grey, fontFamily: FONT_SANS, fontWeight: 800, fontSize: 32 }}>{it.emoji ? <Em g={it.emoji} size={34} /> : null}{it.label}</div>; })}
          </div>
          {p.subtitle ? <div dir="ltr" style={{ opacity: appear(t, at + 0.2, fps), display: "flex", gap: 12, padding: "14px 20px", borderRadius: 16, border: `1.5px solid ${C.line}`, fontFamily: "monospace", fontSize: 24 }}><span>📁</span><span style={{ flex: 1 }}>{p.subtitle}</span><span style={{ color: C.green, fontWeight: 900 }}>✓</span></div> : null}
          {rest.length ? <div style={{ display: "flex", gap: 12 }}>{rest.map((it, i) => <div key={i} style={{ opacity: appear(t, it.at ?? at + 0.4, fps), padding: "8px 18px", borderRadius: 999, background: "rgba(24,169,87,0.12)", color: C.green, fontFamily: FONT_SANS, fontWeight: 800, fontSize: 22 }}>✓ {it.label}</div>)}</div> : null}
        </div>);
    }
    case "vtree": {
      const items = p.uiItems ?? [];
      return (
        <div style={{ ...CARD, padding: 26, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
          <Em g={p.emoji ?? "📁"} size={110} />{label(p.text, 30)}
          <div style={{ display: "flex", gap: 22, marginTop: 8 }}>{items.map((it, i) => { const kk = appear(t, it.at ?? 0.3 + i * 0.3, fps); return (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, opacity: kk, transform: `translateY(${(1 - kk) * 30}px)` }}><Em g={it.emoji ?? "📂"} size={70} />{label(it.label, 22, C.ink, 700)}</div>); })}</div>
        </div>);
    }
    case "vstamp": {
      const ks = spring({ frame: Math.round((t - at) * fps), fps, config: { damping: 11, stiffness: 260, mass: 0.6 } });
      const col = p.theme === "ok" ? C.green : C.red;
      return (
        <div style={{ position: "relative" }}>
          <div style={{ ...CARD, padding: 28, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>{p.emoji ? <Em g={p.emoji} size={56} /> : null}{label(p.text, 36)}</div>
            {(p.uiItems ?? []).map((it, i) => <div key={i} style={{ display: "flex", alignItems: "center", gap: 14 }}><div style={{ width: 30, height: 30, borderRadius: 8, border: `2.5px solid ${C.line}` }} />{label(it.label, 26, C.ink, 600)}</div>)}
          </div>
          {t >= at - 0.05 ? <div style={{ position: "absolute", left: "50%", top: "50%", transform: `translate(-50%,-50%) rotate(-10deg) scale(${2 - ks})`, opacity: Math.min(1, ks * 1.5), padding: "10px 34px", border: `7px solid ${col}`, borderRadius: 18, color: col, background: "rgba(255,255,255,0.88)", fontFamily: isAr(p.chip ?? "") ? FONT_AR : FONT_SANS, fontWeight: 900, fontSize: 54, whiteSpace: "nowrap" }}>{p.chip}</div> : null}
        </div>);
    }
    case "vdrop": {
      const items = p.uiItems ?? []; const lands = items.map((it, i) => it.at ?? 0.5 + i * 0.3);
      const landed = lands.filter((l) => t >= l).length;
      return (
        <div style={{ ...CARD, padding: 24, height: 300, position: "relative", overflow: "hidden" }}>
          {items.map((it, i) => { const f = interpolate(t, [lands[i] - 0.45, lands[i]], [0, 1], { ...clamp, easing: (x) => x * x }); if (t < lands[i] - 0.45 || t > lands[i] + 0.05) return null; return (
            <div key={i} style={{ position: "absolute", left: PAGE_W / 2 - 40 + ((i % 3) - 1) * 110, top: 10 + f * 120, transform: `translateX(-50%) scale(${1 - f * 0.4})`, display: "flex", alignItems: "center", gap: 10, padding: "10px 18px", borderRadius: 14, background: C.card, border: `1.5px solid ${C.line}`, boxShadow: C.shadow, whiteSpace: "nowrap" }}>{it.emoji ? <Em g={it.emoji} size={34} /> : null}{label(it.label, 24, C.ink, 700)}</div>); })}
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 22, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
            <Em g={p.emoji ?? "📁"} size={120} />
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>{label(p.subtitle ?? p.text, 26)}{landed ? <span style={{ padding: "3px 14px", borderRadius: 999, background: C.blue, color: "#fff", fontFamily: FONT_SANS, fontWeight: 800, fontSize: 20 }}>+{landed}</span> : null}</div>
          </div>
        </div>);
    }
    case "vvoice": {
      const bars = Array.from({ length: 26 }, (_, i) => 0.25 + 0.75 * Math.abs(Math.sin(i * 1.7 + t * 9) * Math.cos(i * 0.6 - t * 4)));
      const g = appear(t, at, fps);
      return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <div dir="ltr" style={{ ...CARD, borderRadius: 60, padding: "18px 30px", display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ width: 60, height: 60, borderRadius: 30, background: C.red, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26 }}>▶</div>
            <div style={{ display: "flex", alignItems: "center", gap: 5, height: 60 }}>{bars.map((h, i) => <div key={i} style={{ width: 7, height: 60 * h, borderRadius: 4, background: C.blue }} />)}</div>
            {p.subtitle ? <span style={{ fontFamily: FONT_SANS, fontWeight: 800, fontSize: 22, color: C.blue, padding: "4px 14px", borderRadius: 999, background: C.soft }}>{p.subtitle}</span> : null}
          </div>
          {p.text ? <Rich text={p.text} size={52} /> : null}
          {p.chip ? <div style={{ ...CARD, padding: "18px 44px", transform: `scale(${1 + 0.35 * g})`, borderColor: g > 0.1 ? C.blue : C.line }}>{label(p.chip, 36, C.ink, 900)}</div> : null}
        </div>);
    }
    case "vtitle":
      return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          <Rich text={p.text} size={96} />
          {p.uiItems?.length ? <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>{p.uiItems.map((it, i) => { const kk = appear(t, it.at ?? 0.3 + i * 0.25, fps); return (
            <div key={i} style={{ ...CARD, borderRadius: 999, padding: "12px 24px", display: "flex", alignItems: "center", gap: 10, opacity: kk, transform: `scale(${0.7 + 0.3 * kk})` }}>{it.emoji ? <Em g={it.emoji} size={32} /> : null}{label(it.label, 28, C.ink, 700)}</div>); })}</div> : null}
        </div>);
    case "vhead": {   // section header of the scrolling page: number chip + big title + blue italic line
      const kk = appear(t, 0, fps);
      return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, paddingTop: 10 }}>
          {p.chip ? <div style={{ padding: "6px 18px", borderRadius: 999, background: C.blue, color: "#fff", fontFamily: FONT_SANS, fontWeight: 800, fontSize: 22, letterSpacing: 1.5, transform: `scale(${0.6 + 0.4 * kk})` }}>{p.chip}</div> : null}
          <Rich text={p.text} size={84} />
          {p.subtitle ? <div style={{ opacity: appear(t, 0.15, fps) }}><Rich text={`*${p.subtitle}*`} size={58} /></div> : null}
        </div>);
    }
    default:
      return null;
  }
};

/** vpage theme "scroll-page" (Karim 8 Dec: "the scrolling of ALL the page like the ref video, not just a motion"):
 *  the video is one tall page made of full-screen sections (a new section starts at each vhead item). Inside a
 *  section the cards appear one under the other around the middle of the screen; when the next section starts, the
 *  WHOLE page (cards, titles, grid) scrolls up by one screen, so the old part leaves through the top and the new one
 *  comes in from the bottom, with a little motion blur. The subtitle line and the rail stay fixed on top. */
const VFullPage: React.FC<SceneP> = (p) => {
  const { fps, width, height } = useVideoConfig();
  const frame = useCurrentFrame();
  const t = frame / fps;
  const a = React.useContext(AreaCtx);
  const P = usePal();
  const items = p.scenes ?? [];
  const from = (it: BrollProps, i: number) => it.from ?? i * 1.2;
  const gap = 28;
  // sections: a new one at every vhead (the first items before any vhead are section 0)
  const sec: number[] = []; let k = 0;
  items.forEach((it, i) => { if (it.type === "vhead" && i > 0) k++; sec.push(k); });
  const nSec = k + 1;
  const secStart = Array.from({ length: nSec }, (_, s) => from(items[sec.indexOf(s)], sec.indexOf(s)));
  // y of each item inside its section
  const ys: number[] = []; const accBy: number[] = Array(nSec).fill(0);
  items.forEach((it, i) => { ys.push(accBy[sec[i]]); accBy[sec[i]] += itemH(it) + gap; });
  const zoneTop = height * (a.top ?? 0.27), zoneBot = height * (a.bottom ?? 0.745), zone = zoneBot - zoneTop;
  // inner offset of a section once its first n items are shown: centred in the zone, pushed up when it overflows
  const innerFor = (s: number, n: number) => {
    const idx = items.map((_, i) => i).filter((i) => sec[i] === s).slice(0, Math.max(1, n));
    const last = idx[idx.length - 1]; const vis = ys[last] + itemH(items[last]);
    return zoneTop + Math.min((zone - vis) / 2, zone * 0.97 - vis);
  };
  // 9 Dec (Karim: "just the scrolling of pages"): each section is laid out once, centred for ALL its cards; the cards
  // appear in place and nothing inside the page moves, only the page scroll between sections
  const innerAt = (s: number) => innerFor(s, items.filter((_, i) => sec[i] === s).length);
  // camera: one full screen per section, a quick eased scroll at each section start
  const camAt = (tt: number) => secStart.reduce((c, st, s) => (s === 0 ? c : c + height * spring({ frame: Math.round((tt - st + 0.05) * fps), fps, config: { damping: 24, stiffness: 200, mass: 0.75 } })), 0);
  const cam = camAt(t);
  const left = width * a.left + (width * (a.right - a.left) - PAGE_W) / 2;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ backgroundColor: P.bg, backgroundImage: `linear-gradient(${P.grid} 1.5px, transparent 1.5px), linear-gradient(90deg, ${P.grid} 1.5px, transparent 1.5px)`,
        backgroundSize: "54px 54px", backgroundPosition: `0px ${(-cam) % 54}px` }} />
      <div style={{ position: "absolute", left: 0, top: 0, width, height, }}>
        <div style={{ position: "absolute", left: 0, top: -cam, width, height: height * nSec }}>
          {Array.from({ length: nSec }, (_, s) => {
            if (t < secStart[s] - 0.05 || Math.abs(s * height - cam) > height * 1.05) return null;   // only what is on screen
            const inner = innerAt(s);
            return (
              <div key={s} style={{ position: "absolute", left, top: s * height + inner, width: PAGE_W }}>
                {items.map((it, i) => {
                  if (sec[i] !== s) return null;
                  const st = from(it, i); if (t < st) return null;
                  const kk = spring({ frame: Math.round((t - st) * fps), fps, config: { damping: 18, stiffness: 240, mass: 0.6 } });
                  return (
                    <div key={i} style={{ position: "absolute", left: 0, top: ys[i], width: PAGE_W, opacity: kk, transform: `scale(${0.96 + 0.04 * kk})` }}>
                      <PageItem p={it} t={t - st} />
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const VPage: React.FC<SceneP> = (p) => {
  if (p.theme === "scroll-page") return <VFullPage {...p} />;   // the whole page scrolls, one screen per part
  const { fps, width, height } = useVideoConfig();
  const frame = useCurrentFrame();
  const t = frame / fps;
  const a = React.useContext(AreaCtx);
  const items = p.scenes ?? [];
  const from = (it: BrollProps, i: number) => it.from ?? i * 1.2;
  const view = height * (a.bottom - a.top);
  const gap = 26;
  // y of each item on the page, and how far the page has scrolled (the newest item sits in the lower part of the view)
  const ys: number[] = []; let acc = 0;
  items.forEach((it) => { ys.push(acc); acc += itemH(it) + gap; });
  // page offset with n items shown: centred while they fit, then the newest item is kept near the bottom of the view
  const offFor = (n: number) => { if (n <= 0) return view / 2; const vis = ys[n - 1] + itemH(items[n - 1]); return Math.min((view - vis) / 2, view * 0.92 - vis); };
  const cont = (p.theme ?? "").startsWith("scroll");   // one page for the whole video: fast scroll part to part, no scatter
  const ownGrid = p.theme === "scroll";                   // "scroll-docked" (headline look): the header stays on top, no grid layer
  const offAt = (tt: number) => {
    let o = offFor(1);
    items.forEach((it, i) => {
      if (tt < from(it, i) || i === 0) return;
      const k = spring({ frame: Math.round((tt - from(it, i)) * fps), fps, config: cont ? { damping: 22, stiffness: 210, mass: 0.8 } : { damping: 18, stiffness: 120, mass: 0.9 } });
      o = offFor(i) + (offFor(i + 1) - offFor(i)) * k;
    });
    return o;
  };
  const off = offAt(t);
  const scroll = -off;
  const speed = Math.abs(off - offAt(t - 1 / fps));                  // px per frame: blur the page on fast scrolls
  const blur = cont ? Math.min(7, Math.max(0, speed - 6) * 0.22) : 0;
  const exitK = cont ? 0 : interpolate(t, [p.duration - 0.35, p.duration], [0, 1], clamp);   // the cards scatter away
  const last = items.reduce((n, it, i) => (t >= from(it, i) ? i : n), -1);
  const P = usePal();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {ownGrid ? <AbsoluteFill style={{ backgroundColor: P.bg, backgroundImage: `linear-gradient(${P.grid} 1.5px, transparent 1.5px), linear-gradient(90deg, ${P.grid} 1.5px, transparent 1.5px)`,
        backgroundSize: "54px 54px", backgroundPosition: `0px ${(-scroll) % 54}px`, opacity: appear(t, 0, fps) }} /> : null}
      <div style={{ position: "absolute", left: width * a.left + (width * (a.right - a.left) - PAGE_W) / 2, top: height * a.top, width: PAGE_W, height: view, overflow: cont ? "hidden" : "visible", filter: blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined,
        // continuous page: cards leave under a soft fade at the top (they never reach the subtitle line)
        ...(cont ? { WebkitMaskImage: "linear-gradient(to bottom, transparent 0, #000 90px, #000 calc(100% - 40px), transparent 100%)", maskImage: "linear-gradient(to bottom, transparent 0, #000 90px, #000 calc(100% - 40px), transparent 100%)" } : {}) }}>
        <div style={{ position: "absolute", left: 0, top: -scroll, width: PAGE_W }}>
          {items.map((it, i) => {
            const st = from(it, i); if (t < st) return null;
            const k = spring({ frame: Math.round((t - st) * fps), fps, config: { damping: 15, stiffness: 190, mass: 0.7 } });
            const older = last - i;   // items far above get a little lighter
            const dir = i % 2 ? 1 : -1;
            return (
              <div key={i} style={{ position: "absolute", left: 0, top: ys[i], width: PAGE_W, opacity: k * (older >= 2 ? 0.55 : 1) * (1 - exitK),
                transform: `translate(${dir * exitK * 900}px, ${(1 - k) * 60 - exitK * 160}px) scale(${0.94 + 0.06 * k}) rotate(${dir * exitK * 14}deg)` }}>
                <PageItem p={it} t={t - st} />
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const VoiceBroll: React.FC<SceneP & { avatar?: string; mode?: "headline" | "rail"; area?: typeof VOICE.area }> = (p) => {
  const parent = usePal();
  const inner = <VoiceScene {...p} />;
  return (
    <AreaCtx.Provider value={p.area ?? (p.mode === "rail" ? VOICE.area : p.dock === "top" ? { ...VOICE.hArea, top: 0.335 }
      : p.dock === "bottom" ? { ...VOICE.hArea, bottom: 0.655 } : VOICE.hArea)}>
      {p.theme === "dark" && !parent.dark ? <PalCtx.Provider value={DARK}>{inner}</PalCtx.Provider> : inner}
    </AreaCtx.Provider>
  );
};

const VoiceScene: React.FC<SceneP & { avatar?: string }> = (p) => {
  switch (p.type) {
    case "vhead": return <VHead {...p} />;
    case "vlevel": return <VLevel {...p} />;
    case "vtitle": return <VTitle {...p} />;
    case "vcard": return <VCard {...p} />;
    case "vlist": return <VList {...p} />;
    case "vtree": return <VTree {...p} />;
    case "vnetwork": return <VNetwork {...p} />;
    case "vcode": return <VCode {...p} />;
    case "vsteps": return <VSteps {...p} />;
    case "vtiles": return <VTiles {...p} />;
    case "vprofile": return <VProfile {...p} />;
    case "vprogress": return <VProgress {...p} />;
    case "vswitch": return <VSwitch {...p} />;
    case "vstamp": return <VStamp {...p} />;
    case "vdrop": return <VDrop {...p} />;
    case "vvoice": return <VVoice {...p} />;
    case "vshot": return <VShot {...p} />;
    case "vshow": return <VShow {...p} />;
    case "vpage": return <VPage {...p} />;
    default: return null;   // vchapter: drawn by the rail
  }
};

export type { UiItem };
