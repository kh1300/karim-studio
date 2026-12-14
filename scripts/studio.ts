// Command line for editing from the Claude chat (no API key): Claude is the editor, the studio does the work.
//
//   npx tsx scripts/studio.ts import <video> ["brief"]   upload + process, waits until the transcript is ready
//   npx tsx scripts/studio.ts info <id>                  project summary + transcript (with output times)
//   npx tsx scripts/studio.ts tools <id> <calls.json>    run tool calls [{name, input}] (live in the open editor)
//   npx tsx scripts/studio.ts say <id> "text"            show a message in the editor's chat
//   npx tsx scripts/studio.ts export <id> [reel|small|max] render the final MP4 + SRT + cover + caption.txt
//   npx tsx scripts/studio.ts list
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const BASE = `http://localhost:${process.env.STUDIO_PORT ?? 8790}`;
const [cmd, ...args] = process.argv.slice(2);

async function api<T>(p: string, body?: unknown): Promise<T> {
  const r = await fetch(`${BASE}${p}`, body === undefined ? undefined : {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return r.json() as Promise<T>;
}

function longPost<T>(p: string, body: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request(`${BASE}${p}`, { method: "POST", headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(data) } }, (res) => {
      let out = "";
      res.on("data", (c) => (out += c));
      res.on("end", () => (res.statusCode && res.statusCode < 300 ? resolve(JSON.parse(out)) : reject(new Error(`${res.statusCode} ${out}`))));
    });
    req.setTimeout(0);
    req.on("error", reject);
    req.end(data);
  });
}

async function main() {
  await fetch(`${BASE}/api/health`).catch(() => { throw new Error("Karim Studio is not running. Start it first (start.bat)."); });
  switch (cmd) {
    case "list": console.log(JSON.stringify(await api("/api/projects"), null, 1)); break;
    case "import": {
      const file = path.resolve(args[0]);
      const fd = new FormData();
      fd.append("prompt", "");                       // no auto-run of the API agent: Claude edits from the chat
      fd.append("video", new Blob([fs.readFileSync(file)]), path.basename(file));
      const r = await fetch(`${BASE}/api/projects`, { method: "POST", body: fd });
      const { id } = await r.json() as { id: string };
      console.log(`project ${id}: processing…`);
      const t0 = Date.now();
      for (;;) {
        await new Promise((ok) => setTimeout(ok, 5000));
        const words = await api<unknown[]>(`/api/projects/${id}/transcript`).catch(() => []);
        const p = await api<{ project: { source?: { hasAudio: boolean } } }>(`/api/projects/${id}`);
        if (words.length || (p.project.source && !p.project.source.hasAudio)) break;
        if (Date.now() - t0 > 30 * 60_000) throw new Error("Processing took more than 30 minutes");
      }
      console.log(`ready in ${Math.round((Date.now() - t0) / 1000)}s: ${id}`);
      break;
    }
    case "info": {
      const r = await api<{ name: string; text: string }[]>(`/api/projects/${args[0]}/tools`, { calls: [{ name: "get_project" }, { name: "get_transcript" }] });
      console.log(r.map((x) => `== ${x.name}\n${x.text}`).join("\n"));
      break;
    }
    case "tools": {
      const src = args[1];
      const calls = JSON.parse((fs.existsSync(src) ? fs.readFileSync(src, "utf8") : src).replace(/^﻿/, ""));   // Windows editors add a BOM
      const r = await api<{ name: string; text: string; label?: string; image?: string; error?: string }[]>(`/api/projects/${args[0]}/tools`, { calls });
      for (const x of r) console.log(`▸ ${x.name}: ${x.error ? `ERROR ${x.error}` : x.label ?? (x.text.length > 400 ? `${x.text.slice(0, 400)}…` : x.text)}${x.image ? `  [${x.image}]` : ""}`);
      break;
    }
    case "say": await api(`/api/projects/${args[0]}/say`, { text: args.slice(1).join(" ") }); break;
    case "export": {
      // plain http (no timeout): fetch() gives up after 300 s, and a 30 s reel takes ~5 min to render on this PC
      const r = await longPost<{ mp4: string; srt: string; cover: string; caption: string }>(`/api/projects/${args[0]}/export`, { preset: args[1] ?? "reel" });
      console.log(`exported: ${[r.mp4, r.srt, r.cover, r.caption].map(decodeURIComponent).join("  ")}`);
      break;
    }
    default: console.log("commands: list | import <video> | info <id> | tools <id> <calls.json> | say <id> text | export <id>");
  }
}

main().catch((e) => { console.error(String(e.message ?? e)); process.exit(1); });
