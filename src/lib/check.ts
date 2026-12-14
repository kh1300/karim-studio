// Quality check before export: finds what would look amateur on Instagram and knows how to fix most of it.
// Pure functions (no server code) so the UI, the server and the agent use the same rules.
import { newId, outputToSource, touch } from "./ops";
import { projectDuration, type CaptionProps, type IconProps, type Item, type Project } from "./types";

export interface Face { t: number; x: number; y: number; w: number }
export interface Issue {
  kind: "no-captions" | "unreadable" | "face" | "safe-zone" | "static" | "overlap" | "formal" | "outside" | "hook";
  level: "error" | "warn";
  at: number;              // output seconds (for "jump to")
  ids: string[];
  message: string;
  fixable: boolean;
  len?: number;            // static gaps: length in seconds
}
export interface CheckOptions { maxStatic?: number; safeBottom?: number; safeRight?: number; captionY?: number; iconSize?: number; iconTile?: number }  // iconTile: drawn share of the icon box (glossy tile = 0.72)

// Formal Arabic that Karim never says (Whisper translating darija). Fix: rewrite in darija.
const FORMAL = ["لديك", "لدي", "تريد", "أريد", "ماذا", "الآن", "سوف", "يوجد", "نقوم", "فقط", "هذه", "لكي", "ستدخل", "قادر", "قادراً", "تفعلوا", "يمكنك", "جداً"];
const LIGHT_BROLL = new Set(["google", "notfound"]);       // white pages: white captions disappear on them

const ICON_DEFAULT_Y = 0.76;
const LABEL_H = 0.045;                                       // the yellow label under an icon, as a share of height

/** Where an icon fits: between the bottom of the captions and Instagram's bottom zone, shrunk if needed. */
export function iconFit(o: { captionY?: number; safeBottom?: number; iconSize?: number }, hasLabel: boolean) {
  const top = (o.captionY ?? 0.62) + 0.055, bottom = 1 - (o.safeBottom ?? 0.18) - 0.005;
  const room = bottom - top - (hasLabel ? LABEL_H : 0);
  const size = Math.max(0.12, Math.min(o.iconSize ?? 0.25, room / (1080 / 1920)));
  return { size: +size.toFixed(3), y: +(top + (size * 1080) / 1920 / 2).toFixed(3) };
}

function faceAt(faces: Face[], s: number | null): Face | null {
  if (!faces.length || s === null) return null;
  let best = faces[0];
  for (const f of faces) if (Math.abs(f.t - s) < Math.abs(best.t - s)) best = f;
  return best;
}

const iconBox = (it: Item<IconProps>, size: number, tile = 1) => {
  const x = it.props.x ?? 0.5, y = it.props.y ?? ICON_DEFAULT_Y;
  const half = ((it.props.size ?? size) * tile * 1080) / 2 / 1920;      // icon is square: px of width -> share of height
  const halfW = ((it.props.size ?? size) * tile) / 2;
  return { x0: x - halfW, x1: x + halfW, y0: y - half, y1: y + half + (it.props.label ? LABEL_H : 0), half };
};

