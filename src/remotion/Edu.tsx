// Style 2 v2 (Karim 2026-11-02, @klifi.karim education / AI news): the format of the reels he picked
// (@kraiem.ai DfK27I2BKpo, @salmanalfares00 De_cd3siPzh, @sferro21 DfANcs9SxqJ) - the format only, never their content:
//  - face beats: Karim's real video (never edited, only moved down) in the lower half, fading into a soft pastel stage;
//    a headline and the tool / site in a card float above his head; one clean caption line between them.
//  - scene beats: his face goes away and the voice runs over a full-screen motion scene (the v* scenes of Voice.tsx:
//    UI cards, counters, lists, code…), caption under the scene. layout "half" on a v* scene = over the face instead.
import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, Video, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { BrollProps } from "../lib/types";
import { FONT_AR, FONT_SANS, FONT_SERIF } from "./fonts";
import { DARK, LIGHT } from "./Voice";

export const EDU = {
  eyes: 0.69,                         // where his eyes sit (fraction of the height) on face beats
  fade: 0.11,                          // height of the fade at the top of the video
  head: 0.115,                         // headline centre
  card: { top: 0.19, height: 0.215, side: 0.1 },
  capFace: 0.43,                      // caption between the card and his head
  capScene: 0.765,                     // caption under a full-screen scene
  sceneArea: { top: 0.15, bottom: 0.69, left: 0.08, right: 0.92 },
  halfArea: { top: 0.065, bottom: 0.39, left: 0.06, right: 0.94 },   // a v* scene over his face (layout "half")
};
const isAr = (s: string) => /[؀-ۿ]/.test(s);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const mix = (a: number[], b: number[], k: number) => a.map((x, i) => Math.round(x + (b[i] - x) * k));

/** Soft pastel stage (light) whose glow slowly changes colour (mint → lavender → peach); dark for dark scenes. */
export const EduStage: React.FC<{ dark?: boolean }> = ({ dark }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const P = dark ? DARK : LIGHT;
  const hues = [[190, 240, 220], [214, 205, 255], [255, 222, 204], [205, 228, 255]];
  const ph = (frame / fps / 7) % hues.length, i = Math.floor(ph);
  const c1 = mix(hues[i], hues[(i + 1) % hues.length], ph - i), c2 = mix(hues[(i + 2) % hues.length], hues[(i + 3) % hues.length], ph - i);
  const a = dark ? 0.16 : 0.75;
  return (
    <AbsoluteFill style={{ background: P.bg }}>
      <AbsoluteFill style={{ background: `radial-gradient(70% 38% at 18% 12%, rgba(${c1},${a}), transparent 70%), radial-gradient(70% 40% at 85% 40%, rgba(${c2},${a * 0.8}), transparent 70%)` }} />
      <AbsoluteFill style={{ backgroundImage: `linear-gradient(${P.grid} 1px, transparent 1px), linear-gradient(90deg, ${P.grid} 1px, transparent 1px)`, backgroundSize: "54px 54px", opacity: dark ? 0.8 : 0.45 }} />
      {dark ? <AbsoluteFill style={{ background: "radial-gradient(60% 18% at 30% 104%, rgba(255,122,60,0.35), transparent 70%), radial-gradient(60% 18% at 72% 104%, rgba(91,140,255,0.4), transparent 70%)" }} /> : null}
    </AbsoluteFill>
  );
};

