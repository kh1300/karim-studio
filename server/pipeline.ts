// After an upload: probe -> (face-centred) 9:16 master + proxy -> clean voice -> faces -> transcript -> silences.
import fs from "node:fs";
import path from "node:path";
import type { TranscriptWord } from "../src/lib/types";
import { cleanAudio, detectSilences, makeVersions, probe, waveform } from "./media";
import { whisperHints } from "./learn";
import { PY, PYDIR, STYLE, projectDir } from "./paths";
import { run } from "./run";
import * as store from "./store";

const status = (id: string, stage: string, message: string, progress?: number) =>
  store.setStatus(id, { stage, message, progress });

// Buttons pressed while the video is still processing are queued here and run as soon as it is ready.
const pendingFile = (id: string) => path.join(projectDir(id), "pending.json");
export function queue(id: string, name: string) {
  const list: string[] = fs.existsSync(pendingFile(id)) ? JSON.parse(fs.readFileSync(pendingFile(id), "utf8")) : [];
  if (!list.includes(name)) list.push(name);
  fs.writeFileSync(pendingFile(id), JSON.stringify(list));
}
export function takeQueue(id: string): string[] {
  if (!fs.existsSync(pendingFile(id))) return [];
  const list = JSON.parse(fs.readFileSync(pendingFile(id), "utf8"));
  fs.unlinkSync(pendingFile(id));
  return list;
}

export const WHISPER_MODEL = () => process.env.WHISPER_MODEL || "large-v3";

export async function faces(video: string, rate = 2): Promise<{ t: number; x: number; y: number; w: number }[]> {
  return JSON.parse(await run(PY, [path.join(PYDIR, "faces.py"), video, String(rate)]));
}

export async function transcribe(audio: string, model = WHISPER_MODEL(), language = "ar",
  onProgress?: (seconds: number) => void): Promise<TranscriptWord[]> {
  const out = `${audio}.words.json`;
  const hintsFile = `${audio}.hints.json`;
  const latin = JSON.parse(fs.readFileSync(path.join(STYLE, "keywords.json"), "utf8")).keywords.map((k: { latin: string }) => k.latin);
  fs.writeFileSync(hintsFile, JSON.stringify(whisperHints(latin)));
  await run(PY, [path.join(PYDIR, "transcribe.py"), audio, model, language, out, hintsFile], {
    onErrLine: (l) => { try { const j = JSON.parse(l); if (typeof j.progress === "number") onProgress?.(j.progress); } catch { /* log line */ } },
  });
  const words = JSON.parse(fs.readFileSync(out, "utf8"));
  fs.unlinkSync(out);
  return words;
}

const median = (xs: number[]) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] : 0.5);
const write = (dir: string, name: string, data: unknown) => fs.writeFileSync(path.join(dir, name), JSON.stringify(data));

export async function ingest(id: string, original: string) {
  const dir = projectDir(id);
  status(id, "probe", "Reading the video…", 0.03);
  const info = await probe(original);

  let cx = 0.5;
  if (info.width / info.height > 9 / 16 + 0.01) {
    status(id, "faces", "Finding your face to crop 9:16…", 0.06);
    cx = median((await faces(original, 1)).map((f) => f.x));
  }
  status(id, "proxy", "Making the 9:16 preview and export versions…", 0.1);
  const crop = await makeVersions(original, dir, info, cx);
  const masterFile = path.join(dir, "master.mp4");
  const master = await probe(masterFile);

  let p = store.load(id);
  p.source = {
    original: path.basename(original), master: "master.mp4", proxy: "proxy.mp4",
    duration: master.duration, hasAudio: info.hasAudio, crop: { x: crop.x, w: crop.w },
  };
  p.tracks.video = [{ id: "v_main", start: 0, end: master.duration, props: { in: 0, out: master.duration } }];
  store.save(p, "Imported video");

  if (info.hasAudio) {
    status(id, "audio", "Cleaning your voice (noise, EQ, −14 LUFS)…", 0.35);
    await cleanAudio(masterFile, path.join(dir, "clean.wav"));
    write(dir, "waveform.json", await waveform(path.join(dir, "clean.wav")));
    p = store.load(id);
    p.source = { ...p.source!, audio: "clean.wav" };
    store.save(p, "Cleaned audio");
  }

  status(id, "faces", "Tracking your face for the zooms…", 0.45);
  write(dir, "faces.json", await faces(masterFile, 2));

  if (info.hasAudio) {
    status(id, "silences", "Detecting pauses…", 0.5);
    write(dir, "silences.json", await detectSilences(path.join(dir, "clean.wav"), -32, 0.15));
    status(id, "transcribe", `Listening to your darija (Whisper ${WHISPER_MODEL()})…`, 0.55);
    const dur = master.duration || 1;
    write(dir, "transcript.json", await transcribe(path.join(dir, "clean.wav"), undefined, undefined, (t) => {
      const k = Math.min(1, t / dur);
      status(id, "transcribe", `Listening to your darija… ${Math.round(k * 100)} %`, 0.55 + 0.44 * k);
    }));
    store.emit(id, { type: "transcript" });
  }
  status(id, "ready", "Ready", 1);

  // buttons pressed during processing (e.g. Auto-edit all) run now
  const queued = takeQueue(id);
  if (queued.length) {
    const { doMagic } = await import("./actions");
    for (const name of queued) {
      store.emit(id, { type: "chat", role: "tool", text: `▸ Video ready: running ${name === "all" ? "Auto-edit all" : name}` });
      doMagic(id, name as Parameters<typeof doMagic>[1]);
    }
  }

  // a brief typed at upload starts the auto-edit right away
  const brief = store.load(id).prompt?.trim();
  if (brief && process.env.ANTHROPIC_API_KEY) {
    const { runAgent } = await import("./agent");
    store.emit(id, { type: "chat", role: "user", text: `Auto-edit this video in my style. Brief: ${brief}` });
    await runAgent(id, `Auto-edit this video in my style. Brief: ${brief}`);
  }
}
