// Content Studio backend (2026-10-29): the month plan, stages, "needs you" checkpoints, activity feed and agent jobs.
// State lives in D:\KarimStudio\content\<YYYY-MM>\ (calendar.json = the plan, written by the agent or the page;
// status.json = stages + checkpoints + activity + jobs, written ONLY by this server). The agent is `claude -p` with the
// content-agent skill on Karim's own login (no API key); it reports with plain lines (ACTIVITY:/PROGRESS:/STAGE:/
// CHECKPOINT:) that this server parses. Nothing here posts, schedules or sends anything.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type express from "express";
import { nanoid } from "nanoid";
import {
  STAGES, checkCalendar, hitsJumuah, type Calendar, type Checkpoint, type JobInfo, type Post, type Stage, type Status,
} from "../src/lib/content";
import { DATA, ROOT } from "./paths";

export const CONTENT = path.join(DATA, "content");
const IG = path.join(os.homedir(), ".claude", "instagram");
const IMAGES = new Set(["karim_profile_hd.png", "newwebai_logo_300.png"]);
const ALLOWED = [
  "Read", "Write", "Edit", "Glob", "Grep", "WebSearch", "WebFetch", "Skill",
  "Bash(ls:*)", "Bash(npx tsx scripts/siterec.ts:*)", "Bash(npx tsx scripts/sitecap.ts:*)",
].join(",");

const monthDir = (m: string) => {
  if (!/^\d{4}-\d{2}$/.test(m)) throw new Error("Bad month");
  const d = path.join(CONTENT, m);
  fs.mkdirSync(d, { recursive: true });
  return d;
};
const readJson = <T>(file: string, fallback: T): T => { try { return JSON.parse(fs.readFileSync(file, "utf8")) as T; } catch { return fallback; } };
const writeJson = (file: string, data: unknown) => { const tmp = `${file}.tmp`; fs.writeFileSync(tmp, JSON.stringify(data, null, 2)); fs.renameSync(tmp, file); };

const profile = () => readJson<Record<string, unknown>>(path.join(CONTENT, "profile.json"), {});
const defaultMonth = () => String(profile().month ?? new Date().toISOString().slice(0, 7));
const calFile = (m: string) => path.join(monthDir(m), "calendar.json");
const statusFile = (m: string) => path.join(monthDir(m), "status.json");
const loadCal = (m: string): Calendar | null => {
  const c = readJson<Calendar | null>(calFile(m), null);
  if (c && !Array.isArray(c.posts)) c.posts = [];
  return c;
};
const loadStatus = (m: string): Status => {
  const s = readJson<Partial<Status>>(statusFile(m), {});
  return { stages: s.stages ?? {}, checkpoints: s.checkpoints ?? [], activity: s.activity ?? [], jobs: s.jobs ?? [] };
};
const saveStatus = (m: string, s: Status) => {
  s.activity = s.activity.slice(-300);
  s.jobs = s.jobs.slice(-20);
  writeJson(statusFile(m), s);
};
const log = (m: string, text: string, extra: { postId?: string; link?: string } = {}) => {
  const s = loadStatus(m);
  s.activity.push({ at: new Date().toISOString(), text, ...extra });
  saveStatus(m, s);
};
const stageOf = (s: Status, p: Post): Stage => s.stages[p.id] ?? "planned";

// ---------- undo history (every change until scheduled) ----------
const histDir = (m: string) => { const d = path.join(monthDir(m), "history"); fs.mkdirSync(d, { recursive: true }); return d; };
const histFiles = (m: string) => fs.readdirSync(histDir(m)).filter((f) => /^\d+\.json$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b));
function snapshot(m: string, label: string) {
  const files = histFiles(m);
  const next = files.length ? parseInt(files[files.length - 1]) + 1 : 1;
  writeJson(path.join(histDir(m), `${next}.json`), { label, at: new Date().toISOString(), calendar: loadCal(m), stages: loadStatus(m).stages });
  for (const f of files.slice(0, Math.max(0, files.length - 49))) fs.rmSync(path.join(histDir(m), f));
}
function undo(m: string) {
  const files = histFiles(m);
  if (!files.length) throw new Error("Nothing to undo");
  const last = path.join(histDir(m), files[files.length - 1]);
  const snap = readJson<{ label: string; calendar: Calendar | null; stages: Status["stages"] }>(last, { label: "", calendar: null, stages: {} });
  const s = loadStatus(m);
  // posts already scheduled or posted stay as they are: undo can't call them back
  const locked = Object.entries(s.stages).filter(([, st]) => STAGES.indexOf(st) >= STAGES.indexOf("scheduled"));
  if (snap.calendar) writeJson(calFile(m), snap.calendar); else fs.rmSync(calFile(m), { force: true });
  s.stages = { ...snap.stages, ...Object.fromEntries(locked) };
  s.activity.push({ at: new Date().toISOString(), text: `Undid: ${snap.label}` });
  saveStatus(m, s);
  fs.rmSync(last);
}