/** His video moved down so the eyes sit at EDU.eyes, the top edge fading into the stage. */
export const EduFace: React.FC<{ ay: number; children: React.ReactNode }> = ({ ay, children }) => {
  const { height } = useVideoConfig();
  const dy = Math.max(0, (EDU.eyes - ay) * height);
  const f0 = dy / height, f1 = f0 + EDU.fade;
  const mask = `linear-gradient(to bottom, transparent ${f0 * 100}%, black ${f1 * 100}%)`;
  return (
    <AbsoluteFill>
      <EduStage />
      <AbsoluteFill style={{ WebkitMaskImage: mask, maskImage: mask }}>
        <AbsoluteFill style={{ transform: `translateY(${dy}px)` }}>{children}</AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Headline with **highlight** (white on a blue pill); other Latin words in blue italic serif. One span per word. */
const Headline: React.FC<{ text: string; size: number; t: number; fps: number }> = ({ text, size, t, fps }) => {
  const parts = text.split(/(\*\*[^*]+\*\*)/).filter(Boolean).flatMap((p) => {
    const hi = p.startsWith("**");
    return [{ w: hi ? p.slice(2, -2) : p, hi }];
  }).flatMap(({ w, hi }) => (hi ? [{ w, hi }] : w.split(/\s+/).filter(Boolean).map((x) => ({ w: x, hi: false }))));
  // keep consecutive Latin words together in an Arabic line ("les clients", not "clients les")
  const rtl = isAr(text);
  const runs: { w: string; hi: boolean }[] = [];
  parts.forEach((p) => { const l = runs[runs.length - 1]; if (rtl && l && !p.hi && !l.hi && !isAr(p.w) && !isAr(l.w)) l.w += ` ${p.w}`; else runs.push({ ...p }); });
  return (
    <div dir={rtl ? "rtl" : "ltr"} style={{ fontSize: size, lineHeight: 1.3, textAlign: "center", color: LIGHT.ink, textWrap: "balance" } as React.CSSProperties}>
      {runs.map(({ w, hi }, i) => {
        const k = interpolate((t - i * 0.06) * fps, [0, 7], [0, 1], clamp);
        const ar = isAr(w);
        const base: React.CSSProperties = { display: "inline-block", unicodeBidi: "isolate", opacity: k, filter: k < 1 ? `blur(${(1 - k) * 8}px)` : undefined, transform: `translateY(${(1 - k) * 12}px)` };
        const style: React.CSSProperties = hi
          ? { ...base, background: LIGHT.blue, color: "#fff", borderRadius: size * 0.2, padding: `0 ${size * 0.22}px`, fontFamily: ar ? FONT_AR : FONT_SERIF, fontStyle: ar ? undefined : "italic",
              fontWeight: ar ? 900 : 400, fontSize: ar ? size : size * 1.1, boxShadow: "0 12px 30px rgba(47,107,255,0.35)" }
          : ar ? { ...base, fontFamily: FONT_AR, fontWeight: 900 }
          : { ...base, fontFamily: FONT_SERIF, fontStyle: "italic", fontWeight: 400, color: LIGHT.blue, fontSize: size * 1.12 };
        return <React.Fragment key={i}>{i ? " " : null}<span dir={ar ? "rtl" : "ltr"} style={style}>{w}</span></React.Fragment>;
      })}
    </div>
  );
};

/** Face beat: the headline on top and, with media, the tool / site in a light window card above his head. */
export const EduHead: React.FC<BrollProps & { duration: number; preview?: boolean }> = (p) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const end = Math.round(p.duration * fps);
  const exit = interpolate(frame, [end - 5, end], [1, 0], clamp);
  const enter = spring({ frame: frame - 4, fps, config: { damping: 15, stiffness: 160 } });
  const c = EDU.card;
  const V = p.preview ? Video : OffthreadVideo;
  const isVideo = !!p.media && /\.(mp4|webm|mov)(\?|$)/i.test(p.media);
  const size = 66 * (width / 1080);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: exit }}>
      <div style={{ position: "absolute", left: width * 0.06, right: width * 0.06, top: height * (p.media ? EDU.head : 0.2) - size * 0.7 }}>
        <Headline text={p.text} size={p.media ? size : size * 1.3} t={t} fps={fps} />
        {!p.media && p.subtitle ? <div dir={isAr(p.subtitle) ? "rtl" : "ltr"} style={{ marginTop: 18, textAlign: "center", fontFamily: isAr(p.subtitle) ? FONT_AR : FONT_SANS, fontWeight: 800,
          fontSize: size * 0.58, color: LIGHT.grey, opacity: interpolate(frame, [8, 16], [0, 1], clamp) }}>{p.subtitle}</div> : null}
      </div>
      {p.media ? (
        <div style={{ position: "absolute", left: width * c.side, right: width * c.side, top: height * c.top, height: height * c.height, borderRadius: 26, overflow: "hidden", background: "#fff",
          border: `1.5px solid ${LIGHT.line}`, boxShadow: "0 30px 70px rgba(20,30,60,0.18), 0 0 0 6px rgba(255,255,255,0.6)", display: "flex", flexDirection: "column",
          transform: `translateY(${(1 - enter) * 50}px) scale(${0.92 + 0.08 * enter})`, opacity: enter }}>
          <div style={{ height: 40, flexShrink: 0, background: "#F4F6FA", display: "flex", alignItems: "center", gap: 8, padding: "0 16px", borderBottom: `1px solid ${LIGHT.line}` }}>
            {["#FF5F57", "#FEBC2E", "#28C840"].map((k) => <span key={k} style={{ width: 12, height: 12, borderRadius: 6, background: k }} />)}
            {p.subtitle ? <span style={{ flex: 1, textAlign: "center", fontFamily: FONT_SANS, fontWeight: 600, fontSize: 17, color: LIGHT.grey }}>{p.subtitle}</span> : null}
          </div>
          <div style={{ flex: 1, position: "relative", background: "#000" }}>
            {isVideo
              ? <V src={p.media} muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: p.mediaFit ?? "cover", objectPosition: "top" }} />
              : <Img src={p.media!} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: p.mediaFit ?? "cover", objectPosition: "top" }} />}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/* ---------- Style 2 v3 "stack" (Karim 2026-11-12) ----------
 * From the reels that perform best in his niche (@trabelsi.omaar 436K, @moujtabakhalifa 3.9M, @salmanalfares00 239K,
 * @kraiem.ai): the format only, never their content or look.
 *  - his face stays on screen almost the whole time, full width in the bottom half;
 *  - the top half is a motion panel (the tool, its numbers, its list, its code) that changes every ~2 s;
 *  - one caption line on the seam between them: the words as said, ONE word in a solid blue box, an optional small
 *    English line under it;
 *  - with nothing in the top panel the face goes back to full screen (breathing beats, the punchline, the CTA);
 *  - the CTA is a comment bar typing the keyword (vcomment), on his chest, never on his face.
 * Dark navy stage with Karim's blue (#2F6BFF); a v* scene with theme "light" draws its cards light. */
