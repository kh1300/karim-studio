import React from "react";
import {
  AbsoluteFill, Audio, Freeze, OffthreadVideo, Sequence, Video, interpolate, spring, useCurrentFrame, useVideoConfig,
} from "remotion";
import { projectDuration, type CaptionProps, type EffectProps, type IconProps, type Item, type Project, type ZoomProps } from "../lib/types";
import { Broll } from "./Broll";
import { GlossyTile } from "./Scenes";
import { FaceBox, SPLIT } from "./Split";
import { VoiceBroll, VoiceCaption, VoiceChrome, VoicePal, VoiceStage, isDarkAt } from "./Voice";
import { EDU, EduFace, EduHead, EduStage, STACK, StackCaption, StackComment, StackFace, StackHead, stackK } from "./Edu";
import { FONT_AR, FONT_LAT } from "./fonts";
import { DEFAULT_TEMPLATE, TEMPLATES, emojiFor, keyWordIndex, type CaptionTemplate } from "./templates";

export interface MainProps {
  project: Project;
  base: string;        // http://localhost:8765
  style: StyleConfig;
  preview: boolean;    // true = proxy video, false = master (export)
  voiceEnv?: number[]; // cleaned-voice loudness, 50 values per SOURCE second (waveform.json): ducks the sound effects
  faces?: Face[];      // smoothed face track (faces.json, SOURCE seconds): the face light follows it
  hires?: boolean;     // 4K export: play the 4K master
}

interface Face { t: number; x: number; y: number; w: number }

export interface StyleConfig {
  captions: { size: number; color: string; activeColor: string; stroke: number; shadow: string; y: number; popMs: number };
  color: { contrast: number; saturation: number; warmth: number };
  icons: { size: number };
  audio: { sfxDb: number };
  [k: string]: unknown;
}

const sec = (s: number, fps: number) => Math.max(0, Math.round(s * fps));
/** style 3 motion scenes (src/remotion/Voice.tsx): the whole stage in the voice layout, full-screen cutaways otherwise */
const isV = (t: string) => /^v(chapter|head|title|card|list|tree|network|code|steps|tiles|profile|level|progress|switch|stamp|drop|voice|shot|show|page)$/.test(t);

