// Speed a project's whole source up (voice pitch kept), before the build: new sped-up master / proxy / clean voice,
// and every time in the project data scaled (transcript, faces, silences, waveform, captions and other items).
// The original files stay; the old transcript is kept as transcript.x1.json. Run once per project.
//   npx tsx scripts/speed.ts <projectId> [1.1]
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import type { Item, Project, TrackName } from "../src/lib/types";
import { probe, waveform } from "../server/media";
import { BASE, FFMPEG, PROJECTS } from "../server/paths";
import { run } from "../server/run";

const ID = process.argv[2];
const F = Number(process.argv[3] ?? 1.1);
if (!ID || !(F > 1 && F <= 1.15)) throw new Error("usage: speed.ts <projectId> [factor 1.01–1.15]");
const dir = path.join(PROJECTS, ID);
const p: Project = (await (await fetch(`${BASE}/api/projects/${ID}`)).json()).project;
const src = p.source!;
if ((src as { speed?: number }).speed) throw new Error(`Already sped up ×${(src as { speed?: number }).speed}`);
const tag = `x${Math.round(F * 100)}`;
const out = (f: string) => f.replace(/(\.\w+)$/, `_${tag}$1`);
const r3 = (x: number) => Math.round(x * 1000) / 1000;
const t = (x: number) => r3(x / F);

// ---- media (the master keeps the same quality settings as the import) ----
const vf = `setpts=PTS/${F},fps=30`;
await run(FFMPEG, ["-y", "-v", "error", "-i", path.join(dir, src.master), "-vf", vf, "-af", `atempo=${F}`, "-c:v", "libx264", "-preset", "medium",
  "-crf", "17", "-g", "30", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", path.join(dir, out(src.master))]);
await run(FFMPEG, ["-y", "-v", "error", "-i", path.join(dir, src.proxy), "-vf", vf, "-af", `atempo=${F}`, "-c:v", "libx264", "-preset", "veryfast",
  "-crf", "26", "-g", "10", "-pix_fmt", "yuv420p", "-c:a", "aac", path.join(dir, out(src.proxy))]);
const audio = (src as { audio?: string }).audio;
if (audio) await run(FFMPEG, ["-y", "-v", "error", "-i", path.join(dir, audio), "-af", `atempo=${F}`, path.join(dir, out(audio))]);
console.log("media done");

// ---- data files (source seconds) ----
const read = <T>(f: string): T => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
const write = (f: string, v: unknown) => fs.writeFileSync(path.join(dir, f), JSON.stringify(v));
const words = read<{ start: number; end: number }[]>("transcript.json");
if (!fs.existsSync(path.join(dir, "transcript.x1.json"))) write("transcript.x1.json", words);
write("transcript.json", words.map((w) => ({ ...w, start: t(w.start), end: t(w.end) })));
if (fs.existsSync(path.join(dir, "faces.json"))) write("faces.json", read<{ t: number }[]>("faces.json").map((f) => ({ ...f, t: t(f.t) })));
if (fs.existsSync(path.join(dir, "silences.json"))) write("silences.json", read<[number, number][]>("silences.json").map(([a, b]) => [t(a), t(b)]));
if (audio) write("waveform.json", await waveform(path.join(dir, out(audio))));
for (const f of ["plan.json", "plan.suggested.json"]) {
  if (!fs.existsSync(path.join(dir, f))) continue;
  const plan = read<{ rows: { start: number; end: number }[] }>(f);
  for (const r of plan.rows) { r.start = +(r.start / F).toFixed(2); r.end = +(r.end / F).toFixed(2); }
  fs.writeFileSync(path.join(dir, f), JSON.stringify(plan, null, 1));
}

// ---- project ----
const dur = (await probe(path.join(dir, out(src.master)))).duration;
p.source = { ...src, master: out(src.master), proxy: out(src.proxy), ...(audio ? { audio: out(audio) } : {}), duration: dur, speed: F } as never;
for (const track of Object.keys(p.tracks) as TrackName[]) {
  for (const it of p.tracks[track] as Item[]) {
    it.start = t(it.start); it.end = t(it.end);
    const props = it.props as { in?: number; out?: number; words?: { start: number; end: number }[] };
    if (track === "video") { props.in = t(props.in!); props.out = Math.min(dur, t(props.out!)); }
    if (props.words) props.words = props.words.map((w) => ({ ...w, start: t(w.start), end: t(w.end) }));
  }
}
const put = await fetch(`${BASE}/api/projects/${ID}`, { method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ project: p, label: `Speed ×${F} (voice pitch kept)`, changed: [] }) });
console.log(put.status, `duration ${src.duration.toFixed(2)} s → ${dur.toFixed(2)} s`);