export const STACK = {
  eyes: 0.735,                      // where his eyes sit while the top panel is on
  fade: 0.1,
  area: { top: 0.05, bottom: 0.395, left: 0.055, right: 0.945 },  // the top motion panel (its bottom stays clear of the seam caption)
  seam: 0.475,                      // caption between the panel and his head
  capFull: 0.765,                   // caption on the chest when the face is full screen
  ink: "#F4F7FF", blue: "#2F6BFF", navy: "#070B16",
};

/** Dark navy stage behind the top panel: soft blue glow and a faint grid. */
export const StackStage: React.FC = () => (
  <AbsoluteFill style={{ background: STACK.navy }}>
    <AbsoluteFill style={{ background: "radial-gradient(80% 30% at 50% 6%, rgba(47,107,255,0.30), transparent 70%), radial-gradient(60% 25% at 85% 40%, rgba(120,90,255,0.16), transparent 70%)" }} />
    <AbsoluteFill style={{ backgroundImage: "linear-gradient(rgba(91,140,255,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(91,140,255,0.07) 1px, transparent 1px)", backgroundSize: "54px 54px" }} />
  </AbsoluteFill>
);

/** k = 0 full-screen face, 1 = face in the bottom half (moved down so the eyes sit at STACK.eyes, top edge faded).
 *  His video is only moved, never edited. */
