// Remotion rendering on the server: preview stills for the agent's self-check, and the final MP4 export.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { smoothFaces } from "../src/lib/motion";
import type { Project } from "../src/lib/types";
import { BASE, EXPORTS, FFMPEG, ROOT, STYLE, projectDir } from "./paths";
import { probe } from "./media";
import { run } from "./run";

let bundled: Promise<string> | null = null;
let bundledAt = 0;

const newestSource = () => {
  let t = 0;
  for (const dir of ["remotion", "lib"]) {
    for (const f of fs.readdirSync(path.join(ROOT, "src", dir))) t = Math.max(t, fs.statSync(path.join(ROOT, "src", dir, f)).mtimeMs);
  }
  return t;
};

/** Bundle the composition (Remotion uses webpack); rebuilt when the composition code changes. */
function serveUrl(): Promise<string> {
  const newest = newestSource();
  if (!bundled || newest > bundledAt) {
    bundledAt = newest;
    bundled = bundle({ entryPoint: path.join(ROOT, "src", "remotion", "index.ts"), onProgress: () => undefined })
      .catch((e) => { bundled = null; throw e; });
  }
  return bundled;
}

/** Parallel render workers and video frame cache sized for the memory that is free right now. */
function renderBudget(hires = false) {
  const free = os.freemem();
  // a 4K frame is 4× the pixels: half the workers
  // under ~1.2 GB free (Claude app + Chrome open) 2 workers swap and lose frames ("No frame found"): 1 worker
  const concurrency = hires ? (free > 4e9 ? 2 : 1) : free > 4e9 ? 4 : free > 2.5e9 ? 3 : free > 2e9 ? 2 : 1;
  return { concurrency, offthreadVideoCacheSizeInBytes: Math.round(Math.min(1.5e9, Math.max(4e8, free * 0.45))) };
}

const styleJson = () => JSON.parse(fs.readFileSync(path.join(STYLE, "style.json"), "utf8"));

async function composition(project: Project, preview: boolean, hires = false) {
  const url = await serveUrl();
  const wf = path.join(projectDir(project.id), "waveform.json");
  const voice: number[] = fs.existsSync(wf) ? JSON.parse(fs.readFileSync(wf, "utf8")) : [];
  const ff = path.join(projectDir(project.id), "faces.json");
  const faces = fs.existsSync(ff) ? smoothFaces(JSON.parse(fs.readFileSync(ff, "utf8"))) : [];
  const inputProps = { project, base: BASE, style: styleJson(), preview, voiceEnv: voice, faces, hires };
  const comp = await selectComposition({ serveUrl: url, id: "Reel", inputProps });
  return { url, comp, inputProps };
}

/** One frame as JPEG (540x960) so the agent can look at its own edit. */
export async function still(project: Project, t: number): Promise<Buffer> {
  const { url, comp, inputProps } = await composition(project, true);
  const frame = Math.max(0, Math.min(comp.durationInFrames - 1, Math.round(t * project.fps)));
  const out = path.join(projectDir(project.id), `still_${frame}.jpeg`);
  await renderStill({ serveUrl: url, composition: comp, inputProps, frame, output: out, imageFormat: "jpeg", jpegQuality: 80, scale: 0.5 });
  const buf = fs.readFileSync(out);
  fs.unlinkSync(out);
  return buf;
}

