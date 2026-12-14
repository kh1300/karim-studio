// Mix a vocal-only nasheed bed under an exported reel (Karim, 2026-10-16: "in bg with no interrupting my voice").
// The bed sits ~14 dB under the voice (−28 LUFS against −14), and ducks gently while Karim speaks (≈ −31 LUFS over the reel, 17 dB under the voice = Instagram slider 10–15 %; ratio 4 / threshold 0.02 buried it at −45)
// (sidechain on the reel's own audio); fade in 0.4 s, fade out over the last 1.2 s; then the export's usual
// loudness pass (−14 LUFS, limiter). The picture is copied untouched. Never music with instruments.
//   npx tsx scripts/add-bed.ts <reel.mp4> <nasheed audio> [--start 2.2] [--lufs -28]
import fs from "node:fs";
import path from "node:path";
import { probe } from "../server/media";
import { FFMPEG } from "../server/paths";
import { run } from "../server/run";

const [reel, bed] = process.argv.slice(2);
const opt = (k: string, d: number) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? Number(process.argv[i + 1]) : d; };
const START = opt("start", 0), LUFS = opt("lufs", -28), TARGET = opt("target", -14);   // --target: final loudness (Karim 2026-11-13 "volume up my voice": -11)
if (!reel || !bed || !fs.existsSync(reel) || !fs.existsSync(bed)) throw new Error("usage: add-bed.ts <reel.mp4> <audio> [--start s] [--lufs -28]");
const dur = (await probe(reel)).duration;

// the bed's own loudness, to set its gain exactly
let bedLufs = -14;
await run(FFMPEG, ["-hide_banner", "-ss", String(START), "-t", String(dur), "-i", bed, "-af", "ebur128", "-f", "null", "-"], {
  onErrLine: (l) => { const m = l.match(/^\s+I:\s+(-?[\d.]+) LUFS/); if (m) bedLufs = Number(m[1]); },
});
const gain = LUFS - bedLufs;
const out = reel.replace(/\.mp4$/, "_nasheed.mp4");
const fc = [
  "[0:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit=2[voice][key]",
  `[1:a]atrim=start=${START}:duration=${dur},asetpts=PTS-STARTPTS,aformat=sample_rates=48000:channel_layouts=stereo,volume=${gain.toFixed(2)}dB,` +
    `afade=t=in:d=0.4,afade=t=out:st=${Math.max(0, dur - 1.2).toFixed(2)}:d=1.2[bed]`,
  "[bed][key]sidechaincompress=threshold=0.1:ratio=1.6:attack=15:release=350[ducked]",
  `[voice][ducked]amix=inputs=2:normalize=0:duration=first,loudnorm=I=${TARGET}:TP=-1:LRA=9,alimiter=limit=0.84:level=false[a]`,
].join(";");
await run(FFMPEG, ["-y", "-v", "error", "-i", reel, "-i", bed, "-filter_complex", fc, "-map", "0:v", "-map", "[a]",
  "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", out]);
console.log(`bed ${bedLufs.toFixed(1)} LUFS → ${LUFS} (gain ${gain.toFixed(1)} dB), from ${START}s, ${dur.toFixed(2)} s → ${path.basename(out)}`);
