// 4K master (2160x3840, 30 fps) from the original upload, with the same 9:16 crop and speed as the 1080p master,
// so the "4k" export preset renders real 4K detail instead of an upscale. No audio (the voice is clean.wav).
//   npx tsx scripts/master4k.ts <projectId>
import "dotenv/config";
import path from "node:path";
import type { Project } from "../src/lib/types";
import { probe } from "../server/media";
import { BASE, FFMPEG, PROJECTS } from "../server/paths";
import { run } from "../server/run";

const ID = process.argv[2];
const dir = path.join(PROJECTS, ID);
const p: Project = (await (await fetch(`${BASE}/api/projects/${ID}`)).json()).project;
const src = p.source!;
const speed = (src as { speed?: number }).speed ?? 1;
const info = await probe(path.join(dir, src.original));
const cw = src.crop?.w ?? info.width, cx = src.crop?.x ?? 0, ch = Math.min(info.height, Math.round((cw * 16) / 9));
const out = `master4k${speed !== 1 ? `_x${Math.round(speed * 100)}` : ""}.mp4`;
const vf = `crop=${cw}:${ch}:${cx}:0,scale=2160:3840:flags=lanczos,setsar=1${speed !== 1 ? `,setpts=PTS/${speed}` : ""},fps=30`;
await run(FFMPEG, ["-y", "-v", "error", "-i", path.join(dir, src.original), "-vf", vf, "-an", "-c:v", "libx264", "-preset", "fast", "-crf", "15",
  "-g", "30", "-pix_fmt", "yuv420p", path.join(dir, out)]);
const d = (await probe(path.join(dir, out))).duration;
const cur: Project = (await (await fetch(`${BASE}/api/projects/${ID}`)).json()).project;
cur.source = { ...cur.source!, master4k: out };
const put = await fetch(`${BASE}/api/projects/${ID}`, { method: "PUT", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ project: cur, label: "4K master", changed: [] }) });
console.log(put.status, `${out}: ${d.toFixed(2)} s (1080p master ${src.duration.toFixed(2)} s)`);