// ---------- the "needs you" inbox: derived from the state + the agent's own checkpoints ----------
function checkpoints(m: string, cal: Calendar | null, s: Status): Checkpoint[] {
  const out: Checkpoint[] = [];
  const now = new Date().toISOString();
  if (!cal) out.push({ id: "start", kind: "start", title: "No calendar yet → start the month", detail: "The agent reads the news + your inspiration accounts, then drafts the month calendar for you to approve.", created: now, status: "open" });
  else if (cal.status === "draft" && cal.posts.length)
    out.push({ id: "calendar", kind: "calendar", title: `Approve the ${monthName(m)} calendar`, detail: `${cal.posts.length} posts. Nothing is produced before you approve it.`, postIds: cal.posts.map((p) => p.id), link: "calendar", created: cal.generated ?? now, status: "open" });
  if (cal) {
    const drafted = cal.posts.filter((p) => stageOf(s, p) === "drafted");
    const carousels = drafted.filter((p) => p.format === "carousel");
    const reels = drafted.filter((p) => p.format !== "carousel");
    if (carousels.length) out.push({ id: "drafted-carousels", kind: "drafted", title: `Approve ${carousels.length} carousel text${carousels.length > 1 ? "s" : ""}`, postIds: carousels.map((p) => p.id), created: now, status: "open" });
    if (reels.length) out.push({ id: "drafted-reels", kind: "drafted", title: `Approve ${reels.length} reel script${reels.length > 1 ? "s" : ""}`, postIds: reels.map((p) => p.id), link: "record", created: now, status: "open" });
  }
  return [...out, ...s.checkpoints.filter((c) => c.status === "open")];
}
const monthName = (m: string) => new Date(`${m}-15T12:00:00`).toLocaleString("en-GB", { month: "long" });

