// Carousel page backend (2026-10-21): runs the carousel agent from the Karim Studio UI.
// Draft / AI edit = Claude Code CLI (`claude -p`, Karim's own login, no API key) following the carousel-agent skill.
// Render = scripts/carousel.ts (no AI). Long tasks are jobs the page polls. Decks live in ~/.claude/instagram/carousels.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type express from "express";
import { nanoid } from "nanoid";
import { EXPORTS, ROOT } from "./paths";

const DECKS = path.join(os.homedir(), ".claude", "instagram", "carousels");
const POSTS = path.join(EXPORTS, "carousels");
const ALLOWED = [
  "Read", "Write", "Edit", "Glob", "Grep", "WebSearch", "WebFetch", "Skill",
  "Bash(npx tsx scripts/siterec.ts:*)", "Bash(npx tsx scripts/famous.ts:*)", "Bash(npx tsx scripts/sitecap.ts:*)", "Bash(curl -sI:*)", "Bash(ls:*)", "Bash(python:*)",
  "Bash(server/.venv/Scripts/python.exe:*)",
].join(",");

interface Job { id: string; kind: "draft" | "edit" | "render"; status: "running" | "done" | "error"; log: string[]; result?: unknown; error?: string; started: number }
const jobs = new Map<string, Job>();

function startJob(kind: Job["kind"], cmd: string, args: string[], onDone: (job: Job, out: string) => void, stdin?: string): Job {
  const job: Job = { id: nanoid(8), kind, status: "running", log: [], started: Date.now() };
  jobs.set(job.id, job);
  const child = spawn(cmd, args, { cwd: ROOT, shell: process.platform === "win32", env: { ...process.env, FORCE_COLOR: "0" } });
  // the prompt goes through stdin: on Windows the shell would eat characters like < > | & in an argument
  if (stdin !== undefined) child.stdin.write(stdin);
  child.stdin.end();
  let out = "";
  const push = (chunk: Buffer) => {
    const text = chunk.toString();
    out += text;
    for (const line of text.split(/\r?\n/)) if (line.trim() && !/npm notice/.test(line)) job.log.push(line.slice(0, 400));
    if (job.log.length > 400) job.log.splice(0, job.log.length - 400);
  };
  child.stdout.on("data", push);
  child.stderr.on("data", push);
  child.on("close", (code) => {
    if (code !== 0 && job.status === "running") {
      job.status = "error";
      job.error = /not logged in|\/login/i.test(out) ? "Claude is not signed in on this PC: open the Carousel Agent icon once and type /login." : `Stopped (code ${code}). See the log.`;
      return;
    }
    try { onDone(job, out); if (job.status === "running") job.status = "done"; } catch (e) { job.status = "error"; job.error = String((e as Error).message ?? e); }
  });
  return job;
}

const q = (s: string) => `"${s.replace(/"/g, '\\"')}"`;
const CLAUDE_ARGS = ["-p", "--allowedTools", q(ALLOWED)];
const readDeck = (p: string) => ({ path: p, deck: JSON.parse(fs.readFileSync(p, "utf8")) });
const safeDeck = (p: string) => {
  const full = path.resolve(p);
  if (!full.startsWith(path.resolve(DECKS)) || !full.endsWith(".json")) throw new Error("Deck path outside the carousels folder");
  return full;
};
const postFolder = (deck: { date: string; slug: string }) => path.join(POSTS, `${deck.date}_${deck.slug}`);
const postFiles = (folder: string) => fs.existsSync(folder)
  ? fs.readdirSync(folder).filter((f) => /^\d+ - .*\.(jpg|mp4)$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b)) : [];

