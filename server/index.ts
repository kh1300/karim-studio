import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import cors from "cors";
import express from "express";
import multer from "multer";
import { nanoid } from "nanoid";
import { emptyTracks, type Project } from "../src/lib/types";
import { ASSETS, EXPORTS, PORT, PROJECTS, ROOT, STYLE, projectDir } from "./paths";
import * as actions from "./actions";
import { clearChat, exec as execTool, isRunning, runAgent } from "./agent";
import { ingest, queue } from "./pipeline";
import * as store from "./store";
import { mount as mountCarousel } from "./carousel";
import { mount as mountContent } from "./content";

fs.mkdirSync(PROJECTS, { recursive: true });
fs.mkdirSync(EXPORTS, { recursive: true });

const app = express();
app.use(cors());
app.use(express.json({ limit: "20mb" }));
app.use("/files", express.static(PROJECTS, { acceptRanges: true }));
app.use("/assets", express.static(ASSETS));
app.use("/exports", express.static(EXPORTS));

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, _file, cb) => {
      const id = (req as unknown as { projectId: string }).projectId;
      const dir = projectDir(id);
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (_req, file, cb) => cb(null, `original${path.extname(file.originalname).toLowerCase() || ".mp4"}`),
  }),
  limits: { fileSize: 4 * 1024 * 1024 * 1024 },
});

const wrap = (fn: express.RequestHandler): express.RequestHandler => async (req, res, next) => {
  try { await fn(req, res, next); } catch (e) { console.error(e); res.status(500).json({ error: String((e as Error).message ?? e) }); }
};

app.get("/api/health", (_req, res) => res.json({ ok: true }));
mountCarousel(app, wrap);
mountContent(app, wrap);
app.get("/api/projects", (_req, res) => res.json(store.list()));

app.post("/api/projects", (req, _res, next) => {
  (req as unknown as { projectId: string }).projectId = `p_${nanoid(8)}`;
  next();
}, upload.single("video"), wrap(async (req, res) => {
  const id = (req as unknown as { projectId: string }).projectId;
  if (!req.file) { res.status(400).json({ error: "No video file" }); return; }
  const now = new Date().toISOString();
  const project: Project = {
    id, name: path.parse(req.file.originalname).name, fps: 30, width: 1080, height: 1920,
    tracks: emptyTracks(), createdAt: now, updatedAt: now, prompt: String(req.body?.prompt ?? ""),
  };
  store.save(project, "Created project");
  res.json({ id });
  ingest(id, req.file.path).catch((e) => store.setStatus(id, { stage: "error", message: String(e.message ?? e) }));
}));

app.get("/api/projects/:id", wrap(async (req, res) => {
  const id = String(req.params.id);
  if (!store.exists(id)) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ project: store.load(id), history: store.historyState(id), status: store.isReady(id) ? null : store.getStatus(id) });
}));

app.put("/api/projects/:id", wrap(async (req, res) => {
  const { project, label, changed } = req.body as { project: Project; label?: string; changed?: string[] };
  if (project.id !== req.params.id) { res.status(400).json({ error: "id mismatch" }); return; }
  store.save(project, label ?? "Edit", "user", changed ?? []);
  res.json({ ok: true, history: store.historyState(project.id) });
}));

app.post("/api/projects/:id/undo", wrap(async (req, res) => { res.json({ project: store.undo(String(req.params.id)) }); }));
app.post("/api/projects/:id/redo", wrap(async (req, res) => { res.json({ project: store.redo(String(req.params.id)) }); }));
app.post("/api/projects/:id/history/:index", wrap(async (req, res) => {
  res.json({ project: store.goTo(String(req.params.id), Number(req.params.index)) });
}));

app.get("/api/projects/:id/events", (req, res) => {
  res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache", Connection: "keep-alive" });
  res.write(`data: ${JSON.stringify({ type: "hello" })}\n\n`);
  store.subscribe(String(req.params.id), res);
  const ping = setInterval(() => res.write(": ping\n\n"), 20000);
  res.on("close", () => clearInterval(ping));
});

app.get("/api/projects/:id/faces", wrap(async (req, res) => { res.json(actions.facesOf(String(req.params.id))); }));
app.get("/api/projects/:id/waveform", wrap(async (req, res) => {
  const f = path.join(projectDir(String(req.params.id)), "waveform.json");
  res.json(fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : []);
}));

const pid = (req: express.Request) => String(req.params.id);

/** Auto buttons need the transcript: refuse (with a clear message) while the video is still processing,
 *  and refuse when the timeline has no video left. */
