// Pure editing operations on a Project. Used by the timeline UI and by the AI agent on the server,
// so a manual edit and an agent edit always behave the same. Every function returns a NEW project.
import { nanoid } from "nanoid";
import { TRACKS, type Item, type Project, type TrackName, type VideoProps } from "./types";

const EPS = 1e-3;
export const newId = (prefix = "it") => `${prefix}_${nanoid(8)}`;
const clone = <T>(x: T): T => structuredClone(x);
const r3 = (x: number) => Math.round(x * 1000) / 1000;

export function touch(p: Project): Project {
  p.updatedAt = new Date().toISOString();
  return p;
}

/** Keep the main video track contiguous from 0, in start order (ripple). */
export function rippleVideo(p: Project): Project {
  let t = 0;
  p.tracks.video.sort((a, b) => a.start - b.start);
  for (const c of p.tracks.video) {
    const len = c.props.out - c.props.in;
    c.start = r3(t);
    c.end = r3(t + len);
    t += len;
  }
  return p;
}

/** Map a SOURCE time to OUTPUT time through the video clips (null when that moment was cut). */
export function sourceToOutput(p: Project, s: number): number | null {
  for (const c of p.tracks.video) {
    if (s >= c.props.in - EPS && s <= c.props.out + EPS) return r3(c.start + (s - c.props.in));
  }
  return null;
}

/** Map an OUTPUT time to SOURCE time. */
export function outputToSource(p: Project, t: number): number | null {
  for (const c of p.tracks.video) {
    if (t >= c.start - EPS && t <= c.end + EPS) return r3(c.props.in + (t - c.start));
  }
  return null;
}

/** Remove the output range [a,b) from every track and close the gap (ripple delete). */
export function cutRange(project: Project, a: number, b: number): Project {
  const p = clone(project);
  if (b - a < EPS) return p;
  const d = b - a;
  // video: split clips around the range
  const video: Item<VideoProps>[] = [];
  for (const c of p.tracks.video) {
    if (c.end <= a + EPS || c.start >= b - EPS) { video.push(c); continue; }
    if (c.start < a - EPS) video.push({ ...c, id: c.id, end: a, props: { in: c.props.in, out: r3(c.props.in + (a - c.start)) } });
    if (c.end > b + EPS) video.push({ id: newId("v"), start: b, end: c.end, props: { in: r3(c.props.in + (b - c.start)), out: c.props.out } });
  }
  p.tracks.video = video;
  rippleVideo(p);
  // other tracks: drop items inside, trim items crossing, shift items after
  for (const name of TRACKS) {
    if (name === "video") continue;
    const out: Item[] = [];
    for (const it of p.tracks[name] as Item[]) {
      if (it.end <= a + EPS) { out.push(it); continue; }
      if (it.start >= b - EPS) { out.push(shift(it, -d)); continue; }
      if (it.start >= a - EPS && it.end <= b + EPS) continue;          // fully inside: gone
      const ns = it.start < a ? it.start : a;
      const ne = it.end > b ? it.end - d : a;
      if (ne - ns < 0.05) continue;
      out.push(withWordsCut({ ...it, start: r3(ns), end: r3(ne) }, a, b));
    }
    (p.tracks[name] as Item[]) = out;
  }
  return touch(p);
}

function shift(it: Item, dt: number): Item {
  const n = { ...it, start: r3(it.start + dt), end: r3(it.end + dt) };
  const words = (it.props as { words?: { start: number; end: number }[] }).words;
  if (words) n.props = { ...it.props, words: words.map((w) => ({ ...w, start: r3(w.start + dt), end: r3(w.end + dt) })) };
  return n;
}

function withWordsCut(it: Item, a: number, b: number): Item {
  const words = (it.props as { words?: { text: string; start: number; end: number }[] }).words;
  if (!words) return it;
  const d = b - a;
  const kept = words
    .filter((w) => w.end <= a + EPS || w.start >= b - EPS)
    .map((w) => (w.start >= b - EPS ? { ...w, start: r3(w.start - d), end: r3(w.end - d) } : w));
  return { ...it, props: { ...it.props, words: kept, text: kept.map((w) => w.text).join(" ") || (it.props as { text: string }).text } };
}

