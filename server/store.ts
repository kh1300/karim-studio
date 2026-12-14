// Project storage: project.json + a version snapshot after every change (undo/redo), and live events (SSE).
import fs from "node:fs";
import path from "node:path";
import type { Response } from "express";
import type { Project } from "../src/lib/types";
import { learnFromEdit } from "./learn";
import { projectDir, PROJECTS } from "./paths";

interface History { stack: { file: string; label: string; by: string; at: string }[]; index: number }

const listeners = new Map<string, Set<Response>>();

export function subscribe(id: string, res: Response) {
  if (!listeners.has(id)) listeners.set(id, new Set());
  listeners.get(id)!.add(res);
  res.on("close", () => listeners.get(id)?.delete(res));
}

export function emit(id: string, event: Record<string, unknown>) {
  const data = `data: ${JSON.stringify(event)}\n\n`;
  for (const res of listeners.get(id) ?? []) res.write(data);
}

const historyFile = (id: string) => path.join(projectDir(id), "history.json");
const readHistory = (id: string): History =>
  fs.existsSync(historyFile(id)) ? JSON.parse(fs.readFileSync(historyFile(id), "utf8")) : { stack: [], index: -1 };

export function load(id: string): Project {
  return JSON.parse(fs.readFileSync(path.join(projectDir(id), "project.json"), "utf8"));
}

export function exists(id: string) {
  return fs.existsSync(path.join(projectDir(id), "project.json"));
}

/** Save + snapshot. `by` is "user" or "agent"; `changed` lists item ids to highlight in the UI. */
export function save(project: Project, label: string, by = "user", changed: string[] = []): Project {
  const dir = projectDir(project.id);
  fs.mkdirSync(path.join(dir, "versions"), { recursive: true });
  project.updatedAt = new Date().toISOString();
  try {                                                         // captions fixed by hand -> learn the darija
    const before = fs.existsSync(path.join(dir, "project.json")) ? load(project.id) : null;
    const n = learnFromEdit(before, project, by);
    if (n) emit(project.id, { type: "learned", count: n });
  } catch (e) { console.warn("learn failed", e); }
  fs.writeFileSync(path.join(dir, "project.json"), JSON.stringify(project, null, 1));
  const h = readHistory(project.id);
  h.stack = h.stack.slice(0, h.index + 1);                       // drop the redo branch
  const file = `v${String(Date.now())}.json`;
  fs.writeFileSync(path.join(dir, "versions", file), JSON.stringify(project));
  h.stack.push({ file, label, by, at: project.updatedAt });
  if (h.stack.length > 200) h.stack.shift();
  h.index = h.stack.length - 1;
  fs.writeFileSync(historyFile(project.id), JSON.stringify(h, null, 1));
  emit(project.id, { type: "project", project, label, by, changed, canUndo: h.index > 0, canRedo: false });
  return project;
}

function step(id: string, dir: -1 | 1): Project | null {
  return goTo(id, readHistory(id).index + dir, dir);
}

/** Jump to any version in the history (the "Restore" list). Later versions stay available as redo. */
export function goTo(id: string, next: number, dir: -1 | 1 | 0 = 0): Project | null {
  const h = readHistory(id);
  if (next < 0 || next >= h.stack.length) return null;
  const from = h.index;
  h.index = next;
  const project: Project = JSON.parse(fs.readFileSync(path.join(projectDir(id), "versions", h.stack[next].file), "utf8"));
  fs.writeFileSync(path.join(projectDir(id), "project.json"), JSON.stringify(project, null, 1));
  fs.writeFileSync(historyFile(id), JSON.stringify(h, null, 1));
  const label = dir < 0 ? `Undo: ${h.stack[from].label}` : dir > 0 ? `Redo: ${h.stack[next].label}` : `Restored: ${h.stack[next].label}`;
  emit(id, { type: "project", project, label, by: "user", changed: [], canUndo: next > 0, canRedo: next < h.stack.length - 1 });
  return project;
}

export const undo = (id: string) => step(id, -1);
export const redo = (id: string) => step(id, 1);

export function historyState(id: string) {
  const h = readHistory(id);
  return {
    canUndo: h.index > 0, canRedo: h.index < h.stack.length - 1, index: h.index,
    entries: h.stack.map((e) => e.label), meta: h.stack.map((e) => ({ by: e.by, at: e.at })),
  };
}

// Processing status (upload -> ready) is kept on disk too, so a reopened project or a restarted server still knows
// that the transcript is not ready yet.
export interface Status { stage: string; message: string; progress?: number }
const statusFile = (id: string) => path.join(projectDir(id), "status.json");

export function setStatus(id: string, s: Status) {
  fs.writeFileSync(statusFile(id), JSON.stringify(s));
  emit(id, { type: "status", ...s });
}

export function getStatus(id: string): Status | null {
  if (fs.existsSync(statusFile(id))) return JSON.parse(fs.readFileSync(statusFile(id), "utf8"));
  return null;
}

/** Ready = processing finished (older projects have no status file: ready when the transcript exists). */
export function isReady(id: string): boolean {
  const s = getStatus(id);
  if (s) return s.stage === "ready" || s.stage === "export";
  const p = load(id);
  return fs.existsSync(path.join(projectDir(id), "transcript.json")) || (!!p.source && !p.source.hasAudio);
}

export function list(): { id: string; name: string; updatedAt: string; duration: number }[] {
  if (!fs.existsSync(PROJECTS)) return [];
  return fs.readdirSync(PROJECTS)
    .filter((d) => fs.existsSync(path.join(PROJECTS, d, "project.json")))
    .map((d) => {
      const p = load(d);
      return { id: p.id, name: p.name, updatedAt: p.updatedAt, duration: p.source?.duration ?? 0 };
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