export const StackFace: React.FC<{ ay: number; k: number; children: React.ReactNode }> = ({ ay, k, children }) => {
  const { height } = useVideoConfig();
  const dy = k * Math.max(0, (STACK.eyes - ay) * height);
  const f0 = dy / height, f1 = f0 + STACK.fade * k;
  const mask = k > 0.001 ? `linear-gradient(to bottom, transparent ${f0 * 100}%, black ${f1 * 100}%)` : undefined;
  return (
    <AbsoluteFill>
      <StackStage />
      <AbsoluteFill style={{ WebkitMaskImage: mask, maskImage: mask }}>
        <AbsoluteFill style={{ transform: `translateY(${dy}px)` }}>{children}</AbsoluteFill>
      </AbsoluteFill>
      {/* thin glow on the seam */}
      <div style={{ position: "absolute", left: "12%", right: "12%", top: (f0 + STACK.fade * 0.35 * k) * height, height: 2, opacity: 0.55 * k,
        background: "linear-gradient(90deg, transparent, rgba(91,140,255,0.9), transparent)", filter: "blur(1px)" }} />
    </AbsoluteFill>
  );
};

/** How "stacked" the frame is at time t: 1 inside a top-panel item, 0 outside; gaps under 0.7 s stay stacked. */
export function stackK(items: { start: number; end: number }[], t: number, ramp = 0.22) {
  const iv = [...items].sort((a, b) => a.start - b.start).reduce<{ start: number; end: number }[]>((acc, x) => {
    const l = acc[acc.length - 1];
    if (l && x.start - l.end < 0.7) l.end = Math.max(l.end, x.end); else acc.push({ start: x.start, end: x.end });
    return acc;
  }, []);
  let k = 0;
  for (const b of iv) {
    const up = Math.min(1, Math.max(0, (t - (b.start - ramp)) / ramp));
    const down = Math.min(1, Math.max(0, (b.end + ramp - t) / ramp));
    k = Math.max(k, Math.min(up, down));
  }
  return k * k * (3 - 2 * k);           // smoothstep
}

/** Title on the dark stage: white, **word** in a solid blue box, Latin words in the italic serif. */
const StackTitle: React.FC<{ text: string; size: number; t: number; fps: number }> = ({ text, size, t, fps }) => {
  const rtl = isAr(text);
  const parts = text.split(/(\*\*[^*]+\*\*)/).filter(Boolean).flatMap((p) => p.startsWith("**") ? [{ w: p.slice(2, -2), hi: true }]
    : p.split(/\s+/).filter(Boolean).map((w) => ({ w, hi: false })));
  const runs: { w: string; hi: boolean }[] = [];
  parts.forEach((p) => { const l = runs[runs.length - 1]; if (rtl && l && !p.hi && !l.hi && !isAr(p.w) && !isAr(l.w)) l.w += ` ${p.w}`; else runs.push({ ...p }); });
  return (
    <div dir={rtl ? "rtl" : "ltr"} style={{ fontSize: size, lineHeight: 1.3, textAlign: "center", color: STACK.ink, textWrap: "balance" } as React.CSSProperties}>
      {runs.map(({ w, hi }, i) => {
        const k = interpolate((t - i * 0.06) * fps, [0, 7], [0, 1], clamp);
        const ar = isAr(w);
        const base: React.CSSProperties = { display: "inline-block", unicodeBidi: "isolate", opacity: k, filter: k < 1 ? `blur(${(1 - k) * 8}px)` : undefined, transform: `translateY(${(1 - k) * 12}px)`,
          fontFamily: ar ? FONT_AR : FONT_SERIF, fontWeight: ar ? 900 : 400, fontStyle: ar ? undefined : "italic", fontSize: ar ? size : size * 1.1 };
        const style: React.CSSProperties = hi
          ? { ...base, background: STACK.blue, color: "#fff", borderRadius: size * 0.18, padding: `0 ${size * 0.2}px`, boxShadow: "0 0 30px rgba(47,107,255,0.55)" }
          : ar ? base : { ...base, color: "#8FB0FF" };
        return <React.Fragment key={i}>{i ? " " : null}<span dir={ar ? "rtl" : "ltr"} style={style}>{w}</span></React.Fragment>;
      })}
    </div>
  );
};

/** A screen beat in the top panel: a short title, then the tool (clip or screenshot) in a dark window card.
 *  No media = a big title card in the panel. */