export const Main: React.FC<MainProps> = ({ project, base, style, preview, voiceEnv, faces, hires }) => {
  const { fps } = useVideoConfig();
  const nowFrame = useCurrentFrame();
  const src = project.source;
  if (!src) {
    return <AbsoluteFill style={{ background: "#0b0b0e", color: "#666", alignItems: "center", justifyContent: "center", fontSize: 48, fontFamily: FONT_LAT }}>Upload a video</AbsoluteFill>;
  }
  const media = (f: string) => `${base}/files/${project.id}/${f}`;
  const videoSrc = media(preview ? src.proxy : hires && src.master4k ? src.master4k : src.master);
  const voice = src.audio ? media(src.audio) : null;
  const { contrast, saturation, warmth } = style.color;
  // a chosen look (Light menu) shows in the preview too; the default grade is export-only to keep preview light
  const look = project.look && project.look !== "natural" ? LOOKS[project.look] : null;
  const grade = look?.filter ?? (preview ? undefined : `contrast(${contrast}) saturate(${saturation}) sepia(${warmth})`);
  // never ask for a frame past the end of the source (rounding at the last clip)
  const lastFrame = Math.max(1, Math.floor(src.duration * fps) - 2);
  const trim = (c: { props: { in: number; out: number } }) => {
    const from = Math.min(sec(c.props.in, fps), lastFrame - 1);
    return { from, to: Math.max(from + 1, Math.min(sec(c.props.out, fps), lastFrame)) };
  };

  const lastClip = project.tracks.video.reduce<typeof project.tracks.video[number] | null>((a, v) => (!a || v.end > a.end ? v : a), null);
  const tail = lastClip ? projectDuration(project) - lastClip.end : 0;

  // during a list scene the scene shows the words: normal captions and icons step aside
  const lists = project.tracks.broll.filter((b) => b.props.type === "list");
  const inList = (x: { start: number; end: number }) => lists.some((b) => x.start < b.end - 0.1 && x.end > b.start + 0.1);
  const uis = project.tracks.broll.filter((b) => b.props.type === "ui");
  const inUi = (x: { start: number; end: number }) => uis.some((b) => x.start < b.end - 0.05 && x.end > b.start + 0.05);
  const uiY = (style.captions as { yDuringUi?: number }).yDuringUi ?? 0.49;
  // full-screen reveal (devices): captions go to the top band, above the laptop
  const reveals = project.tracks.broll.filter((b) => b.props.type === "devices" || (project.layout !== "voice" && isV(b.props.type) && b.props.type !== "vchapter" && b.props.type !== "vhead"));
  const inReveal = (x: { start: number; end: number }) => reveals.some((b) => x.start < b.end - 0.05 && x.end > b.start + 0.05);
  // split screen: the video slid down 20 %, so the captions go under the moved chin
  const halves = project.tracks.broll.filter((b) => b.props.layout === "half");
  const inHalf = (x: { start: number; end: number }) => halves.some((b) => x.start < b.end - 0.05 && x.end > b.start + 0.05);
  const split = project.layout === "split";
  const voiceOnly = project.layout === "voice";   // style 3: no face on screen, the white grid stage instead
  const dark = voiceOnly && isDarkAt(project, nowFrame / fps);   // a "dark" scene turns the whole stage dark
  const vMode = project.voiceMode ?? "headline";
  // style 2: v* scenes hide the screen headlines; full-screen ones move the caption under the scene
  const eduScenes = split ? project.tracks.broll.filter((b) => isV(b.props.type) && b.props.type !== "vchapter" && b.props.type !== "vhead") : [];
  const over = (b: { start: number; end: number }, x: { start: number; end: number }) => x.start < b.end - 0.05 && x.end > b.start + 0.05;
  const inEduScene = (x: { start: number; end: number }) => eduScenes.some((b) => over(b, x));
  const midIn = (b: { start: number; end: number }, x: { start: number; end: number }) => { const m = (x.start + x.end) / 2; return m >= b.start && m < b.end; };
  const inEduFull = (x: { start: number; end: number }) => eduScenes.some((b) => b.props.layout !== "half" && midIn(b, x));
  const inEduDark = (x: { start: number; end: number }) => eduScenes.some((b) => b.props.layout !== "half" && b.props.theme === "dark" && midIn(b, x));
  // style 2 "stack" (default since 2026-11-12): every screen / v* item goes in the top panel, the face sits below;
  // with nothing in the panel the face is full screen
  const stack = split && project.eduLook !== "v2";
  const panel = stack ? project.tracks.broll.filter((b) => b.props.type === "screen" || (isV(b.props.type) && b.props.type !== "vchapter" && b.props.type !== "vhead")) : [];
  const stackNow = stack ? stackK(panel, nowFrame / fps) : 0;
  const inPanel = (x: { start: number; end: number }) => panel.some((b) => midIn(b, x));
  // split layout: one caption line between the screen and the face; no keyword line (the screen title's **word** does that job)
  // the eyes' height of the face track centres the face in its box
  const faceAy = faces?.length ? [...faces].map((f) => f.y).sort((a, b) => a - b)[Math.floor(faces.length / 2)] : 0.38;
  const capY = (c: Item<CaptionProps>) => (c.props.y !== undefined ? c : split && !inUi(c) && !inReveal(c) ? { ...c, props: { ...c.props, y: SPLIT.caption, keywordLine: undefined } } : inReveal(c) ? { ...c, props: { ...c.props, y: 0.15 } }
    : inHalf(c) ? { ...c, props: { ...c.props, y: 0.665 } } : inUi(c) ? { ...c, props: { ...c.props, y: uiY } } : c);

  return (
    <AbsoluteFill
      style={{
        background: "#000"
      }}
    >
      {voiceOnly ? <VoiceStage dark={dark} /> : (
      <Frame split={split} stack={stack ? stackNow : undefined} ay={faceAy} project={project}>
      <ZoomShake project={project}>
        <AbsoluteFill style={{ filter: grade }}>
          {project.tracks.video.map((c) => (
            <Sequence key={c.id} from={sec(c.start, fps)} durationInFrames={Math.max(1, sec(c.end - c.start, fps))} layout="none">
              {preview ? (
                // live preview: a plain <Video> that may drift 0.6 s before resyncing (no stutter on slow PCs)
                <Video
                  src={videoSrc}
                  startFrom={trim(c).from}
                  endAt={trim(c).to}
                  muted={!!voice}
                  acceptableTimeShiftInSeconds={1}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                <OffthreadVideo
                  src={videoSrc}
                  startFrom={trim(c).from}
                  endAt={trim(c).to}
                  muted={!!voice}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              )}
            </Sequence>
          ))}
          {project.faceLight && faces?.length ? <FaceLight project={project} faces={faces} strength={project.faceLight} /> : null}
          {/* end card past the last clip: hold its last frame */}
          {lastClip && tail > 0.02 && (
            <Sequence from={sec(lastClip.end, fps)} durationInFrames={Math.max(1, sec(tail, fps))} layout="none">
              <Freeze frame={0}>
                {preview
                  ? <Video src={videoSrc} startFrom={trim(lastClip).to - 1} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  : <OffthreadVideo src={videoSrc} startFrom={trim(lastClip).to - 1} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
              </Freeze>
            </Sequence>
          )}
        </AbsoluteFill>
      </ZoomShake>
      </Frame>
      )}
      {look?.overlay && <AbsoluteFill style={{ background: look.overlay, mixBlendMode: "soft-light", pointerEvents: "none" }} />}

      {/* voice layout without a cleaned voice: play the recording's own sound (its picture is not shown) */}
      {voiceOnly && !voice && project.tracks.video.map((c) => (
        <Sequence key={`va_${c.id}`} from={sec(c.start, fps)} durationInFrames={Math.max(1, sec(c.end - c.start, fps))} layout="none">
          <Audio src={videoSrc} startFrom={trim(c).from} endAt={trim(c).to} acceptableTimeShiftInSeconds={preview ? 1 : undefined} />
        </Sequence>
      ))}

      {voice && project.tracks.video.map((c) => (
        <Sequence
          key={`a_${c.id}`}
          from={sec(c.start, fps)}
          durationInFrames={Math.max(1, sec(c.end - c.start, fps))}
          layout="none"
        >
          <Audio src={voice} startFrom={trim(c).from} endAt={trim(c).to} acceptableTimeShiftInSeconds={preview ? 1 : undefined} />
        </Sequence>
      ))}

      {project.tracks.broll.map((b) => (
        <Sequence key={b.id} from={sec(b.start, fps)} durationInFrames={Math.max(1, sec(b.end - b.start, fps))}>
          {b.props.type === "vcomment"
            ? <StackComment text={b.props.text} subtitle={b.props.subtitle} duration={b.end - b.start} {...(voiceOnly ? { y: 0.64, onLight: !dark } : {})} />
            : stack && b.props.type === "screen"
            ? (inEduScene(b) ? null : <StackHead {...b.props} duration={b.end - b.start} preview={preview} />)
            : stack && isV(b.props.type)
            ? (b.props.type === "vchapter" || b.props.type === "vhead" ? null
              : <VoicePal dark={b.props.theme !== "light"}><VoiceBroll {...b.props} theme={undefined} duration={b.end - b.start} avatar={project.avatar ?? "cartoon"} mode="rail" area={STACK.area} /></VoicePal>)
            : split && b.props.type === "screen"
            ? (inEduScene(b) ? null : <EduHead {...b.props} duration={b.end - b.start} preview={preview} />)
            : split && isV(b.props.type)
            ? (b.props.type === "vchapter" || b.props.type === "vhead" ? null
              : b.props.layout === "half"
              // over the face: the scene drawn in the top band (scaled), his head stays visible below
              ? <VoicePal dark={false}><VoiceBroll {...b.props} theme={undefined} duration={b.end - b.start} avatar={project.avatar ?? "cartoon"} mode="rail" area={EDU.halfArea} /></VoicePal>
              : <AbsoluteFill><EduStage dark={b.props.theme === "dark"} /><VoicePal dark={b.props.theme === "dark"}><VoiceBroll {...b.props} duration={b.end - b.start} avatar={project.avatar ?? "cartoon"} mode="rail" area={EDU.sceneArea} /></VoicePal></AbsoluteFill>)
            : isV(b.props.type)
            ? (voiceOnly
              ? <VoicePal dark={dark}><VoiceBroll {...b.props} duration={b.end - b.start} avatar={project.avatar ?? "cartoon"} mode={vMode} /></VoicePal>
              // style 1 / 2: the same motion scene as a full-screen cutaway on the white grid (1.5–2.5 s wow moments)
              : b.props.type === "vchapter" || b.props.type === "vhead" ? null : <AbsoluteFill><VoiceStage dark={b.props.theme === "dark"} /><VoiceBroll {...b.props} duration={b.end - b.start} avatar={project.avatar ?? "cartoon"} mode="rail" /></AbsoluteFill>)
            : <Broll {...b.props} duration={b.end - b.start} preview={preview} />}
        </Sequence>
      ))}

      {voiceOnly ? <VoiceChrome project={project} duration={projectDuration(project)} voiceEnv={voiceEnv} dark={dark} /> : null}

      {project.tracks.icons.filter((it) => !inList(it)).map((it) => (
        <Sequence key={it.id} from={sec(it.start, fps)} durationInFrames={Math.max(1, sec(it.end - it.start, fps))}>
          <Icon {...it.props} sizeRatio={style.icons.size} glossy={(style.icons as { set?: string }).set === "glossy-blue-3d"} />
        </Sequence>
      ))}

      {project.tracks.captions.filter((c) => !inList(c)).map((c) => (
        <Sequence key={c.id} from={sec(c.start, fps)} durationInFrames={Math.max(1, sec(c.end - c.start, fps))}>
          {voiceOnly ? <VoiceCaption item={c} mode={c.props.lang === "en" ? "headline" : vMode} dark={dark} />
            : stack ? <StackCaption text={c.props.text} words={c.props.words} start={c.start} hl={c.props.hl} en={c.props.en} size={c.props.size}
                y={c.props.y ?? (inPanel(c) ? STACK.seam : STACK.capFull)} />
            : split ? <VoiceCaption item={{ ...c, props: { ...c.props, size: c.props.size ?? 50, y: c.props.y ?? (inEduFull(c) ? EDU.capScene : EDU.capFace) } }} mode="headline" dark={inEduDark(c)} pill={!inEduFull(c)} />
            : <Caption item={capY(c)} style={style}
            template={TEMPLATES[project.captionTemplate ?? DEFAULT_TEMPLATE] ?? TEMPLATES[DEFAULT_TEMPLATE]} />}
        </Sequence>
      ))}

      {project.tracks.effects.filter((e) => e.props.type === "lightleak").map((e) => (
        <Sequence key={e.id} from={sec(e.start, fps)} durationInFrames={Math.max(1, sec(e.end - e.start, fps))}>
          <LightLeak frames={Math.max(1, sec(e.end - e.start, fps))} />
        </Sequence>
      ))}

      {project.tracks.effects.filter((e) => e.props.type === "flash").map((e) => (
        <Sequence key={e.id} from={sec(e.start, fps)} durationInFrames={Math.max(1, sec(e.end - e.start, fps))}>
          <Flash {...e.props} frames={Math.max(1, sec(e.end - e.start, fps))} />
        </Sequence>
      ))}

      {project.tracks.sfx.map((s) => (
        <Sequence key={s.id} from={sec(s.start, fps)} durationInFrames={Math.max(1, sec(s.end - s.start, fps))} layout="none">
          <Audio src={`${base}/assets/sfx/${s.props.name}.wav`}
            volume={(f) => dbToGain(style.audio.sfxDb) * (s.props.volume ?? 1) * duck(project, voiceEnv, s.start + f / fps)} />
        </Sequence>
      ))}

      {project.watermark ? <Watermark text={project.watermark} /> : null}
    </AbsoluteFill>
  );
};

const dbToGain = (db: number) => Math.pow(10, db / 20) * 3;   // sfx files are normalised quieter than the voice

/** Sound effects dip (up to −6 dB) while Karim is talking, so they never cover a word. */
function duck(project: Project, voice: number[] | undefined, t: number): number {
  if (!voice?.length) return 1;
  const clip = project.tracks.video.find((c) => t >= c.start && t < c.end);
  if (!clip) return 1;
  const k = Math.floor((clip.props.in + (t - clip.start)) * 50);
  const v = Math.max(voice[k] ?? 0, voice[k + 2] ?? 0, voice[k - 2] ?? 0);
  return 1 - 0.3 * Math.min(1, v / 0.35);                 // −3 dB while he speaks (−6 dB made short SFX inaudible)
}

/** Zoom keyframes (jump-cut alternation + punch zooms) and shake, anchored on the face. */
/** Soft key light on Karim's face (warm, soft-light blend) + a light falloff around it, following the face track.
 *  Lives in the video layer, so it zooms, follows and slides with the picture. */
const FaceLight: React.FC<{ project: Project; faces: Face[]; strength: number }> = ({ project, faces, strength }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const clips = project.tracks.video;
  const c = clips.find((v) => t >= v.start && t < v.end) ?? clips.reduce((a, v) => (v.end > a.end ? v : a), clips[0]);
  const srcT = Math.min(c.props.out, c.props.in + (t - c.start));
  const k = faces.findIndex((x) => x.t > srcT);
  const a = faces[Math.max(0, (k < 0 ? faces.length : k) - 1)], b = faces[k < 0 ? faces.length - 1 : k];
  const m = b.t > a.t ? Math.min(1, Math.max(0, (srcT - a.t) / (b.t - a.t))) : 0;
  const w = (a.w + (b.w - a.w) * m) * width;
  // the face box centre sits at the eyes: light the middle of the face (nose / cheeks)
  const x = (a.x + (b.x - a.x) * m) * width, y = (a.y + (b.y - a.y) * m) * height + w * 0.12;
  const rx = w * 0.95, ry = w * 1.2, q = Math.min(1, Math.max(0, strength));
  return (
    <>
      <AbsoluteFill style={{ pointerEvents: "none", mixBlendMode: "soft-light",
        background: `radial-gradient(ellipse ${rx}px ${ry}px at ${x}px ${y}px, rgba(255,238,220,${0.75 * q}) 0%, rgba(255,238,220,${0.3 * q}) 50%, rgba(255,238,220,0) 100%)` }} />
      <AbsoluteFill style={{ pointerEvents: "none",
        background: `radial-gradient(ellipse ${rx * 2.6}px ${ry * 2.4}px at ${x}px ${y}px, rgba(0,0,0,0) 55%, rgba(0,0,0,${0.18 * q}) 100%)` }} />
    </>
  );
};

const ZoomShake: React.FC<{ project: Project; children: React.ReactNode }> = ({ project, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const zooms = project.tracks.zoom as Item<ZoomProps>[];
  const active = [...zooms].reverse().find((z) => t >= z.start && t < z.end);
  let scale = 1;
  let ax = 0.5;
  let ay = 0.38;
  if (active) {
    ax = active.props.ax ?? ax;
    ay = active.props.ay ?? ay;
    const f = active.props.follow;
    if (f?.length) {
      // smart reframe: glide the anchor between face keyframes so Karim stays centred when he moves
      const lt = t - active.start;
      const ts = f.map((k) => k.t);
      ax = interpolate(lt, ts.length > 1 ? ts : [0, 1], f.length > 1 ? f.map((k) => k.x) : [f[0].x, f[0].x], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
      ay = interpolate(lt, ts.length > 1 ? ts : [0, 1], f.length > 1 ? f.map((k) => k.y) : [f[0].y, f[0].y], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    }
    if (active.props.settle) {
      // hook: start zoomed in (130 %) and settle to the sentence zoom (115 %) in 0.3 s
      const local = frame - Math.round(active.start * fps);
      scale = interpolate(local, [0, Math.round(0.3 * fps)], [active.props.settle, active.props.scale], { extrapolateRight: "clamp", easing: (x) => 1 - Math.pow(1 - x, 3) });
    } else if (active.props.punch) {
      const local = frame - Math.round(active.start * fps);
      const from = Math.max(1, active.props.scale - 0.15);
      const ease = active.props.ease ?? "smooth";
      if (ease === "crash") scale = active.props.scale;                                   // instant jump
      else if (ease === "expo") scale = interpolate(local, [0, 5], [from, active.props.scale], { extrapolateRight: "clamp", easing: (x) => 1 - Math.pow(2, -10 * x) });
      else if (ease === "linear") scale = interpolate(local, [0, Math.max(1, Math.round((active.end - active.start) * fps))], [from + 0.05, active.props.scale], { extrapolateRight: "clamp" });
      else scale = interpolate(spring({ frame: local, fps, config: { damping: 14, stiffness: 220, mass: 0.6 } }), [0, 1], [from, active.props.scale]);
    } else {
      scale = active.props.scale;
    }
  }
  let dx = 0;
  let dy = 0;
  const shake = (project.tracks.effects as Item<EffectProps>[]).find((e) => e.props.type === "shake" && t >= e.start && t < e.end);
  if (shake) {
    const k = frame % 4;
    dx = [14, -12, 9, -6][k];
    dy = [-8, 10, -6, 4][k];
  }
  // whip (Karim 2026-10-26 "more transitions"): the picture zooms through and blurs, peaking mid-way, back to normal at the end
  const whip = (project.tracks.effects as Item<EffectProps>[]).find((e) => e.props.type === "whip" && t >= e.start && t < e.end);
  let blur = 0;
  if (whip) {
    const q = (t - whip.start) / Math.max(0.05, whip.end - whip.start);
    const bell = Math.sin(Math.PI * Math.min(1, Math.max(0, q)));
    scale *= 1 + (whip.props.amount ?? 0.3) * bell;
    blur = 14 * bell;
  }
  return (
    <AbsoluteFill style={{ transform: `translate(${dx}px, ${dy}px) scale(${scale})`, transformOrigin: `${ax * 100}% ${ay * 100}%`, filter: blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined }}>
      {children}
    </AbsoluteFill>
  );
};

const isArabic = (s: string) => /[؀-ۿ]/.test(s);

/** 1-3 word caption in the project's template (src/remotion/templates.ts). Arabic and Latin chunks are never mixed.
 *  Item props (size, y, color, box) override the template; keyword captions always punch in bigger. */
const Caption: React.FC<{ item: Item<CaptionProps>; style: StyleConfig; template: CaptionTemplate }> = ({ item, style, template: tp }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const k = width / 1080;
  const p = item.props;
  const t = item.start + frame / fps;
  // the Latin template follows style.json (Karim's numbers); the others use their own look
  const base = tp === TEMPLATES.latin ? { ...tp, size: style.captions.size, y: style.captions.y, color: style.captions.color, activeColor: style.captions.activeColor, stroke: style.captions.stroke, shadow: style.captions.shadow } : tp;
  const popFrames = Math.max(2, Math.round((style.captions.popMs / 1000) * fps));
  const pop = p.keyword
    ? spring({ frame, fps, config: { damping: 10, stiffness: 240, mass: 0.5 } }) * 0.25 + 0.75   // keywords punch in harder
    : interpolate(frame, [0, popFrames], [base.pop, 1], { extrapolateRight: "clamp" });
  const rtl = p.lang === "ar" || isArabic(p.text);
  const timed = !!p.words?.length;      // titles (hook, CTA) have no word timings: no karaoke highlight
  let words = timed ? p.words : p.text.split(/\s+/).map((w) => ({ text: w, start: item.start, end: item.end }));
  const activeIdx = timed ? words.findIndex((w) => t >= w.start && t < w.end) : -1;
  if (base.oneWord && timed && !p.keyword) {
    const cur = words[Math.max(0, activeIdx === -1 ? words.findLastIndex((w) => t >= w.start) : activeIdx)];
    words = cur ? [cur] : words.slice(0, 1);
  }
  // one line only: shrink long captions to fit the width (rough glyph width ~0.5 em for Cairo/Montserrat Black)
  const want = (p.size ?? base.size * (p.keyword ? 1.35 : 1)) * k;
  const chars = words.map((w) => w.text).join(" ").length + (base.emoji ? 2 : 0);
  const fit = (width * 0.76) / Math.max(1, chars * want * (base.upper || p.keyword ? 0.62 : 0.5));
  const size = want * Math.max(0.55, Math.min(1, fit));
  const y = (p.y ?? base.y) * height;
  const keyIdx = base.highlightKey && !p.keyword ? keyWordIndex(words, (p as { highlight?: number }).highlight) : -1;
  const emoji = base.emoji ? words.map((w) => emojiFor(w.text)).find(Boolean) ?? null : null;
  const emojiPop = spring({ frame: frame - 2, fps, config: { damping: 8, stiffness: 200, mass: 0.6 } });
  const latin = !rtl && base.latinFont ? `${base.latinFont}, ${FONT_LAT}` : FONT_LAT;
  const pill = p.box ? "rgba(10,10,14,0.82)" : base.box;
  const color = p.color ?? (p.keyword ? (base.highlightKey ? "#FFFFFF" : style.captions.activeColor) : base.color);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        dir={rtl ? "rtl" : "ltr"}
        style={{
          position: "absolute", left: width * 0.07, right: width * 0.14, top: y - size * 0.75,
          textAlign: "center", transform: `scale(${pop}) rotate(${p.keyword && !base.highlightKey ? -3 : 0}deg)`, transformOrigin: "50% 50%",
          textTransform: p.keyword || base.upper ? "uppercase" : undefined, letterSpacing: p.keyword ? 2 : undefined,
          fontFamily: rtl ? FONT_AR : latin, fontWeight: base.weight, fontSize: size, lineHeight: 1.3,
          color, textShadow: base.shadow,
          WebkitTextStroke: base.stroke ? `${base.stroke * k}px rgba(0,0,0,0.85)` : undefined, paintOrder: "stroke fill",
        }}
      >
        {/* pill: dark band behind the text (template "subtitle", or set by the quality check over white scenes) */}
        <span style={pill || (p.keyword && base.highlightKey) ? {
          background: p.keyword && base.highlightKey ? base.highlightKey : pill, borderRadius: size * 0.28,
          padding: `${size * 0.06}px ${size * 0.3}px`, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" } : undefined}>
          {words.map((w, i) => {
            const on = i === activeIdx || (base.oneWord && words.length === 1);
            const boxed = (base.active === "box" && i === activeIdx) || i === keyIdx;
            return (
              <React.Fragment key={i}><span dir={rtl && /[0-9%]/.test(w.text) && !isArabic(w.text) ? "ltr" : undefined} style={{
                // numbers inside an Arabic caption keep their order ("30%", never "%30")
                ...(rtl && /[0-9%]/.test(w.text) && !isArabic(w.text) ? { unicodeBidi: "isolate" as const } : {}),
                color: boxed ? (base.activeText ?? "#FFFFFF") : on && base.active === "color" ? base.activeColor : undefined,
                ...(boxed ? { background: i === keyIdx ? base.highlightKey : base.activeColor, borderRadius: size * 0.18, padding: `0 ${size * 0.16}px`,
                  WebkitTextStroke: "0px", textShadow: "none" } : {}),
              }}>
                {w.text}
              </span>{i < words.length - 1 ? " " : ""}</React.Fragment>
            );
          })}
        </span>
        {/* emoji template: the emoji pops in right after the words (on the chest, never on the face) */}
        {emoji && (
          <span style={{ display: "inline-block", marginInlineStart: size * 0.25, fontSize: size * 1.05, WebkitTextStroke: "0px", textShadow: "none",
            transform: `scale(${emojiPop}) rotate(${interpolate(emojiPop, [0, 1], [-20, 0])}deg)`, filter: "drop-shadow(0 8px 12px rgba(0,0,0,0.5))" }}>{emoji}</span>
        )}
      </div>
      {p.keywordLine && t >= (p.keywordLine.at ?? 0) - 0.01 ? <KeywordLine line={p.keywordLine} top={y - size * 0.75 + size * 1.25 + 10 * k} base={size} style={style} delay={Math.max(0, Math.round(((p.keywordLine.at ?? item.start) - item.start) * fps))} /> : null}
    </AbsoluteFill>
  );
};

/** Keyword line: 2nd line under the caption at 1.3×, blue #2F6BFF = newwebai / offer, yellow #FFD600 = other key words.
 *  Latin words in Montserrat Black UPPERCASE, Arabic in Cairo Black; punches in a few frames after the caption. */
const KeywordLine: React.FC<{ line: { text: string; color?: string }; top: number; base: number; style: StyleConfig; delay?: number }> = ({ line, top, base, style, delay = 0 }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const k = width / 1080;
  const s = spring({ frame: frame - 2 - delay, fps, config: { damping: 11, stiffness: 230, mass: 0.55 } });
  const ar = isArabic(line.text);
  const want = base * 1.3;
  // one line, always: Montserrat Black uppercase is ~0.8 em per letter, Cairo ~0.5 em
  const fit = (width * 0.8) / Math.max(1, line.text.length * want * (ar ? 0.5 : 0.8));
  const size = want * Math.max(0.5, Math.min(1, fit));
  return (
    <div dir={ar ? "rtl" : "ltr"} style={{
      position: "absolute", left: width * 0.06, right: width * 0.12, top, textAlign: "center",
      fontFamily: ar ? FONT_AR : FONT_LAT, fontWeight: 900, fontSize: size, lineHeight: 1.1, letterSpacing: ar ? 0 : 1,
      textTransform: ar ? undefined : "uppercase", color: line.color ?? style.captions.activeColor,
      textShadow: style.captions.shadow, WebkitTextStroke: `${style.captions.stroke * k}px rgba(0,0,0,0.85)`, paintOrder: "stroke fill",
      transform: `scale(${0.7 + 0.3 * s})`, opacity: Math.min(1, s * 1.4), unicodeBidi: "isolate", whiteSpace: "nowrap",
    }}>{line.text}</div>
  );
};

const ICONS: Record<string, string> = {
  money: "💰", clients: "👥", time: "⏱️", "48h": "⚡", instagram: "📸", maps: "📍", location: "📍", qr: "🔳",
  menu: "🍽️", phone: "📱", website: "🌐", google: "🔍", star: "⭐", check: "✅", fire: "🔥", rocket: "🚀",
  coffee: "☕", restaurant: "🍽️", gym: "🏋️", car: "🚗", house: "🏠", chat: "💬", warning: "⚠️", cross: "❌",
};

const Icon: React.FC<IconProps & { sizeRatio: number; glossy?: boolean }> = ({ name, x = 0.5, y = 0.76, size, label, sizeRatio, glossy }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 9, stiffness: 180, mass: 0.7 } });
  const px = (size ?? sizeRatio) * width;
  const glyph = ICONS[name.toLowerCase()] ?? name;
  if (glossy) {
    const float = Math.sin(frame / 14) * 6;
    return (
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div style={{ position: "absolute", left: x * width - px * 0.36, top: y * height - px * 0.36 + float, transform: `scale(${s}) rotate(${interpolate(s, [0, 1], [-14, 0])}deg)` }}>
          <GlossyTile glyph={name} size={px * 0.72} />
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{
        position: "absolute", left: x * width - px / 2, top: y * height - px / 2, width: px, height: px,
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        transform: `scale(${s}) rotate(${interpolate(s, [0, 1], [-14, 0])}deg)`,
      }}>
        <div style={{ fontSize: px * 0.72, lineHeight: 1, filter: "drop-shadow(0 18px 24px rgba(0,0,0,0.55))" }}>{glyph}</div>
        {label ? (
          <div style={{ marginTop: 8, padding: "6px 22px", borderRadius: 999, background: "#FFD600", color: "#111",
            fontFamily: FONT_LAT, fontWeight: 900, fontSize: px * 0.16, whiteSpace: "nowrap" }}>{label}</div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/** Light / colour presets for the "Light" menu. filter = CSS on the video, overlay = soft-light tint on top. */
export const LOOKS: Record<string, { label: string; filter?: string; overlay?: string }> = {
  natural: { label: "Natural" },
  bright: { label: "Bright", filter: "brightness(1.1) contrast(1.05) saturate(1.08)" },
  warm: { label: "Warm golden", filter: "sepia(0.14) saturate(1.12) contrast(1.05) brightness(1.03)", overlay: "linear-gradient(160deg, rgba(255,170,90,0.35), rgba(255,120,60,0.1))" },
  cinematic: { label: "Cinematic teal", filter: "contrast(1.14) saturate(0.92) brightness(0.96)", overlay: "linear-gradient(180deg, rgba(0,90,110,0.45), rgba(255,150,80,0.25))" },
  punchy: { label: "Punchy", filter: "contrast(1.18) saturate(1.28)" },
  cool: { label: "Cool clean", filter: "saturate(0.95) contrast(1.06) brightness(1.04) hue-rotate(-6deg)", overlay: "linear-gradient(180deg, rgba(90,160,255,0.3), rgba(90,160,255,0.08))" },
  bw: { label: "Black & white", filter: "grayscale(1) contrast(1.15)" },
};

/** Warm light leak sweeping across the frame (screen blend). */
const LightLeak: React.FC<{ frames: number }> = ({ frames }) => {
  const frame = useCurrentFrame();
  const p = frame / frames;
  const o = interpolate(p, [0, 0.25, 0.7, 1], [0, 0.85, 0.6, 0], { extrapolateRight: "clamp" });
  const x = interpolate(p, [0, 1], [-30, 130]);
  return (
    <AbsoluteFill style={{
      pointerEvents: "none", mixBlendMode: "screen", opacity: o,
      background: `radial-gradient(60% 45% at ${x}% 35%, rgba(255,170,80,0.95), rgba(255,80,120,0.55) 45%, transparent 75%)`,
    }} />
  );
};

const Flash: React.FC<EffectProps & { frames: number }> = ({ color = "#ffffff", frames }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, frames], [0.75, 0], { extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ background: color, opacity: o, pointerEvents: "none" }} />;
};

/** Brand text top-right (v3: newwebai.app), small and calm, inside Instagram's safe area. */
const Watermark: React.FC<{ text: string }> = ({ text }) => {
  const { width, height } = useVideoConfig();
  return (
    <div style={{ position: "absolute", top: height * 0.085, right: width * 0.05, fontFamily: FONT_LAT, fontWeight: 800,
      fontSize: 30 * (width / 1080), color: "rgba(255,255,255,0.85)", letterSpacing: 1, textShadow: "0 2px 8px rgba(0,0,0,0.6)", pointerEvents: "none" }}>
      {text}
    </div>
  );
};

/** Full frame (pip / half split as before) or the split layout's face box. */
const Frame: React.FC<{ split: boolean; stack?: number; ay: number; project: Project; children: React.ReactNode }> = ({ split, stack, ay, project, children }) =>
  stack !== undefined ? <StackFace ay={ay} k={stack}>{children}</StackFace> : split ? <EduFace ay={ay}>{children}</EduFace> : <Pip project={project}>{children}</Pip>;

/** Picture-in-picture (v3 intro "أنا كريم"): while a "pip" b-roll is on, the video shrinks into a rounded card
 *  on a soft gradient, then grows back. */
/** Split screen (Karim 2026-10-14): visual panel = top 40 % of the height; the video slides down 20 %. */
export const SPLIT_PANEL = 0.4;
const SPLIT_SHIFT = 0.2;

const Pip: React.FC<{ project: Project; children: React.ReactNode }> = ({ project, children }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const t = frame / fps;
  const pip = project.tracks.broll.find((b) => b.props.type === "pip" && t >= b.start && t < b.end);
  // same element tree with or without pip, so the <Video> never remounts (no reload / stutter in the preview)
  const k = pip ? Math.min(spring({ frame: frame - Math.round(pip.start * fps), fps, config: { damping: 16, stiffness: 150 } }),
    spring({ frame: Math.round(pip.end * fps) - frame, fps, config: { damping: 16, stiffness: 150 } })) : 0;
  const scale = 1 - 0.36 * k;
  const half = project.tracks.broll.find((b) => b.props.layout === "half" && t >= b.start && t < b.end);
  const h = half ? Math.min(spring({ frame: frame - Math.round(half.start * fps), fps, config: { damping: 18, stiffness: 160 } }),
    spring({ frame: Math.round(half.end * fps) - frame, fps, config: { damping: 18, stiffness: 160 } })) : 0;
  // the visual panel takes the top 40 %; the full-width video slides down so the face sits fully under it
  const down = height * SPLIT_SHIFT * h;
  const fitHalf = 1;
  const bg = k > 0;
  return (
    <AbsoluteFill style={{ background: bg ? "radial-gradient(circle at 30% 20%, #8ec5ff, transparent 55%), radial-gradient(circle at 80% 80%, #ffc3e6, transparent 55%), #eef2ff" : undefined }}>
      <AbsoluteFill
        style={{ transform: `translateY(${-height * 0.07 * k + down}px) scale(${scale * fitHalf})`, borderRadius: 60 * k, overflow: "hidden",
        boxShadow: k > 0.05 ? "0 40px 90px rgba(20,30,60,0.35)" : undefined }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