/** Split the video clip under the playhead (and nothing else). */
export function splitVideoAt(project: Project, t: number): Project {
  const p = clone(project);
  const i = p.tracks.video.findIndex((c) => t > c.start + 0.05 && t < c.end - 0.05);
  if (i < 0) return p;
  const c = p.tracks.video[i];
  const cut = r3(c.props.in + (t - c.start));
  const left = { ...c, end: r3(t), props: { in: c.props.in, out: cut } };
  const right = { id: newId("v"), start: r3(t), end: c.end, props: { in: cut, out: c.props.out } };
  p.tracks.video.splice(i, 1, left, right);
  return touch(p);
}

export function findItem(p: Project, id: string): { track: TrackName; item: Item } | null {
  for (const name of TRACKS) {
    const item = (p.tracks[name] as Item[]).find((x) => x.id === id);
    if (item) return { track: name, item };
  }
  return null;
}

/** Delete an item. Deleting a video clip ripples everything after it. */
export function removeItem(project: Project, id: string): Project {
  const f = findItem(project, id);
  if (!f) return project;
  if (f.track === "video") return cutRange(project, f.item.start, f.item.end);
  const p = clone(project);
  (p.tracks[f.track] as Item[]) = (p.tracks[f.track] as Item[]).filter((x) => x.id !== id);
  return touch(p);
}

/** Move an overlay item in time (video clips are moved by cutting, not dragging). */
export function moveItem(project: Project, id: string, newStart: number): Project {
  const f = findItem(project, id);
  if (!f || f.track === "video") return project;
  const p = clone(project);
  const it = (p.tracks[f.track] as Item[]).find((x) => x.id === id)!;
  const dt = Math.max(0, newStart) - it.start;
  Object.assign(it, shift(it, dt));
  return touch(p);
}

/** Change start/end of an item. For video clips only shrinking is allowed; it ripples. */
export function trimItem(project: Project, id: string, start: number, end: number): Project {
  const f = findItem(project, id);
  if (!f) return project;
  if (f.track === "video") {
    let p = project;
    const c = f.item;
    if (end < c.end - EPS) p = cutRange(p, Math.max(end, c.start), c.end);
    if (start > c.start + EPS) p = cutRange(p, c.start, Math.min(start, c.end));
    return p;
  }
  const p = clone(project);
  const it = (p.tracks[f.track] as Item[]).find((x) => x.id === id)!;
  it.start = r3(Math.max(0, Math.min(start, end - 0.05)));
  it.end = r3(Math.max(it.start + 0.05, end));
  return touch(p);
}

export function addItem<T extends TrackName>(project: Project, track: T, item: Omit<Item, "id"> & { id?: string }): Project {
  const p = clone(project);
  const it = { ...item, id: item.id ?? newId(track.slice(0, 2)), start: r3(item.start), end: r3(item.end) } as Item;
  (p.tracks[track] as Item[]).push(it);
  (p.tracks[track] as Item[]).sort((x, y) => x.start - y.start);
  return touch(p);
}

export function updateProps(project: Project, id: string, props: Record<string, unknown>): Project {
  const f = findItem(project, id);
  if (!f) return project;
  const p = clone(project);
  const it = (p.tracks[f.track] as Item[]).find((x) => x.id === id)!;
  it.props = { ...it.props, ...props };
  return touch(p);
}

/** Remove every pause longer than `threshold` seconds, given source-time silences. Keeps `pad` of air. */
export function removeSilences(project: Project, silences: [number, number][], threshold: number, pad = 0.05): Project {
  let p = project;
  // cut from the end so earlier output times stay valid
  const ranges = silences
    .filter(([a, b]) => b - a > threshold)
    .map(([a, b]) => [sourceToOutputClamped(p, a + pad), sourceToOutputClamped(p, b - pad)] as const)
    .filter(([a, b]) => a !== null && b !== null && b! - a! > 0.05)
    .sort((x, y) => y[0]! - x[0]!);
  for (const [a, b] of ranges) p = cutRange(p, a!, b!);
  return p;
}

function sourceToOutputClamped(p: Project, s: number): number | null {
  const exact = sourceToOutput(p, s);
  if (exact !== null) return exact;
  return null;
}