export const StackHead: React.FC<BrollProps & { duration: number; preview?: boolean }> = (p) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const end = Math.round(p.duration * fps);
  const exit = interpolate(frame, [end - 5, end], [1, 0], clamp);
  const enter = spring({ frame: frame - 3, fps, config: { damping: 15, stiffness: 160 } });
  const a = STACK.area;
  const V = p.preview ? Video : OffthreadVideo;
  const isVideo = !!p.media && /\.(mp4|webm|mov)(\?|$)/i.test(p.media);
  const size = 58 * (width / 1080);
  const titleH = p.media ? size * 1.9 : 0;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: exit }}>
      <div style={{ position: "absolute", left: width * 0.06, right: width * 0.06, top: height * (p.media ? a.top + 0.01 : 0.17) }}>
        <StackTitle text={p.text} size={p.media ? size : size * 1.45} t={frame / fps} fps={fps} />
        {!p.media && p.subtitle ? <div dir={isAr(p.subtitle) ? "rtl" : "ltr"} style={{ marginTop: 22, textAlign: "center", fontFamily: isAr(p.subtitle) ? FONT_AR : FONT_SANS, fontWeight: 700,
          fontSize: size * 0.62, color: "rgba(220,228,255,0.7)", opacity: interpolate(frame, [8, 16], [0, 1], clamp) }}>{p.subtitle}</div> : null}
      </div>
      {p.media ? (
        <div style={{ position: "absolute", left: width * a.left, right: width * (1 - a.right), top: height * a.top + titleH, bottom: height * (1 - a.bottom), borderRadius: 24, overflow: "hidden",
          background: "#0F1524", border: "1.5px solid rgba(91,140,255,0.45)", boxShadow: "0 0 0 1px rgba(91,140,255,0.15), 0 0 40px rgba(47,107,255,0.35), 0 30px 60px rgba(0,0,0,0.5)",
          display: "flex", flexDirection: "column", transform: `translateY(${(1 - enter) * 40}px) scale(${0.94 + 0.06 * enter})`, opacity: enter }}>
          <div style={{ height: 38, flexShrink: 0, background: "#131A2B", display: "flex", alignItems: "center", gap: 8, padding: "0 16px", borderBottom: "1px solid rgba(91,140,255,0.2)" }}>
            {["#FF5F57", "#FEBC2E", "#28C840"].map((k) => <span key={k} style={{ width: 11, height: 11, borderRadius: 6, background: k }} />)}
            {p.subtitle ? <span style={{ flex: 1, textAlign: "center", fontFamily: FONT_SANS, fontWeight: 600, fontSize: 17, color: "rgba(200,212,240,0.75)" }}>{p.subtitle}</span> : null}
          </div>
          <div style={{ flex: 1, position: "relative", background: "#000" }}>
            {isVideo
              ? <V src={p.media} muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: p.mediaFit ?? "cover", objectPosition: "top" }} />
              : <Img src={p.media!} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: p.mediaFit ?? "cover", objectPosition: "top" }} />}
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** Seam caption: the words appear as said, ONE word in a solid blue box (hl, else the Latin word, else the longest),
 *  an optional small English line (en) under it. */
