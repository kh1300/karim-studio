// The whole edit lives in one project.json. Every track item has id/start/end (output seconds) + props.

export type TrackName = "video" | "zoom" | "captions" | "icons" | "broll" | "sfx" | "effects";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface Item<P = any> {
  id: string;
  start: number;
  end: number;
  props: P;
}

export interface VideoProps { in: number; out: number }                 // source seconds
export interface ZoomProps {
  scale: number; punch?: boolean; ax?: number; ay?: number;            // anchor 0..1 (face)
  follow?: { t: number; x: number; y: number }[];                        // face keyframes (seconds from zoom start)
  ease?: "smooth" | "crash" | "expo" | "linear";                         // how a punch zoom moves in
  settle?: number;                                                       // hook: start at this scale and settle to `scale` in 0.3 s
}
export interface Word { text: string; start: number; end: number }       // output seconds
export interface CaptionProps {
  text: string; words: Word[]; lang: "ar" | "lat" | "en"; size?: number; color?: string; y?: number; keyword?: boolean; box?: boolean; highlight?: number;
  keywordLine?: { text: string; color?: string; at?: number };            // at = output time it appears (on its word)                        // 2nd line under the caption, 1.3× (blue = offer, yellow = other)
  hl?: number[];                                                          // style 3 (voice layout): indices of the words drawn as boxed keywords
  en?: string;                                                            // style 2 stack: small English line under the darija caption
}
export interface IconProps { name: string; x?: number; y?: number; size?: number; label?: string }
export type BrollType = "flatlay" | "phone" | "google" | "notfound" | "list" | "card" | "pip" | "ui" | "devices" | "channels" | "trio" | "chapter" | "lost" | "endcard"
  | "chips" | "counter" | "percent" | "steps" | "screen"
  // style 3 (voice layout, src/remotion/Voice.tsx): white grid stage, no face
  | "vchapter" | "vhead" | "vtitle" | "vcard" | "vlist" | "vtree" | "vnetwork" | "vcode" | "vsteps" | "vtiles" | "vprofile" | "vlevel"
  | "vprogress" | "vswitch" | "vstamp" | "vdrop" | "vvoice" | "vshot" | "vshow" | "vpage"   // demo scenes (MONTAGE v2): download bar, toggle, stamp, files into a folder, voice note, screenshot zoom
  | "vcomment";   // CTA comment bar typing the keyword (text), label = subtitle (style 2 stack, works in every layout)
export interface UiItem { emoji?: string; label: string; sub?: string; at?: number }    // at = seconds from scene start
export interface BrollProps {
  type: BrollType; text: string; color?: string; layout?: "full" | "half"; url?: string;
  items?: { emoji?: string; label: string; at?: number }[]; numbered?: boolean; theme?: string;   // list scene (at = seconds from scene start)
  subtitle?: string; emoji?: string; accent?: string; y?: number;                   // glass card
  scenes?: BrollProps[];
  from?: number;                                                                    // vpage item: seconds into the page when it slides in                                                           // vshow: the scenes played one after the other under the promise
  dock?: "corner" | "top" | "bottom";                                              // style 3 headline mode: where the small avatar sits while this scene is on
  focus?: [number, number];                                                        // vshot: zoom centre (0..1 of the screenshot)
  instant?: boolean;                                                               // Style 3: fully on from its first frame (a frame-0 hook)
  ui?: "card" | "list" | "notification" | "search" | "insta" | "comment" | "maps" | "whatsapp";   // Captions + UI scene (darkened + blurred background)
  count?: number;                                                                   // counter: final amount · percent: final % · steps: how many circles
  uiItems?: UiItem[];
  phoneVideo?: string; desktopVideo?: string; chip?: string; chipIcon?: string;    // devices reveal
  textAt?: number;                                                                  // trio: the joining pill (text) appears at this time; lost: switch to the competitor
  handle?: string; cta?: string;                                                    // end card
  steps?: { kind: "instagram" | "maps" | "qr"; title?: string; sub?: string }[];   // channels half screen
  media?: string; mediaFit?: "cover" | "contain";                                  // screen (split layout): the tool's recording (.mp4) or screenshot in a window, text = title above (**word** = highlighted); no media = big title card
}
export interface SfxProps { name: string; volume?: number }
export interface EffectProps { type: "flash" | "shake" | "lightleak" | "whip"; color?: string; amount?: number }   // whip = zoom-blur transition (zoom through + blur, ~0.3 s)

export interface Tracks {
  video: Item<VideoProps>[];
  zoom: Item<ZoomProps>[];
  captions: Item<CaptionProps>[];
  icons: Item<IconProps>[];
  broll: Item<BrollProps>[];
  sfx: Item<SfxProps>[];
  effects: Item<EffectProps>[];
}

export interface Source {
  original: string;          // uploaded file name
  master: string;            // 1080x1920 30fps, cropped 9:16 (export)
  master4k?: string;         // 2160x3840 30fps from the original, same crop + speed (4K export only)
  proxy: string;             // 540x960 (live preview)
  audio?: string;            // cleaned voice wav (replaces the clip audio when present)
  duration: number;
  hasAudio: boolean;
  crop?: { x: number; w: number };
}

export interface TranscriptWord { i: number; text: string; start: number; end: number } // source seconds

export interface Project {
  id: string;
  name: string;
  fps: number;
  width: number;
  height: number;
  source?: Source;
  tracks: Tracks;
  createdAt: string;
  updatedAt: string;
  prompt?: string;
  look?: string;             // light / colour preset (see LOOKS in remotion/Main.tsx)
  faceLight?: number;        // soft key light on the face, 0–1 (follows the face track; 0/undefined = off)
  captionTemplate?: string;  // caption preset (see TEMPLATES in remotion/templates.ts)
  watermark?: string;
  voice?: "off" | "light" | "strong";   // Studio voice mode (clean.wav variant)        // small brand text top-right (e.g. newwebai.app); "" = off
  layout?: "full" | "split" | "voice";  // full = style 1 (@newwebai) · split = style 2 (2026-10-31, @klifi.karim tool reels: screen on top, face in a rounded box below) · voice = style 3 (2026-11-02, voice only: motion explainer on a white grid, no face)
  eduLook?: "stack" | "v2";   // style 2 look: stack (default since 2026-11-12: motion panel on top, face below, full face between) or v2 (pastel stage, full-screen scenes)
  styleId?: "style1" | "style2" | "style3";   // which of Karim's 3 editing styles (styles/<id>/STYLE.md)
  avatar?: string;            // style 3: "cartoon" (default: his line-art avatar, src/remotion/KarimAvatar.tsx) or a URL of his real photo
  voiceMode?: "headline" | "rail";   // style 3 look: headline (header + tabs + headline + bottom caption + corner avatar, default) or rail (EDITOR-reel look)
  series?: string;            // style 3 header label, e.g. "KARIM / AI WORKFLOWS"
  igHandle?: string;          // style 3 header handle, default @klifi.karim
}

export const TRACKS: TrackName[] = ["video", "zoom", "captions", "icons", "broll", "sfx", "effects"];

export const emptyTracks = (): Tracks => ({
  video: [], zoom: [], captions: [], icons: [], broll: [], sfx: [], effects: [],
});

// an end card may run past the last clip: the last frame is held (frozen) under it
export const projectDuration = (p: Project): number =>
  Math.max(0.1, ...p.tracks.video.map((c) => c.end), ...p.tracks.broll.filter((b) => b.props.type === "endcard").map((b) => b.end), 0);
