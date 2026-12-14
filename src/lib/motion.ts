// Smarter motion: smooth face track (no jitter), zooms that follow Karim when he moves, and emphasis where his
// voice gets stronger (not only on listed keywords).
import { outputToSource, touch } from "./ops";
import type { Project, Word, ZoomProps } from "./types";

export interface Face { t: number; x: number; y: number; w: number }

/** Median of 3 (kills single bad detections) then an exponential average (kills the shake). */
export function smoothFaces(faces: Face[], alpha = 0.35): Face[] {
  if (faces.length < 3) return faces;
  const med = (a: number, b: number, c: number) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));
  const m = faces.map((f, i) => {
    const a = faces[Math.max(0, i - 1)], c = faces[Math.min(faces.length - 1, i + 1)];
    return { t: f.t, x: med(a.x, f.x, c.x), y: med(a.y, f.y, c.y), w: med(a.w, f.w, c.w) };
  });
  const out: Face[] = [m[0]];
  for (let i = 1; i < m.length; i++) {
    const p = out[i - 1];
    out.push({ t: m[i].t, x: p.x + alpha * (m[i].x - p.x), y: p.y + alpha * (m[i].y - p.y), w: p.w + alpha * (m[i].w - p.w) });
  }
  return out.map((f) => ({ t: f.t, x: +f.x.toFixed(4), y: +f.y.toFixed(4), w: +f.w.toFixed(4) }));
}

function faceAt(faces: Face[], s: number | null): Face | null {
  if (!faces.length || s === null) return null;
  // linear interpolation between samples (smooth motion between the 0.5 s detections)
  const k = faces.findIndex((f) => f.t >= s);
  if (k === -1) return faces[faces.length - 1];
  if (k === 0) return faces[0];
  const a = faces[k - 1], b = faces[k], u = (s - a.t) / Math.max(1e-6, b.t - a.t);
  return { t: s, x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, w: a.w + (b.w - a.w) * u };
}

/** Zooms longer than 1.2 s get face keyframes when Karim moves more than 3 % of the frame (smart reframe). */
export function addFollow(project: Project, faces: Face[]): Project {
  const p = structuredClone(project);
  for (const z of p.tracks.zoom) {
    if (z.end - z.start < 1.2 || z.props.scale < 1.05) { delete z.props.follow; continue; }
    const keys: NonNullable<ZoomProps["follow"]> = [];
    for (let t = z.start; t <= z.end + 1e-6; t += 0.5) {
      const f = faceAt(faces, outputToSource(p, Math.min(t, z.end - 0.01)));
      if (f) keys.push({ t: +(t - z.start).toFixed(2), x: +f.x.toFixed(3), y: +f.y.toFixed(3) });
    }
    const xs = keys.map((k) => k.x), ys = keys.map((k) => k.y);
    const moved = Math.max(...xs) - Math.min(...xs) > 0.03 || Math.max(...ys) - Math.min(...ys) > 0.03;
    if (moved && keys.length > 1) z.props.follow = keys; else delete z.props.follow;
  }
  return touch(p);
}

/** Words said noticeably louder than the rest (top 15 %), at least 3 s apart: candidates for a punch zoom.
 *  peaks = waveform.json (cleaned voice, 50 values per second of SOURCE time). Returns output times. */
export function voicePeaks(p: Project, words: (Word & { i: number })[], peaks: number[], minGap = 3): number[] {
  if (!peaks.length || words.length < 6) return [];
  const loud = words.map((w) => {
    const s = outputToSource(p, w.start), e = outputToSource(p, Math.max(w.start + 0.05, w.end - 0.02));
    if (s === null || e === null) return { w, v: 0 };
    const a = Math.floor(s * 50), b = Math.max(a + 1, Math.ceil(e * 50));
    const seg = peaks.slice(a, b);
    return { w, v: seg.length ? seg.reduce((x, y) => x + y, 0) / seg.length : 0 };
  }).filter((x) => x.w.text.replace(/[^\p{L}\d]/gu, "").length >= 3);
  const sorted = [...loud].map((x) => x.v).sort((a, b) => a - b);
  const th = sorted[Math.floor(sorted.length * 0.85)] ?? 1;
  const out: number[] = [];
  for (const x of loud.filter((l) => l.v >= th && l.v > 0).sort((a, b) => b.v - a.v)) {
    if (x.w.start < 1.5 || out.some((t) => Math.abs(t - x.w.start) < minGap)) continue;
    out.push(+x.w.start.toFixed(3));
  }
  return out.sort((a, b) => a - b);
}