export const StackCaption: React.FC<{ text: string; words: { text: string; start: number; end: number }[]; start: number; hl?: number[]; en?: string; y: number; size?: number }> = (p) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = p.start + frame / fps;
  const words = p.words.length ? p.words : [{ text: p.text, start: p.start, end: p.start + 1 }];
  const ar = isAr(p.text);
  const size = (p.size ?? 52) * (width / 1080);
  const pick = (): number => {
    if (p.hl?.length) return p.hl[0];
    const lat = words.findIndex((w) => !isAr(w.text) && /[\p{L}\d]/u.test(w.text));
    if (lat >= 0) return lat;
    return words.reduce((b, w, i) => (w.text.length > words[b].text.length ? i : b), 0);
  };
  const box = pick();
  const enK = interpolate((t - words[0].start) * fps, [2, 9], [0, 1], clamp);
  const shadow = "0 2px 14px rgba(0,0,0,0.65), 0 0 2px rgba(0,0,0,0.8)";
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: width * 0.07, right: width * 0.07, top: height * p.y - size * 0.8, display: "flex", flexDirection: "column", alignItems: "center", gap: size * 0.12 }}>
        <div dir={ar ? "rtl" : "ltr"} style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", columnGap: size * 0.24, rowGap: size * 0.12 }}>
          {words.map((w, i) => {
            const k = interpolate((t - w.start) * fps, [-1, 4], [0, 1], clamp);
            if (k <= 0) return null;
            const wAr = isAr(w.text), hi = i === box;
            const bk = interpolate((t - w.start) * fps, [0, 5], [0, 1], clamp);
            return <span key={i} dir={wAr ? "rtl" : "ltr"} style={{ display: "inline-block", unicodeBidi: "isolate", opacity: k, transform: `translateY(${(1 - k) * 8}px) scale(${hi ? 0.9 + 0.1 * bk : 1})`,
              fontFamily: wAr ? FONT_AR : FONT_SANS, fontWeight: wAr ? 900 : 800, fontSize: size, lineHeight: 1.22, color: "#fff",
              ...(hi ? { background: `rgba(47,107,255,${bk})`, borderRadius: size * 0.16, padding: `0 ${size * 0.18}px`, boxShadow: `0 0 26px rgba(47,107,255,${0.5 * bk})` } : { textShadow: shadow }) }}>{w.text}</span>;
          })}
        </div>
        {p.en ? <div style={{ fontFamily: FONT_SANS, fontWeight: 600, fontSize: size * 0.42, color: "rgba(225,232,255,0.85)", textShadow: shadow, opacity: enK, textAlign: "center" }}>{p.en}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

/** CTA: a comment bar on his chest that types the keyword (text), with an optional label (subtitle) and a heart pop. */
export const StackComment: React.FC<{ text: string; subtitle?: string; duration: number; y?: number; onLight?: boolean }> = ({ text, subtitle, duration, y = 0.6, onLight }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const end = Math.round(duration * fps);
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 170 } });
  const exit = interpolate(frame, [end - 6, end], [1, 0], clamp);
  const typed = Math.floor(interpolate(frame, [8, 8 + text.length * 3], [0, text.length], clamp));
  const sent = spring({ frame: frame - (12 + text.length * 3), fps, config: { damping: 10, stiffness: 200 } });
  const caret = typed < text.length && Math.floor(frame / 8) % 2 === 0;
  const w = width * 0.78, h = 112 * (width / 1080);
  return (
    <AbsoluteFill style={{ pointerEvents: "none", opacity: exit }}>
      <div style={{ position: "absolute", left: (width - w) / 2, width: w, top: height * y, transform: `translateY(${(1 - enter) * 60}px) scale(${0.9 + 0.1 * enter})`, opacity: enter,
        display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        {subtitle ? <div dir={isAr(subtitle) ? "rtl" : "ltr"} style={{ fontFamily: isAr(subtitle) ? FONT_AR : FONT_SANS, fontWeight: 800, fontSize: 40 * (width / 1080), color: onLight ? "#0E1116" : "#fff",
          textShadow: onLight ? undefined : "0 2px 14px rgba(0,0,0,0.6)" }}>{subtitle}</div> : null}
        <div style={{ width: "100%", height: h, borderRadius: h / 2, background: "rgba(255,255,255,0.97)", boxShadow: "0 20px 50px rgba(0,0,0,0.35), 0 0 0 3px rgba(47,107,255,0.6)",
          display: "flex", alignItems: "center", gap: 18, padding: `0 ${h * 0.3}px` }}>
          <div style={{ width: h * 0.62, height: h * 0.62, borderRadius: "50%", background: "linear-gradient(135deg,#2F6BFF,#7A5CFF)", flexShrink: 0 }} />
          <div style={{ flex: 1, fontFamily: FONT_SANS, fontWeight: 800, fontSize: h * 0.4, color: "#0E1116", letterSpacing: 1 }}>
            {typed ? text.slice(0, typed) : <span style={{ color: "#9AA0AA", fontWeight: 500 }}>Add a comment…</span>}{caret ? <span style={{ color: STACK.blue }}>|</span> : null}
          </div>
          <div style={{ fontSize: h * 0.42, transform: `scale(${0.6 + 0.6 * sent})`, opacity: Math.min(1, sent * 1.5), color: "#FF3B5C" }}>♥</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
