// Cut breaths and pauses (Karim, 2026-10-16: "remove my breathing sound and the bad pause").
// Finds every stretch of the cleaned voice under −24 dB for ≥ 0.12 s (pauses and breaths; Whisper's word times touch,
// so they can't show the gaps) and cuts it, keeping a 0.05 s margin on each side so no word is clipped.
// Works on the version before the build (captions + speed), so rerun build-<video>.ts and sound-<video>.ts after it.
//   npx tsx scripts/cut-breaths.ts <projectId> [--db -24] [--min 0.12] [--margin 0.05] [--extra 3.07-3.53,…] [--dry]
// --extra: hand-picked noises to cut too, in SOURCE seconds (e.g. the mouth clicks before "1" in karim chy)
import "dotenv/config";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { cutRange } from "../src/lib/ops";
import type { Project } from "../src/lib/types";
import { BASE, FFMPEG, PROJECTS } from "../server/paths";
import { run } from "../server/run";

const ID = process.argv[2];
const opt = (k: string, d: number) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? Number(process.argv[i + 1]) : d; };
const DB = opt("db", -24), MIN = opt("min", 0.12), MARGIN = opt("margin", 0.05);
const dir = path.join(PROJECTS, ID);

// start from the last version before the first build (Karim's captions, no scenes yet)
const hist = JSON.parse(fs.readFileSync(path.join(dir, "history.json"), "utf8")) as { stack: { file: string; label: string }[]; index: number };
const firstBuild = hist.stack.findIndex((e) => e.label.startsWith("Build from plan"));
const base = firstBuild > 0 ? hist.stack[firstBuild - 1] : hist.stack[hist.index];
let p: Project = { ...JSON.parse(fs.readFileSync(path.join(dir, "versions", base.file), "utf8")), id: ID };
if (p.tracks.video.length !== 1) throw new Error("expected one uncut clip: breaths were already cut?");
const clip = p.tracks.video[0];

// loudness every 10 ms of the voice the video plays
const pcm = path.join(os.tmpdir(), `${ID}_voice.pcm`);
await run(FFMPEG, ["-v", "error", "-y", "-i", path.join(dir, (p.source as { audio?: string }).audio ?? p.source!.master), "-ac", "1", "-ar", "16000", "-f", "s16le", pcm]);
const b = fs.readFileSync(pcm), win = 160, db: number[] = [], zcr: number[] = [];
for (let i = 0; i + win <= b.length / 2; i += win) {
  let s = 0, z = 0, prev = 0;
  for (let k = 0; k < win; k++) { const v = b.readInt16LE((i + k) * 2) / 32768; s += v * v; if (k && (v >= 0) !== (prev >= 0)) z++; prev = v; }
  db.push(10 * Math.log10(s / win + 1e-12)); zcr.push(z / win);
}
// a breath is noisy (high zero-crossing rate): cut it closer (0.02 s) and from 0.08 s long; pauses keep the 0.05 s margin
const noisy = (a: number, c: number) => zcr.slice(a, c).reduce((x, y) => x + y, 0) / Math.max(1, c - a) > 0.145;
const runs: [number, number, number][] = [];
let st: number | null = null;
for (let i = 0; i <= db.length; i++) {
  const quiet = i < db.length && db[i] < DB;
  if (quiet && st === null) st = i;
  if (!quiet && st !== null) { const br = noisy(st, i); if ((i - st) / 100 >= (br ? 0.08 : MIN)) runs.push([st / 100, i / 100, br ? 0.02 : MARGIN]); st = null; }
}
// source → output time on the single clip; never touch the first word or the last 0.3 s
const toOut = (s: number) => clip.start + (s - clip.props.in);
const xi = process.argv.indexOf("--extra");
const extra = xi > 0 ? process.argv[xi + 1].split(",").map((r) => r.split("-").map(Number).map(toOut) as [number, number]) : [];
// union of the automatic and the hand-picked ranges (overlapping cuts would cut twice)
const merged = [...runs.map(([a, c, m]) => [toOut(a) + m, toOut(c) - m] as [number, number]), ...extra].sort((x, y) => x[0] - y[0])
  .reduce<[number, number][]>((acc, r) => { const l = acc.at(-1); if (l && r[0] <= l[1]) l[1] = Math.max(l[1], r[1]); else acc.push([...r]); return acc; }, []);
const cuts = merged.filter(([a, c]) => c - a >= 0.03 && a > 0.2 && c < clip.end - 0.3);
const saved = cuts.reduce((x, [a, c]) => x + c - a, 0);
for (const [a, c] of cuts) console.log(`cut ${a.toFixed(2)}–${c.toFixed(2)} (${(c - a).toFixed(2)} s)`);
console.log(`${cuts.length} cuts, −${saved.toFixed(2)} s: ${clip.end.toFixed(2)} → ${(clip.end - saved).toFixed(2)} s`);
if (process.argv.includes("--dry")) process.exit(0);

for (const [a, c] of [...cuts].sort((x, y) => y[0] - x[0])) p = cutRange(p, a, c);   // from the end: earlier times stay valid
const put = await fetch(`${BASE}/api/projects/${ID}`, { method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ project: p, label: `Removed breaths + pauses (${cuts.length}, −${saved.toFixed(1)} s)`, changed: p.tracks.video.map((v) => v.id) }) });
console.log(put.status);