export function mount(app: express.Express, wrap: (fn: express.RequestHandler) => express.RequestHandler) {
  // 1. draft: Claude writes the deck JSON files (steps 1-4 of the skill), no render, no questions
  app.post("/api/carousel/draft", wrap(async (req, res) => {
    const account = String(req.body?.account ?? "@newwebai");
    const count = Math.min(3, Math.max(1, Number(req.body?.count ?? 1)));
    const topic = String(req.body?.topic ?? "").trim();
    const boost = String(req.body?.boost ?? "normal");
    const who = String(req.body?.who ?? "").trim();
    const boostLine = boost === "logo"
      ? `First slide boost: FAMOUS LOGOS on the cover (bigLogo + tiles, simple-icons only): ${who ? `use these: ${who}` : "you pick the logos that fit the topic"}. `
      : boost === "person"
      ? `First slide boost: a FAMOUS PERSON on the cover (section "Famous person on the cover" of the skill): ${who ? `the person is ${who}` : "you pick who fits the topic"}. Get the photo ONLY with scripts/famous.ts (real, freely licensed, Wikimedia Commons), check the cut-out, put its credit line in the cover's credit and in the caption. `
      : "";
    const prompt = `Use the carousel-agent skill (read ~/.claude/skills/carousel-agent/SKILL.md first and follow all its rules). ` +
      `Account: ${account === "both" ? "both accounts, one carousel each for @newwebai and @klifi.karim" : account}. Number of carousels: ${account === "both" ? 2 : count}. ` +
      `Topic: ${topic || "you choose (step 2 of the skill)"}. ${boostLine}Do ONLY steps 1-4 (read, pick, research, capture sites with scripts/siterec.ts if needed, ` +
      `write each deck JSON with caption, caption_en, hashtags, alt, keyword, dm and post {day,time}). Do NOT render and do NOT ask questions: ` +
      `Karim reviews the text in the Karim Studio page. Finish with exactly one line: DECKS: followed by the absolute paths of the deck JSON files, comma separated.`;
    const job = startJob("draft", "claude", CLAUDE_ARGS, (j, out) => {
      const m = out.match(/DECKS:\s*(.+)/);
      if (!m) throw new Error("The agent finished without writing decks. See the log.");
      j.result = m[1].split(",").map((s) => s.trim().replace(/^["'`<*]+|["'`.>*]+$/g, "")).filter(Boolean).map((p) => readDeck(safeDeck(p)));
    }, prompt);
    res.json({ job: job.id });
  }));

  // 2a. manual edits from the form
  app.put("/api/carousel/deck", wrap(async (req, res) => {
    const p = safeDeck(String(req.body?.path ?? ""));
    fs.writeFileSync(p, JSON.stringify(req.body.deck, null, 2));
    res.json(readDeck(p));
  }));
  // 2b. AI edit from an instruction
  app.post("/api/carousel/edit", wrap(async (req, res) => {
    const p = safeDeck(String(req.body?.path ?? ""));
    const instruction = String(req.body?.instruction ?? "").trim();
    if (!instruction) { res.status(400).json({ error: "Write what to change" }); return; }
    const prompt = `Use the carousel-agent skill rules (~/.claude/skills/carousel-agent/SKILL.md). Edit ONLY the deck JSON at ${p} ` +
      `following this request from Karim: "${instruction}". Keep everything else. Update caption_en if the caption changes. ` +
      `Do not render, do not ask questions. Finish with exactly one line: DONE`;
    const job = startJob("edit", "claude", CLAUDE_ARGS, (j) => { j.result = [readDeck(p)]; }, prompt);
    res.json({ job: job.id });
  }));

  // 3. confirm → render → post folder
  app.post("/api/carousel/render", wrap(async (req, res) => {
    const p = safeDeck(String(req.body?.path ?? ""));
    const job = startJob("render", "npx", ["tsx", "scripts/carousel.ts", q(p)], (j) => {
      const { deck } = readDeck(p);
      const folder = postFolder(deck);
      j.result = { folder: path.basename(folder), files: postFiles(folder) };
    });
    res.json({ job: job.id });
  }));

  app.get("/api/carousel/jobs/:id", (req, res) => {
    const job = jobs.get(String(req.params.id));
    if (!job) { res.status(404).json({ error: "unknown job" }); return; }
    res.json({ ...job, log: job.log.slice(-60), seconds: Math.round((Date.now() - job.started) / 1000) });
  });

  // past carousels (post folders) + their deck
  app.get("/api/carousel/list", (_req, res) => {
    const decks = fs.existsSync(DECKS) ? fs.readdirSync(DECKS).filter((f) => f.endsWith(".json")) : [];
    const items = decks.map((f) => {
      const p = path.join(DECKS, f);
      try {
        const deck = JSON.parse(fs.readFileSync(p, "utf8"));
        const folder = postFolder(deck);
        return { path: p, account: deck.account, date: deck.date, slug: deck.slug, title: deck.slides?.[0]?.title ?? deck.slug,
          folder: path.basename(folder), files: postFiles(folder), mtime: fs.statSync(p).mtimeMs };
      } catch { return null; }
    }).filter(Boolean).sort((a, b) => (b!.mtime - a!.mtime));
    res.json(items);
  });
  app.get("/api/carousel/deck", wrap(async (req, res) => { res.json(readDeck(safeDeck(String(req.query.path ?? "")))); }));
  app.get("/api/carousel/note/:folder", (req, res) => {
    const f = path.join(POSTS, path.basename(String(req.params.folder)), "POST_NOTE.txt");
    res.type("text/plain; charset=utf-8").send(fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "");
  });
  app.post("/api/carousel/open/:folder", (req, res) => {
    const f = path.join(POSTS, path.basename(String(req.params.folder)));
    if (fs.existsSync(f)) spawn("explorer", [f], { detached: true, stdio: "ignore" }).unref();
    res.json({ ok: true });
  });
}
