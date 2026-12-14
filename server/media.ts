// ffmpeg / ffprobe work: probe, 9:16 master + proxy, audio cleanup, silence detection, waveform.
import fs from "node:fs";
import path from "node:path";
import { ASSETS, FFMPEG, FFPROBE } from "./paths";
import { run } from "./run";

export interface Probe { duration: number; width: number; height: number; rotation: number; hasAudio: boolean; fps: number }

export async function probe(file: string): Promise<Probe> {
  const out = await run(FFPROBE, ["-v", "error", "-print_format", "json", "-show_streams", "-show_format", file]);
  const j = JSON.parse(out);
  const v = j.streams.find((s: { codec_type: string }) => s.codec_type === "video");
  const a = j.streams.find((s: { codec_type: string }) => s.codec_type === "audio");
  const rot = Number(v?.tags?.rotate ?? v?.side_data_list?.find((d: { rotation?: number }) => d.rotation !== undefined)?.rotation ?? 0);
  const [n, d] = String(v?.r_frame_rate ?? "30/1").split("/").map(Number);
  let width = v?.width ?? 1080;
  let height = v?.height ?? 1920;
  if (Math.abs(rot) === 90 || Math.abs(rot) === 270) [width, height] = [height, width];
  return { duration: Number(j.format.duration), width, height, rotation: rot, hasAudio: !!a, fps: d ? n / d : 30 };
}

/** Crop window (in source pixels, after rotation) for a 9:16 frame centred on cx (0..1). */
export function crop916(p: Probe, cx = 0.5): { x: number; w: number; h: number } {
  const target = 9 / 16;
  if (p.width / p.height <= target + 0.001) return { x: 0, w: p.width, h: p.height };   // already vertical
  const w = Math.round((p.height * target) / 2) * 2;
  const x = Math.round(Math.min(Math.max(cx * p.width - w / 2, 0), p.width - w) / 2) * 2;
  return { x, w, h: p.height };
}

/** Master (1080x1920 export quality) and proxy (540x960, keyframe every 10 frames for fast scrubbing). */
export async function makeVersions(input: string, dir: string, p: Probe, cx = 0.5) {
  const c = crop916(p, cx);
  const vf = (w: number, h: number) =>
    `crop=${c.w}:${c.h}:${c.x}:0,scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},setsar=1,fps=30`;
  const audio = p.hasAudio ? ["-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2"] : ["-an"];
  await run(FFMPEG, ["-y", "-v", "error", "-i", input, "-vf", vf(540, 960), "-c:v", "libx264", "-preset", "veryfast",
    "-crf", "26", "-g", "10", "-pix_fmt", "yuv420p", ...audio, path.join(dir, "proxy.mp4")]);
  await run(FFMPEG, ["-y", "-v", "error", "-i", input, "-vf", vf(1080, 1920), "-c:v", "libx264", "-preset", "medium",
    "-crf", "17", "-g", "30", "-pix_fmt", "yuv420p", ...audio, path.join(dir, "master.mp4")]);
  await run(FFMPEG, ["-y", "-v", "error", "-ss", String(Math.min(1, p.duration / 2)), "-i", path.join(dir, "proxy.mp4"),
    "-frames:v", "1", "-q:v", "4", path.join(dir, "thumb.jpg")]);
  return c;
}

/** Voice cleanup: high-pass, denoise, presence EQ, compression, loudness -14 LUFS. */
export type VoiceMode = "off" | "light" | "strong";

/** Studio voice. light = gentle denoise + EQ + de-ess + compression (default); strong = noisy rooms (FFT + non-local
 *  means denoise, gate, and the RNNoise neural model when assets/models/voice.rnnn exists); off = loudness only. */
export async function cleanAudio(input: string, out: string, lufs = -14, mode: VoiceMode = "light") {
  const norm = `loudnorm=I=${lufs}:TP=-1.5:LRA=9`;
  const model = path.join(ASSETS, "models", "voice.rnnn");
  // ffmpeg filter paths: forward slashes and an escaped drive colon (C\:/...)
  const rnn = fs.existsSync(model) ? [`arnndn=m='${model.replace(/\\/g, "/").replace(":", "\\:")}':mix=0.85`] : [];
  const chains: Record<VoiceMode, string[]> = {
    off: ["highpass=f=60", norm],
    light: [
      "highpass=f=80", "lowpass=f=12000", "afftdn=nr=12:nf=-35",
      "equalizer=f=200:t=q:w=1:g=-2", "equalizer=f=3500:t=q:w=1.2:g=3", "deesser=i=0.4:m=0.5:f=0.5",
      "acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=2", norm,
    ],
    strong: [
      "highpass=f=90", "lowpass=f=11000", ...rnn, "afftdn=nr=20:nf=-30:tn=1", "anlmdn=s=5:p=0.002:r=0.006",
      "agate=threshold=0.02:ratio=2:attack=5:release=200",
      "equalizer=f=250:t=q:w=1:g=-3", "equalizer=f=3200:t=q:w=1.2:g=4", "deesser=i=0.6:m=0.5:f=0.5",
      "acompressor=threshold=-22dB:ratio=3.5:attack=5:release=150:makeup=3", norm,
    ],
  };
  const af = chains[mode].join(",");
  await run(FFMPEG, ["-y", "-v", "error", "-i", input, "-vn", "-af", af, "-ar", "48000", "-ac", "2", out]);
}

/** Pauses in the audio (source seconds). */
export async function detectSilences(input: string, noiseDb = -32, min = 0.2): Promise<[number, number][]> {
  // silencedetect reports on stderr, so read it directly
  const { spawn } = await import("node:child_process");
  const text: string = await new Promise((resolve) => {
    let err = "";
    const p = spawn(FFMPEG, ["-hide_banner", "-nostats", "-i", input, "-af", `silencedetect=noise=${noiseDb}dB:d=${min}`, "-f", "null", "-"], { windowsHide: true });
    p.stderr.on("data", (d) => { err += d.toString(); });
    p.on("close", () => resolve(err));
  });
  const starts = [...text.matchAll(/silence_start: (-?[\d.]+)/g)].map((m) => Math.max(0, Number(m[1])));
  const ends = [...text.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  return starts.map((s, i) => [s, ends[i] ?? s] as [number, number]).filter(([a, b]) => b > a);
}

/** Peaks for the timeline waveform: one value 0..1 per 1/50 s. */
export async function waveform(input: string): Promise<number[]> {
  const { spawn } = await import("node:child_process");
  const buf: Buffer = await new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    const p = spawn(FFMPEG, ["-v", "error", "-i", input, "-vn", "-ac", "1", "-ar", "2000", "-f", "s16le", "-"], { windowsHide: true });
    p.stdout.on("data", (d) => chunks.push(d));
    p.on("error", reject);
    p.on("close", () => resolve(Buffer.concat(chunks)));
  });
  const samples = buf.length / 2;
  const per = 40;   // 2000 Hz / 50 per second
  const peaks: number[] = [];
  for (let i = 0; i < samples; i += per) {
    let m = 0;
    for (let j = i; j < Math.min(i + per, samples); j++) m = Math.max(m, Math.abs(buf.readInt16LE(j * 2)));
    peaks.push(Math.round((m / 32768) * 100) / 100);
  }
  return peaks;
}