const needReady: express.RequestHandler = (req, res, next) => {
  const id = pid(req);
  if (!store.exists(id)) { res.status(404).json({ error: "Project not found" }); return; }
  if (!store.isReady(id)) {
    if (req.params.name === "all") {
      queue(id, "all");
      res.json({ queued: true, summary: "Auto-edit will start by itself as soon as the video is ready." });
      return;
    }
    const s = store.getStatus(id);
    res.status(409).json({ error: `Still processing your video (${s?.message ?? "…"}). Wait until it says Ready, or press ✨ Auto-edit all: it will run by itself when ready.` });
    return;
  }
  if (!store.load(id).tracks.video.length) {
    res.status(409).json({ error: "There is no video on the timeline. Use 🕘 History to restore an earlier version." });
    return;
  }
  next();
};

app.get("/api/projects/:id/transcript", wrap(async (req, res) => { res.json(actions.transcript(pid(req))); }));
app.put("/api/projects/:id/transcript", wrap(async (req, res) => { actions.saveTranscript(pid(req), req.body.words); res.json({ ok: true }); }));
app.post("/api/projects/:id/remove-silences", needReady, wrap(async (req, res) => { actions.doRemoveSilences(pid(req), req.body.threshold); res.json({ ok: true }); }));
app.post("/api/projects/:id/captions", needReady, wrap(async (req, res) => { actions.doCaptions(pid(req), req.body.maxWords); res.json({ ok: true }); }));
app.post("/api/projects/:id/zooms", needReady, wrap(async (req, res) => { actions.doZooms(pid(req)); res.json({ ok: true }); }));
app.post("/api/projects/:id/magic/:name", needReady, wrap(async (req, res) => {
  res.json({ summary: actions.doMagic(pid(req), String(req.params.name) as actions.MagicName) });
}));
app.post("/api/projects/:id/smart-trim", needReady, wrap(async (req, res) => { res.json({ summary: actions.doSmartTrim(pid(req), req.body.mode ?? "natural") }); }));
app.get("/api/projects/:id/trim-suggestions", wrap(async (req, res) => { res.json(actions.trimSuggestions(pid(req), (req.query.mode as never) ?? "natural")); }));
app.post("/api/projects/:id/voice", needReady, wrap(async (req, res) => {
  const mode = String(req.body.mode ?? "light");
  if (!["off", "light", "strong"].includes(mode)) { res.status(400).json({ error: "mode must be off, light or strong" }); return; }
  await actions.doVoice(pid(req), mode as never);
  res.json({ ok: true });
}));
// Planning page: one row per script line (scene type, animation category, Karim's notes). plan.json in the project.
app.get("/plan/:id", (_req, res) => res.sendFile(path.join(ROOT, "server", "plan.html")));
app.get("/api/projects/:id/plan", wrap(async (req, res) => {
  const dir = projectDir(pid(req));
  const f = path.join(dir, req.query.suggested ? "plan.suggested.json" : "plan.json");
  if (!fs.existsSync(f)) { res.status(404).json({ error: "No plan yet: ask Claude to suggest one." }); return; }
  res.json(JSON.parse(fs.readFileSync(f, "utf8")));
}));
app.put("/api/projects/:id/plan", wrap(async (req, res) => {
  const plan = { ...req.body, savedAt: new Date().toISOString() };
  fs.writeFileSync(path.join(projectDir(pid(req)), "plan.json"), JSON.stringify(plan, null, 1));
  store.emit(pid(req), { type: "chat", role: "tool", text: "▸ Plan saved by Karim" });
  res.json({ ok: true });
}));
app.put("/api/projects/:id/captions", wrap(async (req, res) => {
  res.json({ ok: true, changed: actions.doEditCaptions(pid(req), (req.body?.edits ?? []) as actions.CaptionEdit[]) });
}));
app.get("/api/projects/:id/hook", wrap(async (req, res) => { res.json(actions.doHook(pid(req))); }));
app.post("/api/projects/:id/hook/title", wrap(async (req, res) => { actions.doHookTitle(pid(req), String(req.body.text ?? "")); res.json({ ok: true }); }));
app.get("/api/projects/:id/check", wrap(async (req, res) => { res.json(actions.doCheck(pid(req))); }));
app.post("/api/projects/:id/check/fix", wrap(async (req, res) => { res.json(actions.doFixAll(pid(req))); }));
app.post("/api/projects/:id/template", wrap(async (req, res) => { actions.doTemplate(pid(req), String(req.body.template ?? "latin")); res.json({ ok: true }); }));
app.post("/api/projects/:id/layout", wrap(async (req, res) => { actions.doLayout(pid(req), String(req.body.layout ?? "full")); res.json({ ok: true }); }));
app.post("/api/projects/:id/look", wrap(async (req, res) => { actions.doLook(pid(req), String(req.body.look ?? "natural")); res.json({ ok: true }); }));
app.post("/api/projects/:id/cut-words", needReady, wrap(async (req, res) => { actions.doCutWords(pid(req), req.body.indices); res.json({ ok: true }); }));
app.post("/api/projects/:id/reprocess", wrap(async (req, res) => {
  const dir = projectDir(pid(req));
  const original = fs.readdirSync(dir).find((f) => f.startsWith("original"));
  if (!original) { res.status(404).json({ error: "original missing" }); return; }
  res.json({ ok: true });
  ingest(pid(req), path.join(dir, original)).catch((e) => store.emit(pid(req), { type: "status", stage: "error", message: String(e.message ?? e) }));
}));