const srtTime = (s: number) => {
  const ms = Math.round(s * 1000);
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), sec = Math.floor((ms % 60000) / 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`;
};

export type ExportPreset = "reel" | "small" | "max" | "4k";
/** reel = Instagram/TikTok quality (default), small = 720p light file for WhatsApp/preview, max = best quality (YouTube),
 *  4k = 2160x3840 from the 4K master (scripts/master4k.ts; else the 1080p master upscaled). */
const PRESETS: Record<ExportPreset, { crf: number; scale: number; audio: `${number}k`; suffix: string; hires?: boolean }> = {
  reel: { crf: 17, scale: 1, audio: "320k", suffix: "" },
  small: { crf: 24, scale: 2 / 3, audio: "160k", suffix: "_small" },
  max: { crf: 14, scale: 1, audio: "320k", suffix: "_max" },
  "4k": { crf: 14, scale: 2, audio: "320k", suffix: "_4k", hires: true },
};

/** 4K master (2160x3840 30 fps, same crop + speed as master.mp4) made from the original upload the first time a 4K
 *  export needs it (same as scripts/master4k.ts), so the 4K export uses his camera's real detail, not an upscale.
 *  Kept next to the project and reused. Skipped when the original is under 4K. */
async function ensureMaster4k(project: Project) {
  const src = project.source;
  if (!src?.original) return;
  const dir = projectDir(project.id);
  const speed = (src as { speed?: number }).speed ?? 1;
  const name = src.master4k ?? `master4k${speed !== 1 ? `_x${Math.round(speed * 100)}` : ""}.mp4`;
  if (fs.existsSync(path.join(dir, name))) { src.master4k = name; return; }
  const info = await probe(path.join(dir, src.original));
  if (Math.max(info.width, info.height) < 3000) return;
  const cw = src.crop?.w ?? info.width, cx = src.crop?.x ?? 0, ch = Math.min(info.height, Math.round((cw * 16) / 9));
  const vf = `crop=${cw}:${ch}:${cx}:0,scale=2160:3840:flags=lanczos,setsar=1${speed !== 1 ? `,setpts=PTS/${speed}` : ""},fps=30`;
  await run(FFMPEG, ["-y", "-v", "error", "-i", path.join(dir, src.original), "-vf", vf, "-an", "-c:v", "libx264", "-preset", "fast", "-crf", "14",
    "-g", "30", "-pix_fmt", "yuv420p", path.join(dir, name)]);
  src.master4k = name;
}

/** Final export: H.264 1080x1920 30fps + .srt captions + a cover image (first frame with the hook title). */
export async function exportProject(project: Project, onProgress?: (p: number) => void, preset: ExportPreset = project.layout === "split" ? "4k" : "reel"): Promise<{ mp4: string; srt: string; cover: string; name: string }> {
  const P = PRESETS[preset] ?? PRESETS.reel;
  if (P.hires) { onProgress?.(0.001); await ensureMaster4k(project); }
  fs.mkdirSync(EXPORTS, { recursive: true });
  const { url, comp, inputProps } = await composition(project, false, P.hires);
  const d = new Date();
  const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}_${String(d.getHours()).padStart(2, "0")}-${String(d.getMinutes()).padStart(2, "0")}`;
  const name = `${project.name.replace(/[^\w؀-ۿ-]+/g, "_")}_${stamp}`;
  const mp4 = path.join(EXPORTS, `${name}${P.suffix}.mp4`);
  await renderMedia({
    serveUrl: url, composition: comp, inputProps, codec: "h264", crf: P.crf, pixelFormat: "yuv420p", colorSpace: "bt709",
    audioBitrate: P.audio, scale: P.scale, outputLocation: mp4, onProgress: ({ progress }) => onProgress?.(progress),
    // 8 GB PC: with little free RAM the video frame cache empties too fast ("No frame found at position").
    // Fewer parallel workers + an explicit cache sized from the free memory keeps the export reliable.
    ...renderBudget(P.hires),
    timeoutInMilliseconds: 120000,          // fonts come from Google Fonts: a slow connection must not fail the export
  });
  // final mix: sound effects can push the peak over Instagram's limit -> −14 LUFS, true peak ≤ −1 dBTP (picture copied as is)
  const fixed = mp4.replace(/\.mp4$/, "_lufs.mp4");
  await run(FFMPEG, ["-v", "error", "-y", "-i", mp4, "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.84:level=false",
    "-ar", "48000", "-c:a", "aac", "-b:a", P.audio, "-movflags", "+faststart", fixed]);
  fs.renameSync(fixed, mp4);
  // cover: the hook moment (title on screen) in full quality
  const hook = project.tracks.captions.find((c) => (c.props as { hook?: boolean }).hook);
  const t = hook ? Math.min(hook.end - 0.2, 0.9) : 0.9;
  const cover = path.join(EXPORTS, `${name}_cover.jpg`);
  await renderStill({ serveUrl: url, composition: comp, inputProps, frame: Math.round(t * project.fps), output: cover, imageFormat: "jpeg", jpegQuality: 92, scale: P.hires ? 2 : 1, timeoutInMilliseconds: 120000 });
  const srt = project.tracks.captions
    .map((c, i) => `${i + 1}\n${srtTime(c.start)} --> ${srtTime(c.end)}\n${c.props.text}\n`).join("\n");
  fs.writeFileSync(path.join(EXPORTS, `${name}.srt`), srt, "utf8");
  return { mp4: `/exports/${encodeURIComponent(name + P.suffix)}.mp4`, srt: `/exports/${encodeURIComponent(name)}.srt`, cover: `/exports/${encodeURIComponent(name)}_cover.jpg`, name };
}

/** Audio only (WAV) of the final mix, without rendering the picture: for remixing a finished export (e.g. quieter
 *  sound effects) and muxing it back onto the exported video with `-c:v copy`. */
export async function exportAudio(project: Project, out: string): Promise<string> {
  const { url, comp, inputProps } = await composition(project, false);
  await renderMedia({ serveUrl: url, composition: comp, inputProps, codec: "wav", outputLocation: out, ...renderBudget(false), timeoutInMilliseconds: 120000 });
  return out;
}
