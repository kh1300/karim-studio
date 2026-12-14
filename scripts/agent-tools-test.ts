// Runs a scripted auto-edit through the agent's own tools (no API key needed) and saves a few frames.
// usage: npx tsx scripts/agent-tools-test.ts <projectId> <outDir>
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { exec } from "../server/agent";
import * as store from "../server/store";

const [id, outDir] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });

async function tool(name: string, input: Record<string, unknown> = {}) {
  const r = await exec(id, name, input);
  if (r.project) store.save(r.project, r.label ?? name, "agent", r.changed ?? []);
  const text = r.text.length > 300 ? `${r.text.slice(0, 300)}…` : r.text;
  console.log(`▸ ${name} ${JSON.stringify(input)} -> ${r.label ?? text}`);
  if (r.image) fs.writeFileSync(path.join(outDir, `frame_${String(input.time).replace(".", "_")}.jpg`), r.image);
  return r;
}

const transcript = JSON.parse((await exec(id, "get_transcript", {})).text) as { i: number; text: string; t: number | null }[];
console.log(`transcript: ${transcript.length} words: ${transcript.slice(0, 12).map((w) => w.text).join(" ")} …`);
await tool("remove_silences", {});
const caps = JSON.parse((await tool("build_captions", {})).text) as { id: string; text: string }[];
console.log(`captions: ${caps.length}`);
await tool("add_caption", { start: 0, end: 1.5, text: "كان عندك ريستو؟", size: 110, y: 0.12 });
await tool("add_sfx", { name: "whoosh", time: 0 });
await tool("build_zooms", {});
await tool("add_icon", { name: "48h", time: 9.5, label: "48H" });
await tool("add_sfx", { name: "pop", time: 9.5 });
await tool("add_broll", { type: "phone", text: "Café Sousse", start: 7.6, end: 10.2 });
await tool("add_broll", { type: "google", text: "best café Sousse", start: 15, end: 17.5, layout: "half" });
await tool("add_sfx", { name: "whoosh", time: 7.6 });
await tool("add_effect", { type: "flash", time: 3 });
const proj = JSON.parse((await exec(id, "get_project", {})).text);
console.log(`duration ${proj.duration}s, static gaps: ${JSON.stringify(proj.static_gaps)}`);
for (const t of [0.6, 5, 8.5, 16]) await tool("render_preview_frame", { time: t });