export function check(p: Project, faces: Face[], o: CheckOptions = {}): Issue[] {
  const maxStatic = o.maxStatic ?? 3, bottom = 1 - (o.safeBottom ?? 0.18), right = 1 - (o.safeRight ?? 0.12);
  const iconSize = o.iconSize ?? 0.25, capY = o.captionY ?? 0.62;
  const dur = projectDuration(p);
  const out: Issue[] = [];
  const T = p.tracks;

  if (!T.video.length) return [{ kind: "outside", level: "error", at: 0, ids: [], message: "The timeline has no video. Use 🕘 History to restore a version.", fixable: false }];
  if (!T.captions.length) out.push({ kind: "no-captions", level: "error", at: 0, ids: [], message: "No captions: 85 % of people watch without sound.", fixable: true });

  // hook: something big in the first 1.5 s
  const hookItems = [...T.captions.filter((c) => c.start < 1.5 && (c.props.keyword || !c.props.words?.length)), ...T.broll.filter((b) => b.start < 1.5),
    ...T.zoom.filter((z) => z.start < 1.5 && (z.props.punch || z.props.settle))];
  if (T.captions.length && !hookItems.length) out.push({ kind: "hook", level: "warn", at: 0, ids: [], message: "Hook: no big title or punch zoom in the first 1.5 s.", fixable: true });

  // captions on white b-roll
  for (const c of T.captions) {
    if (c.props.box) continue;
    const covered = (x: (typeof T.broll)[number]) => x.props.layout !== "half" || (c.props.y ?? capY) < 0.42;   // half = top 40 % panel
    const b = T.broll.find((x) => LIGHT_BROLL.has(x.props.type) && covered(x) && c.start < x.end && c.end > x.start);
    if (b) out.push({ kind: "unreadable", level: "error", at: c.start, ids: [c.id], message: `"${c.props.text}" is white text on the white ${b.props.type} scene.`, fixable: true });
  }

  // overlapping captions
  const caps = T.captions.filter((c) => c.props.words?.length).sort((a, b) => a.start - b.start);
  for (let k = 0; k < caps.length - 1; k++) {
    if (caps[k].end > caps[k + 1].start + 0.02) out.push({ kind: "overlap", level: "error", at: caps[k + 1].start, ids: [caps[k].id, caps[k + 1].id], message: `Two captions on screen at once ("${caps[k].props.text}" / "${caps[k + 1].props.text}").`, fixable: true });
  }

  // safe zones + face
  for (const c of T.captions) {
    const y = c.props.y ?? capY;
    if (y > bottom - 0.03) out.push({ kind: "safe-zone", level: "warn", at: c.start, ids: [c.id], message: `Caption "${c.props.text}" is under Instagram's buttons/description.`, fixable: true });
  }
  for (const it of T.icons) {
    const b = iconBox(it, iconSize, o.iconTile);
    if (b.y1 > bottom || b.x1 > right) out.push({ kind: "safe-zone", level: "warn", at: it.start, ids: [it.id], message: `Icon ${it.props.name} goes into Instagram's bottom/right zone.`, fixable: true });
    const f = faceAt(faces, outputToSource(p, it.start + 0.2));
    if (f) {
      const fw = f.w, fh = f.w * (9 / 16) * 1.35;              // face box in share of width/height
      const hit = b.x0 < f.x + fw / 2 && b.x1 > f.x - fw / 2 && b.y0 < f.y + fh / 2 && b.y1 > f.y - fh / 2;
      if (hit) out.push({ kind: "face", level: "error", at: it.start, ids: [it.id], message: `Icon ${it.props.name} covers your face.`, fixable: true });
    }
  }

  // static moments: nothing visual changes for too long (cuts, zooms, keywords, icons, b-roll, effects)
  const events = [0, dur, ...T.video.map((c) => c.start), ...T.zoom.map((z) => z.start), ...T.icons.map((i) => i.start),
    ...T.broll.flatMap((b) => [b.start, b.end, ...(b.props.items ?? []).map((_, i, all) => b.start + 0.2 + (i * (b.end - b.start) * 0.6) / all.length), ...(b.props.uiItems ?? []).map((u) => b.start + (u.at ?? 0))]), ...T.effects.map((e) => e.start), ...T.captions.filter((c) => c.props.keyword).map((c) => c.start)]
    .filter((t) => t >= 0 && t <= dur).sort((a, b) => a - b);
  for (let k = 0; k < events.length - 1; k++) {
    const gap = events[k + 1] - events[k];
    if (gap > maxStatic) out.push({ kind: "static", level: "warn", at: events[k], ids: [], message: `${gap.toFixed(1)} s with nothing changing (${events[k].toFixed(1)}–${events[k + 1].toFixed(1)} s).`, fixable: true, len: gap });
  }

  // formal Arabic
  for (const c of T.captions) {
    const w = c.props.text.split(/\s+/).find((x) => FORMAL.includes(x.replace(/[،,.؟?!]/g, "")));
    if (w) out.push({ kind: "formal", level: "warn", at: c.start, ids: [c.id], message: `"${c.props.text}": "${w}" is formal Arabic, not darija. Fix it (double-click in Transcript or Properties): the studio learns it.`, fixable: false });
  }

  // items after the end of the video
  for (const name of ["zoom", "captions", "icons", "broll", "sfx", "effects"] as const) {
    for (const it of T[name] as Item[]) if (it.start >= dur - 0.05) out.push({ kind: "outside", level: "warn", at: it.start, ids: [it.id], message: `A ${name} item starts after the end of the video.`, fixable: true });
  }
  return out.sort((a, b) => (a.level === b.level ? a.at - b.at : a.level === "error" ? -1 : 1));
}