app.post("/api/projects/:id/agent", wrap(async (req, res) => {
  const message = String(req.body?.message ?? "").trim();
  if (!message) { res.status(400).json({ error: "Empty message" }); return; }
  if (!process.env.ANTHROPIC_API_KEY) { res.status(400).json({ error: "Add your ANTHROPIC_API_KEY to the .env file, then restart start.bat." }); return; }
  if (isRunning(pid(req))) { res.status(409).json({ error: "The agent is still working, wait for it to finish." }); return; }
  res.json({ ok: true });
  runAgent(pid(req), message).catch((e) => store.emit(pid(req), { type: "chat", role: "agent", text: `⚠️ ${e.message}` }));
}));
// Run agent tools directly (used when Claude edits from the chat, no API key needed). Same tools as the agent,
// every change saved as a version and pushed live to the open editor.
app.post("/api/projects/:id/tools", wrap(async (req, res) => {
  const id = pid(req);
  const calls = (req.body?.calls ?? []) as { name: string; input?: Record<string, unknown> }[];
  const results: { name: string; text: string; image?: string; label?: string; error?: string }[] = [];
  const framesDir = path.join(projectDir(id), "frames");
  for (const c of calls) {
    try {
      const r = await execTool(id, c.name, c.input ?? {});
      if (r.project) store.save(r.project, r.label ?? c.name, "agent", r.changed ?? []);
      if (r.label) store.emit(id, { type: "chat", role: "tool", text: `▸ ${r.label}` });
      let image: string | undefined;
      if (r.image) {
        fs.mkdirSync(framesDir, { recursive: true });
        image = path.join(framesDir, `frame_${String(c.input?.time ?? "0").replace(".", "_")}.jpg`);
        fs.writeFileSync(image, r.image);
      }
      results.push({ name: c.name, text: r.text, label: r.label, image });
    } catch (e) {
      results.push({ name: c.name, text: "", error: String((e as Error).message ?? e) });
    }
  }
  res.json(results);
}));
app.post("/api/projects/:id/say", wrap(async (req, res) => {
  store.emit(pid(req), { type: "chat", role: "agent", text: String(req.body?.text ?? "") });
  res.json({ ok: true });
}));

app.post("/api/projects/:id/agent/clear", wrap(async (req, res) => { clearChat(pid(req)); res.json({ ok: true }); }));

app.post("/api/projects/:id/export", wrap(async (req, res) => {
  res.json(await actions.doExport(pid(req), (req.body?.preset ?? "reel") as never));
}));

// API key: the user pastes it in the AI agent tab. Saved to .env, applied immediately, never sent back.
const ENV_FILE = path.join(ROOT, ".env");
app.get("/api/settings", (_req, res) => {
  res.json({ hasKey: !!process.env.ANTHROPIC_API_KEY?.trim(), model: process.env.CLAUDE_MODEL || "claude-opus-5-5" });
});
app.post("/api/settings", wrap(async (req, res) => {
  const key = String(req.body?.anthropicKey ?? "").trim();
  if (!/^sk-ant-[A-Za-z0-9_-]{20,}$/.test(key)) { res.status(400).json({ error: "That doesn't look like a Claude API key (it starts with sk-ant-)." }); return; }
  let env = fs.existsSync(ENV_FILE) ? fs.readFileSync(ENV_FILE, "utf8") : "";
  env = /^ANTHROPIC_API_KEY=.*$/m.test(env) ? env.replace(/^ANTHROPIC_API_KEY=.*$/m, `ANTHROPIC_API_KEY=${key}`) : `ANTHROPIC_API_KEY=${key}\n${env}`;
  fs.writeFileSync(ENV_FILE, env);
  process.env.ANTHROPIC_API_KEY = key;
  res.json({ hasKey: true });
}));

// Website screenshots for the phone scene: assets/screens/*.jpg|png|webp
app.get("/api/screens", (_req, res) => {
  const dir = path.join(ASSETS, "screens");
  res.json(fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).map((f) => `/assets/screens/${encodeURIComponent(f)}`) : []);
});
app.post("/api/projects/:id/watermark", wrap(async (req, res) => {
  const p = store.load(pid(req));
  p.watermark = String(req.body.text ?? "");
  store.save(p, p.watermark ? `Watermark: ${p.watermark}` : "Watermark off", "user", []);
  res.json({ ok: true });
}));
app.get("/api/style", (_req, res) => {
  res.json({ json: JSON.parse(fs.readFileSync(path.join(STYLE, "style.json"), "utf8")), md: fs.readFileSync(path.join(STYLE, "STYLE.md"), "utf8") });
});

app.listen(PORT, () => console.log(`Karim Studio server on http://localhost:${PORT}`));