// ---------- the agent's report lines (from a page job, or from the Content Agent chat via /api/content/report) ----------
function applyReport(m: string, text: string) {
  const s = loadStatus(m);
  let changed = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim().replace(/^[*`>-]+\s*/, "");
    let mm: RegExpMatchArray | null;
    if ((mm = line.match(/^ACTIVITY:\s*(.+)/))) { s.activity.push({ at: new Date().toISOString(), text: mm[1] }); changed = true; }
    else if ((mm = line.match(/^STAGE:\s*(\S+)\s+(\w+)/))) {
      const [, id, st] = mm;
      // the agent can move a post up to "produced"; scheduled/posted only come from real scheduling
      if ((STAGES as readonly string[]).includes(st) && STAGES.indexOf(st as Stage) <= STAGES.indexOf("produced")) { s.stages[id] = st as Stage; changed = true; }
    } else if ((mm = line.match(/^CHECKPOINT:\s*(\{.+\})/))) {
      try {
        const c = JSON.parse(mm[1]) as Partial<Checkpoint>;
        if (c.title) { s.checkpoints.push({ id: c.id ?? nanoid(6), kind: c.kind ?? "agent", title: c.title, detail: c.detail, postIds: c.postIds, link: c.link, created: new Date().toISOString(), status: "open" }); changed = true; }
      } catch { /* not JSON: ignore */ }
    }
  }
  if (changed) saveStatus(m, s);
}

// ---------- agent jobs ----------
const running = new Map<string, { month: string }>();
const q = (s: string) => `"${s.replace(/"/g, '\\"')}"`;

function words(name: string, input: Record<string, unknown>): { text: string; made?: boolean } {
  const base = (p: unknown) => path.basename(String(p ?? ""));
  switch (name) {
    case "Read": return { text: `Read ${base(input.file_path)}` };
    case "Write": return { text: `Wrote ${base(input.file_path)}`, made: true };
    case "Edit": return { text: `Edited ${base(input.file_path)}`, made: true };
    case "WebSearch": return { text: `Searched the web: ${String(input.query ?? "").slice(0, 80)}` };
    case "WebFetch": { try { return { text: `Opened ${new URL(String(input.url)).host}` }; } catch { return { text: "Opened a web page" }; } }
    case "Skill": return { text: `Using the ${String(input.skill ?? input.name ?? "")} skill` };
    case "Glob": case "Grep": return { text: "Looking through files" };
    case "Bash": return { text: `Running ${String(input.command ?? "").split(" ").slice(0, 3).join(" ")}` };
    default: return { text: name.replace(/^mcp__[^_]+__/, "") };
  }
}

function startAgent(m: string, kind: string, label: string, prompt: string): JobInfo {
  const s0 = loadStatus(m);
  const job: JobInfo = { id: nanoid(8), kind, label, status: "running", progress: "Starting…", started: new Date().toISOString() };
  s0.jobs.push(job);
  saveStatus(m, s0);
  snapshot(m, `before agent: ${label}`);
  running.set(job.id, { month: m });

  const update = (fn: (j: JobInfo, s: Status) => void) => {
    const s = loadStatus(m);
    const j = s.jobs.find((x) => x.id === job.id);
    if (j) { fn(j, s); saveStatus(m, s); }
  };
  const handleText = (text: string) => {
    for (const raw of text.split(/\r?\n/)) {
      const mm = raw.trim().replace(/^[*`>-]+\s*/, "").match(/^PROGRESS:\s*(.+)/);
      if (mm) update((j) => { j.progress = mm[1].slice(0, 120); });
    }
    applyReport(m, text);
  };

  const args = ["-p", "--output-format", "stream-json", "--verbose", "--allowedTools", q(ALLOWED)];
  const child = spawn("claude", args, { cwd: ROOT, shell: process.platform === "win32", env: { ...process.env, FORCE_COLOR: "0" } });
  child.stdin.write(prompt); // through stdin: the Windows shell would eat < > | & in an argument
  child.stdin.end();
  let buf = "", all = "", result = "";
  child.stdout.on("data", (chunk: Buffer) => {
    buf += chunk.toString();
    const lines = buf.split(/\r?\n/);
    buf = lines.pop() ?? "";
    for (const l of lines) {
      if (!l.trim()) continue;
      all += l + "\n";
      let ev: { type?: string; message?: { content?: { type: string; text?: string; name?: string; input?: Record<string, unknown> }[] }; result?: string; is_error?: boolean };
      try { ev = JSON.parse(l); } catch { continue; }
      if (ev.type === "assistant") for (const c of ev.message?.content ?? []) {
        if (c.type === "text" && c.text) handleText(c.text);
        if (c.type === "tool_use" && c.name) {
          const w = words(c.name, c.input ?? {});
          update((j, s) => { j.progress = w.text; if (w.made) s.activity.push({ at: new Date().toISOString(), text: w.text }); });
        }
      }
      if (ev.type === "result") result = String(ev.result ?? "");
    }
  });
  child.stderr.on("data", (c: Buffer) => { all += c.toString(); });
  child.on("close", (code) => {
    running.delete(job.id);
    update((j, s) => {
      j.ended = new Date().toISOString();
      j.result = result.slice(-2000);
      if (code === 0) { j.status = "done"; j.progress = "Done"; s.activity.push({ at: j.ended, text: `Agent finished: ${label}` }); }
      else {
        j.status = "error";
        j.error = /not logged in|\/login/i.test(all) ? "Claude is not signed in on this PC: open the Content Agent icon once and type /login." : `Stopped (code ${code}).`;
        s.activity.push({ at: j.ended, text: `Agent stopped: ${label} (${j.error})` });
      }
    });
  });
  return job;
}

const skillLine = "Use the content-agent skill: read ~/.claude/skills/content-agent/SKILL.md first and follow all its rules. You run from the Content Studio page: do NOT ask questions (Karim answers in the page), never post, schedule, download or send anything. ";
function agentPrompt(m: string, kind: string, text: string, ctx: string) {
  const dir = monthDir(m);
  switch (kind) {
    case "strategy": return skillLine + `Do Phase 1 (research, read-only, web only: no Instagram logins from here) and Phase 2 for ${m}: write ${dir}\\research.md, ${dir}\\STRATEGY.md and ${dir}\\calendar.json with "status":"draft". ${text ? `Karim adds: "${text}". ` : ""}Report as you go with ACTIVITY: lines. Finish with one line: DONE`;
    case "pack": return skillLine + `Do Phase 3 for the APPROVED calendar ${dir}\\calendar.json: carousel deck drafts, ${dir}\\REELS_TO_RECORD.md, captions + DM scripts in ${dir}\\posts\\. Print STAGE: <postId> drafted for each post you finish. ${text ? `Karim adds: "${text}". ` : ""}Finish with one line: DONE`;
    case "message": return skillLine + `Karim wrote in the page${ctx ? ` (about: ${ctx})` : ""}: "${text}". Month folder: ${dir}. Do what he asks inside the rules, change only what he means, then summarise in 1-2 plain sentences. Finish with one line: DONE`;
    default: throw new Error("Unknown agent task");
  }
}

// ---------- routes ----------
export function mount(app: express.Express, wrap: (fn: express.RequestHandler) => express.RequestHandler) {
  fs.mkdirSync(CONTENT, { recursive: true });
  // jobs that were running when the server stopped can't be resumed: say so
  for (const m of fs.readdirSync(CONTENT).filter((d) => /^\d{4}-\d{2}$/.test(d))) {
    const s = loadStatus(m);
    if (s.jobs.some((j) => j.status === "running")) {
      for (const j of s.jobs) if (j.status === "running") { j.status = "interrupted"; j.error = "The server restarted while this ran. Start it again."; }
      saveStatus(m, s);
    }
  }
  const month = (req: express.Request) => String(req.query.month ?? req.body?.month ?? defaultMonth());

  app.get("/api/content/state", wrap(async (req, res) => {
    const m = month(req);
    const cal = loadCal(m);
    const s = loadStatus(m);
    const months = fs.readdirSync(CONTENT).filter((d) => /^\d{4}-\d{2}$/.test(d)).sort();
    res.json({
      month: m, months, profile: profile(), calendar: cal,
      posts: (cal?.posts ?? []).map((p) => ({ ...p, stage: stageOf(s, p) })),
      warnings: cal ? checkCalendar(cal.posts) : [],
      needs: checkpoints(m, cal, s),
      activity: s.activity.slice(-80).reverse(),
      job: s.jobs.filter((j) => j.status === "running").pop() ?? null,
      lastJob: s.jobs[s.jobs.length - 1] ?? null,
      canUndo: histFiles(m).length > 0,
    });
  }));

  // edit / move one post (the page refuses Jumu'ah, the server refuses it again)
  app.put("/api/content/post/:id", wrap(async (req, res) => {
    const m = month(req);
    const cal = loadCal(m);
    const p = cal?.posts.find((x) => x.id === req.params.id);
    if (!cal || !p) { res.status(404).json({ error: "Post not found" }); return; }
    const s = loadStatus(m);
    if (STAGES.indexOf(stageOf(s, p)) >= STAGES.indexOf("scheduled")) { res.status(409).json({ error: "Already scheduled: change it in Metricool, or ask the agent." }); return; }
    const patch = (req.body?.patch ?? {}) as Partial<Post>;
    delete (patch as Record<string, unknown>).id;
    const next = { ...p, ...patch };
    if (hitsJumuah(next)) { res.status(409).json({ error: "Friday 11:30-14:30 is locked (Jumu'ah)." }); return; }
    snapshot(m, `edit ${p.id}`);
    Object.assign(p, patch);
    writeJson(calFile(m), cal);
    const moved = patch.date && patch.date !== undefined ? ` → ${next.date} ${next.time}` : "";
    log(m, `Changed ${p.account === "newwebai" ? "@newwebai" : "@klifi.karim"} ${p.format} "${p.theme}"${moved}`, { postId: p.id });
    res.json({ ok: true, warnings: checkCalendar(cal.posts).filter((w) => w.postId === p.id) });
  }));

  // send a post back a column (approving forward goes through the checkpoint buttons)
  app.post("/api/content/post/:id/stage", wrap(async (req, res) => {
    const m = month(req);
    const cal = loadCal(m);
    const p = cal?.posts.find((x) => x.id === req.params.id);
    const to = String(req.body?.stage) as Stage;
    if (!p || !STAGES.includes(to)) { res.status(400).json({ error: "Bad post or stage" }); return; }
    const s = loadStatus(m);
    const from = stageOf(s, p);
    if (STAGES.indexOf(to) >= STAGES.indexOf(from)) { res.status(400).json({ error: "Posts only move back here. Approve to move forward." }); return; }
    if (STAGES.indexOf(from) >= STAGES.indexOf("scheduled")) { res.status(409).json({ error: "Already scheduled: unschedule it in Metricool first." }); return; }
    snapshot(m, `send back ${p.id}`);
    s.stages[p.id] = to;
    s.activity.push({ at: new Date().toISOString(), text: `Sent "${p.theme}" back to ${to}`, postId: p.id });
    saveStatus(m, s);
    res.json({ ok: true });
  }));

  app.post("/api/content/checkpoint/:id/approve", wrap(async (req, res) => {
    const m = month(req);
    const id = String(req.params.id);
    const cal = loadCal(m);
    snapshot(m, `approve ${id}`);
    if (id === "calendar") {
      if (!cal) throw new Error("No calendar");
      const blocked = checkCalendar(cal.posts).filter((w) => w.level === "block");
      if (blocked.length) { res.status(409).json({ error: blocked.map((b) => b.text).join(" · ") }); return; }
      cal.status = "approved"; cal.approvedAt = new Date().toISOString();
      writeJson(calFile(m), cal);
      log(m, `✅ Karim approved the ${monthName(m)} calendar (${cal.posts.length} posts)`, { link: "calendar" });
    } else if (id.startsWith("drafted-")) {
      const s = loadStatus(m);
      const ids = new Set((req.body?.postIds as string[] | undefined) ?? checkpoints(m, cal, s).find((c) => c.id === id)?.postIds ?? []);
      for (const pid of ids) if (s.stages[pid] === "drafted") s.stages[pid] = "approved";
      s.activity.push({ at: new Date().toISOString(), text: `✅ Karim approved ${ids.size} text${ids.size > 1 ? "s" : ""}` });
      saveStatus(m, s);
    } else {
      const s = loadStatus(m);
      const c = s.checkpoints.find((x) => x.id === id);
      if (!c) { res.status(404).json({ error: "Unknown checkpoint" }); return; }
      c.status = "done";
      s.activity.push({ at: new Date().toISOString(), text: `✅ Karim approved: ${c.title}` });
      saveStatus(m, s);
    }
    res.json({ ok: true });
  }));

  app.post("/api/content/agent", wrap(async (req, res) => {
    const m = month(req);
    if ([...running.values()].some((r) => r.month === m)) { res.status(409).json({ error: "The agent is already working. Wait for it to finish." }); return; }
    const kind = String(req.body?.kind ?? "message");
    const text = String(req.body?.text ?? "").trim().slice(0, 2000);
    const ctx = String(req.body?.context ?? "").slice(0, 300);
    if (kind === "message" && !text) { res.status(400).json({ error: "Write what the agent should do" }); return; }
    if (kind === "pack" && loadCal(m)?.status !== "approved") { res.status(409).json({ error: "Approve the calendar first." }); return; }
    const labels: Record<string, string> = { strategy: "Research + month calendar", pack: "Content pack (texts + scripts)", message: text.slice(0, 60) };
    log(m, kind === "message" ? `💬 Karim: ${text.slice(0, 140)}` : `Started: ${labels[kind] ?? kind}`);
    const job = startAgent(m, kind, labels[kind] ?? kind, agentPrompt(m, kind, text, ctx));
    res.json({ job: job.id });
  }));

  // the Content Agent chat (icon or Claude app) reports with the same lines a page job prints
  app.post("/api/content/report", wrap(async (req, res) => {
    const m = month(req);
    snapshot(m, "agent report");
    applyReport(m, String(req.body?.text ?? ""));
    res.json({ ok: true });
  }));

  app.post("/api/content/undo", wrap(async (req, res) => { undo(month(req)); res.json({ ok: true }); }));

  app.get("/api/content/img/:name", (req, res) => {
    const name = String(req.params.name);
    if (!IMAGES.has(name)) { res.status(404).end(); return; }
    res.sendFile(path.join(IG, "images", name), { dotfiles: "allow" }); // the file sits under ~/.claude
  });
}