/** Apply every automatic fix. buildCaptions is passed in (it needs the transcript, which lives on the server). */
export function fixAll(project: Project, issues: Issue[], faces: Face[], o: CheckOptions & { buildCaptions?: (p: Project) => Project } = {}): Project {
  let p = structuredClone(project);
  const bottom = 1 - (o.safeBottom ?? 0.18), right = 1 - (o.safeRight ?? 0.12), iconSize = o.iconSize ?? 0.25;
  const dur = projectDuration(p);
  const T = () => p.tracks;
  const byId = <X extends Item>(list: X[], id: string) => list.find((x) => x.id === id);

  if (issues.some((i) => i.kind === "no-captions") && o.buildCaptions) p = structuredClone(o.buildCaptions(p));

  for (const i of issues) {
    if (!i.fixable) continue;
    if (i.kind === "unreadable") {
      const c = byId(T().captions, i.ids[0]);
      if (c) c.props = { ...c.props, box: true } as CaptionProps;
    } else if (i.kind === "overlap") {
      const [a, b] = i.ids.map((id) => byId(T().captions, id));
      if (a && b) a.end = Math.max(a.start + 0.1, b.start);
    } else if (i.kind === "safe-zone") {
      const c = byId(T().captions, i.ids[0]);
      if (c) c.props.y = Math.min(c.props.y ?? 0.62, bottom - 0.06);
      const it = byId(T().icons, i.ids[0]);
      if (it) {
        // the label repeats a keyword caption on screen at the same time: drop it, the caption says it bigger
        const dup = T().captions.some((c) => c.props.keyword && c.start < it.end && c.end > it.start && c.props.text.toUpperCase() === String(it.props.label ?? "").toUpperCase());
        if (dup) delete it.props.label;
        const fit = iconFit(o, !!it.props.label);
        it.props.size = Math.min(it.props.size ?? iconSize, fit.size);
        it.props.y = fit.y;
        const half = it.props.size / 2;
        if ((it.props.x ?? 0.5) + half > right) it.props.x = Math.max(half + 0.02, right - half - 0.01);
      }
    } else if (i.kind === "face") {
      // move the icon to the side of the face, at chest height
      const it = byId(T().icons, i.ids[0]);
      const f = faceAt(faces, outputToSource(p, (it?.start ?? 0) + 0.2));
      if (it && f) {
        const half = (it.props.size ?? iconSize) / 2;
        const leftRoom = f.x - f.w / 2, rightRoom = right - (f.x + f.w / 2);
        it.props.x = leftRoom > rightRoom ? Math.max(half + 0.02, leftRoom - half - 0.02) : Math.min(right - half - 0.01, f.x + f.w / 2 + half + 0.02);
        it.props.y = Math.min(Math.max(it.props.y ?? ICON_DEFAULT_Y, f.y + 0.05), bottom - 0.12);
      }
    } else if (i.kind === "static") {
      // a gentle 115 % jump zoom in the middle of the gap, centred on the face
      const m = i.at + (i.len ?? 3) / 2;
      const f = faceAt(faces, outputToSource(p, m));
      T().zoom.push({ id: newId("zo"), start: +m.toFixed(3), end: +Math.min(dur, m + 1.6).toFixed(3), props: { scale: 1.15, ax: f?.x ?? 0.5, ay: f?.y ?? 0.38, auto: true } as never });
    } else if (i.kind === "outside") {
      for (const name of ["zoom", "captions", "icons", "broll", "sfx", "effects"] as const) {
        (p.tracks[name] as Item[]) = (p.tracks[name] as Item[]).filter((x) => !i.ids.includes(x.id));
      }
    } else if (i.kind === "hook") {
      const z = T().zoom.find((x) => x.start < 0.5);
      const f = faceAt(faces, outputToSource(p, 0.1));
      T().zoom.push({ id: newId("zo"), start: 0, end: Math.min(1.5, dur), props: { scale: 1.3, punch: true, ax: z?.props.ax ?? f?.x ?? 0.5, ay: z?.props.ay ?? f?.y ?? 0.38, auto: true } as never });
    }
  }
  T().zoom.sort((a, b) => a.start - b.start);
  return touch(p);
}
