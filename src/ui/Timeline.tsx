import { useEffect, useMemo, useRef, useState } from "react";
import { addItem, moveItem, removeItem, splitVideoAt, trimItem } from "../lib/ops";
import { TRACKS, projectDuration, type Item, type Project, type TrackName } from "../lib/types";
import { LOOKS } from "../remotion/Main";
import { DEFAULT_TEMPLATE, TEMPLATES } from "../remotion/templates";
import { api } from "../lib/api";
import { useStudio } from "../state";
import type { PlayerHandle } from "./PlayerView";

const ROW = 34;
const LABEL_W = 86;
const COLORS: Record<TrackName, string> = {
  video: "#3b82f6", zoom: "#8b5cf6", captions: "#eab308", icons: "#f97316", broll: "#10b981", sfx: "#ec4899", effects: "#ef4444",
};
const NAMES: Record<TrackName, string> = {
  video: "Video", zoom: "Zoom", captions: "Captions", icons: "Icons", broll: "B-roll", sfx: "SFX", effects: "Effects",
};

/** Delete an item. A video clip also removes everything on top of it (ripple), so ask first. */
export function safeRemove(p: Project, id: string): Project | null {
  const clip = p.tracks.video.find((c) => c.id === id);
  if (clip) {
    const over = TRACKS.filter((t) => t !== "video").flatMap((t) => (p.tracks[t] as Item[]).filter((x) => x.start < clip.end && x.end > clip.start));
    const last = p.tracks.video.length === 1 ? "\n\nThis is the LAST clip: the timeline will be empty." : "";
    const ok = window.confirm(`Cut this video piece (${(clip.end - clip.start).toFixed(1)} s) out of the reel?\n`
      + `It also removes the ${over.length} captions / zooms / icons / sounds on top of it.${last}\n\nCtrl+Z brings it back.`);
    if (!ok) return null;
  }
  return removeItem(p, id);
}

export function itemLabel(track: TrackName, it: Item): string {
  const p = it.props as Record<string, unknown>;
  switch (track) {
    case "video": return `${Number(p.in).toFixed(1)}–${Number(p.out).toFixed(1)}s`;
    case "zoom": return `${Math.round(Number(p.scale) * 100)}%${p.punch ? " punch" : ""}`;
    case "captions": return String(p.text);
    case "icons": return `${p.name}${p.label ? ` · ${p.label}` : ""}`;
    case "broll": return `${p.type}: ${p.text}`;
    case "sfx": return String(p.name);
    case "effects": return String(p.type);
  }
}

type Drag = { id: string; track: TrackName; mode: "move" | "start" | "end"; x0: number; start: number; end: number } | null;

export function Timeline({ player }: { player: React.RefObject<PlayerHandle | null> }) {
  const project = useStudio((s) => s.project);
  const selected = useStudio((s) => s.selected);
  const changed = useStudio((s) => s.changed);
  const waveform = useStudio((s) => s.waveform);
  const status = useStudio((s) => s.status);
  const { select, commit, act } = useStudio.getState();
  const busy = !!status && status.stage !== "export";     // still processing: the transcript is not ready
  const wait = busy ? `Wait: ${status!.message}` : undefined;
  const [pps, setPps] = useState(60);
  const [trimMode, setTrimMode] = useState<"natural" | "fast" | "extra">("natural");                       // pixels per second
  const [snap, setSnap] = useState(true);
  const [drag, setDrag] = useState<Drag>(null);
  const [ghost, setGhost] = useState<{ start: number; end: number } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const p = project!;
  const fps = p.fps;
  const duration = projectDuration(p);
  const nowT = () => useStudio.getState().frame / fps;          // read on demand: no re-render per frame
  const width = Math.max(800, duration * pps + 200);

  const seek = (sec: number) => player.current?.seek(Math.max(0, sec) * fps);
  const xToT = (clientX: number) => {
    const r = scroller.current!.getBoundingClientRect();
    return (clientX - r.left + scroller.current!.scrollLeft - LABEL_W) / pps;
  };

  const snapPoints = useMemo(() => {
    const pts = [0];
    for (const name of TRACKS) for (const it of p.tracks[name] as Item[]) pts.push(it.start, it.end);
    return pts;
  }, [p]);
  const doSnap = (v: number, self: string) => {
    if (!snap) return v;
    const tol = 8 / pps;
    let best = v;
    for (const s of [...snapPoints, nowT()]) if (Math.abs(s - v) < tol && Math.abs(s - v) < Math.abs(best - v) + 1e-9) best = s;
    void self;
    return best;
  };

  // drag move / trim with live ghost, commit on release
  useEffect(() => {
    if (!drag) return;
    const onMove = (e: PointerEvent) => {
      const dt = (e.clientX - drag.x0) / pps;
      if (drag.mode === "move") {
        const len = drag.end - drag.start;
        const s = doSnap(Math.max(0, drag.start + dt), drag.id);
        setGhost({ start: s, end: s + len });
      } else if (drag.mode === "start") {
        setGhost({ start: Math.min(doSnap(Math.max(0, drag.start + dt), drag.id), drag.end - 0.1), end: drag.end });
      } else {
        setGhost({ start: drag.start, end: Math.max(doSnap(drag.end + dt, drag.id), drag.start + 0.1) });
      }
    };
    const onUp = () => {
      if (ghost) {
        const label = `${drag.mode === "move" ? "Moved" : "Trimmed"} ${NAMES[drag.track]} item`;
        const next = drag.mode === "move" ? moveItem(p, drag.id, ghost.start) : trimItem(p, drag.id, ghost.start, ghost.end);
        commit(next, label, [drag.id]);
      }
      setDrag(null);
      setGhost(null);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => { window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); };
  });

  const onDrop = (e: React.DragEvent, track: TrackName) => {
    const raw = e.dataTransfer.getData("application/x-studio");
    if (!raw) return;
    e.preventDefault();
    const d = JSON.parse(raw) as { track: TrackName; props: Record<string, unknown>; dur: number };
    if (d.track !== track && !(track === "video" && d.track === "broll")) return;
    const start = Math.max(0, xToT(e.clientX));
    const next = addItem(p, d.track, { start, end: start + d.dur, props: d.props });
    commit(next, `Added ${NAMES[d.track]}`, [next.tracks[d.track].at(-1)!.id]);
  };

  const now = Date.now();
  const tick = pps >= 80 ? 0.5 : pps >= 30 ? 1 : 5;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 overflow-x-auto border-b border-[var(--line)] px-3 py-1.5 text-xs whitespace-nowrap">
        <button className="btn" onClick={() => { const t = nowT(); commit(splitVideoAt(p, t), `Split at ${t.toFixed(2)}s`); }} title="S">✂ Split</button>
        <button className="btn" disabled={!selected} onClick={() => { if (selected) { const n = safeRemove(p, selected); if (n) { commit(n, "Deleted item"); select(null); } } }} title="Delete">🗑 Delete</button>
        <span className="mx-1 h-5 w-px bg-[var(--line)]" />
        <button className="btn btn-accent" title={busy ? "The video is still processing: Auto-edit will start by itself when it is ready" : "Pauses, captions, Latin keywords, zooms, emphasis, icons, b-roll and sound in one click"} onClick={() => act(`/api/projects/${p.id}/magic/all`)}>✨ Auto-edit all{busy ? " (when ready)" : ""}</button>
        <ToolGroup label="Cut">
          <select className="btn" value={trimMode} onChange={(e) => setTrimMode(e.target.value as typeof trimMode)} title="How tight the cut is">
            <option value="natural">Natural</option><option value="fast">Fast</option><option value="extra">Extra fast</option>
          </select>
          <button className="btn" disabled={busy} title={wait ?? "Cuts repeated takes (keeps the last), stutters, euh/ممم and pauses. Natural keeps your breathing."}
            onClick={() => act(`/api/projects/${p.id}/smart-trim`, { mode: trimMode })}>✂️ Smart trim</button>
        </ToolGroup>
        <ToolGroup label="Text">
          <button className="btn" disabled={busy} title={wait} onClick={() => act(`/api/projects/${p.id}/captions`)}>💬 Auto captions</button>
          <HookButton projectId={p.id} updatedAt={p.updatedAt} />
          <TemplatePicker value={p.captionTemplate ?? DEFAULT_TEMPLATE} onPick={(t) => act(`/api/projects/${p.id}/template`, { template: t })} />
          <button className="btn" disabled={busy} title={wait ?? "Important words (AI, SITE, ÉTUDIANT…) as big Latin captions"} onClick={() => act(`/api/projects/${p.id}/magic/keywords`)}>🔤 Latin keywords</button>
        </ToolGroup>
        <ToolGroup label="Motion">
          <button className="btn" disabled={busy} title={wait} onClick={() => act(`/api/projects/${p.id}/zooms`)}>🎯 Face zooms</button>
          <button className="btn" disabled={busy} title={wait ?? "Punch zoom + flash / light leak on important words"} onClick={() => act(`/api/projects/${p.id}/magic/emphasis`)}>💥 Emphasis</button>
          <button className="btn" disabled={busy} title={wait ?? "Bouncing icon on each important word"} onClick={() => act(`/api/projects/${p.id}/magic/icons`)}>⭐ Auto icons</button>
        </ToolGroup>
        <ToolGroup label="B-roll">
          <button className="btn" disabled={busy} title={wait ?? "Your v3 scenes: name card + picture-in-picture on 'أنا كريم', list when you name 3 features, glass cards (48h, clients…)"} onClick={() => act(`/api/projects/${p.id}/magic/scenes`)}>🪟 Scenes</button>
          <button className="btn" disabled={busy} title={wait ?? "Designed scenes where you mention site, Google, page…"} onClick={() => act(`/api/projects/${p.id}/magic/broll`)}>🎬 Auto B-roll</button>
        </ToolGroup>
        <ToolGroup label="Sound">
          <button className="btn" disabled={busy} title={wait ?? "Whoosh on cuts and b-roll, pop on icons, click on UI, hit on reveals. Never music."} onClick={() => act(`/api/projects/${p.id}/magic/sfx`)}>🔊 Auto sound</button>
        </ToolGroup>
        <ToolGroup label="Voice">
          <select className="btn" value={p.voice ?? "light"} disabled={busy} title="Studio voice: clean your voice (takes ~10 s)"
            onChange={(e) => act(`/api/projects/${p.id}/voice`, { mode: e.target.value })}>
            <option value="light">🎙️ Studio voice</option><option value="strong">🎙️ Strong (noisy room)</option><option value="off">🎙️ Off (raw)</option>
          </select>
        </ToolGroup>
        <ToolGroup label="Layout">
          <select className="btn" value={p.layout ?? "full"} title="Style 1 = your face full screen (@newwebai). Style 2 = the tool in a window on top, your face in a box below. Style 3 = voice only: motion explainer on a white grid"
            onChange={(e) => act(`/api/projects/${p.id}/layout`, { layout: e.target.value })}>
            <option value="full">📱 Style 1 · Full face</option><option value="split">🪟 Style 2 · Screen + face</option><option value="voice">🎙️ Style 3 · Voice only</option>
          </select>
        </ToolGroup>
        <ToolGroup label="Light">
          <select className="btn" value={p.look ?? "natural"} title="Colour / light look of the video"
            onChange={(e) => act(`/api/projects/${p.id}/look`, { look: e.target.value })}>
            {Object.entries(LOOKS).map(([k, v]) => <option key={k} value={k}>💡 {v.label}</option>)}
          </select>
          <label className="flex items-center gap-1 px-1 text-zinc-400" title="Brand text top-right">
            <input type="checkbox" checked={!!p.watermark} onChange={(e) => act(`/api/projects/${p.id}/watermark`, { text: e.target.checked ? "newwebai.app" : "" })} />🏷️
          </label>
        </ToolGroup>
        <div className="flex-1" />
        <label className="flex items-center gap-1 text-zinc-400"><input type="checkbox" checked={snap} onChange={(e) => setSnap(e.target.checked)} /> Snap</label>
        <span className="text-zinc-500">Zoom</span>
        <input type="range" min={15} max={240} value={pps} onChange={(e) => setPps(Number(e.target.value))} />
        <TimeReadout fps={fps} duration={duration} />
      </div>

      <div ref={scroller} className="relative min-h-0 flex-1 overflow-auto"
        onPointerDown={(e) => { if ((e.target as HTMLElement).dataset.bg) { select(null); seek(xToT(e.clientX)); } }}>
        <div style={{ width: width + LABEL_W, position: "relative" }}>
          {/* ruler */}
          <div className="sticky top-0 z-20 h-6 border-b border-[var(--line)] bg-[var(--panel)]" style={{ paddingLeft: LABEL_W }}
            onPointerDown={(e) => { seek(xToT(e.clientX)); }}>
            <div className="relative h-full">
              {Array.from({ length: Math.ceil(duration / tick) + 2 }, (_, k) => k * tick).map((s) => (
                <div key={s} className="absolute top-0 h-full border-l border-zinc-700 pl-1 text-[10px] text-zinc-500" style={{ left: s * pps }}>
                  {Number.isInteger(s) ? `${s}s` : ""}
                </div>
              ))}
            </div>
          </div>

          {TRACKS.map((track) => (
            <div key={track} className="relative flex border-b border-[#1f232b]" style={{ height: track === "video" ? ROW + 22 : ROW }}
              onDragOver={(e) => e.preventDefault()} onDrop={(e) => onDrop(e, track)}>
              <div className="sticky left-0 z-10 flex shrink-0 items-center bg-[var(--panel)] px-2 text-[11px] font-semibold text-zinc-400" style={{ width: LABEL_W }}>
                <span className="mr-1.5 h-2 w-2 rounded-full" style={{ background: COLORS[track] }} />{NAMES[track]}
              </div>
              <div data-bg="1" className="relative flex-1">
                {track === "video" && <Waveform project={p} peaks={waveform} pps={pps} />}
                {(p.tracks[track] as Item[]).map((it) => {
                  const g = drag?.id === it.id && ghost ? ghost : it;
                  const isSel = selected === it.id;
                  const fresh = changed[it.id] && now - changed[it.id] < 2000;
                  return (
                    <div key={it.id + (fresh ? changed[it.id] : "")}
                      className={`absolute top-1 cursor-grab overflow-hidden rounded-md px-1.5 text-[11px] leading-[22px] text-black ${fresh ? "just-changed" : ""}`}
                      style={{
                        left: g.start * pps, width: Math.max(4, (g.end - g.start) * pps), height: ROW - 8,
                        background: COLORS[track], opacity: drag?.id === it.id ? 0.8 : 1,
                        outline: isSel ? "2px solid #fff" : "none", direction: "ltr",
                      }}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        select(it.id);
                        if (track === "video") return;          // video clips: split/delete/trim edges only
                        setDrag({ id: it.id, track, mode: "move", x0: e.clientX, start: it.start, end: it.end });
                      }}
                      onDoubleClick={() => seek(it.start)}
                      title={itemLabel(track, it)}
                    >
                      <span className="pointer-events-none truncate font-medium">{itemLabel(track, it)}</span>
                      {(["start", "end"] as const).map((edge) => (
                        <div key={edge} className="absolute top-0 h-full w-2 cursor-ew-resize bg-black/25 hover:bg-white/60"
                          style={{ [edge === "start" ? "left" : "right"]: 0 }}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            select(it.id);
                            setDrag({ id: it.id, track, mode: edge, x0: e.clientX, start: it.start, end: it.end });
                          }} />
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {/* playhead */}
          <Playhead pps={pps} fps={fps} />
        </div>
      </div>
    </div>
  );
}

function ToolGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-[var(--line)] px-1 py-0.5">
      <span className="px-1 text-[9px] font-semibold uppercase tracking-wider text-zinc-500">{label}</span>
      {children}
    </div>
  );
}

/** Only these two small pieces follow the playhead, so playback stays smooth. */
function Playhead({ pps, fps }: { pps: number; fps: number }) {
  const t = useStudio((s) => s.frame) / fps;
  return (
    <div className="pointer-events-none absolute top-0 bottom-0 z-30 w-px bg-red-500" style={{ left: LABEL_W + t * pps }}>
      <div className="-ml-[5px] h-2.5 w-2.5 rounded-sm bg-red-500" />
    </div>
  );
}

function TimeReadout({ fps, duration }: { fps: number; duration: number }) {
  const t = useStudio((s) => s.frame) / fps;
  return <span className="w-28 text-right font-mono text-zinc-300">{t.toFixed(2)} / {duration.toFixed(2)}s</span>;
}

/** Waveform of the cleaned voice, drawn per video clip in output time. */
function Waveform({ project, peaks, pps }: { project: Project; peaks: number[]; pps: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const dur = projectDuration(project);
  useEffect(() => {
    const c = ref.current;
    if (!c || !peaks.length) return;
    const w = Math.max(1, Math.ceil(dur * pps));
    c.width = w;
    c.height = 22;
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, w, 22);
    g.fillStyle = "rgba(147,197,253,0.75)";
    for (const clip of project.tracks.video) {
      for (let x = Math.floor(clip.start * pps); x < clip.end * pps; x++) {
        const src = clip.props.in + (x / pps - clip.start);
        const v = peaks[Math.floor(src * 50)] ?? 0;
        const h = Math.max(1, v * 20);
        g.fillRect(x, 11 - h / 2, 1, h);
      }
    }
  }, [project, peaks, pps, dur]);
  return <canvas ref={ref} className="pointer-events-none absolute bottom-0 left-0" style={{ height: 22 }} />;
}

/** Caption style cards: each card shows a sample in that style; picking one restyles the preview instantly. */
function TemplatePicker({ value, onPick }: { value: string; onPick: (t: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn" onClick={() => setOpen(!open)} title="Caption style">🎨 {TEMPLATES[value]?.label ?? "Style"}</button>
      {open && (
        <div className="fixed bottom-[290px] left-1/2 z-[100] grid w-[640px] max-w-[94vw] -translate-x-1/2 grid-cols-4 gap-2 rounded-xl border border-[var(--line)] bg-[var(--panel)] p-3 shadow-2xl"
          onMouseLeave={() => setOpen(false)}>
          {Object.entries(TEMPLATES).map(([k, t]) => (
            <button key={k} onClick={() => { onPick(k); setOpen(false); }}
              className={`flex h-28 flex-col overflow-hidden rounded-lg border text-left ${k === value ? "border-cyan-400" : "border-[var(--line)] hover:border-zinc-500"}`}>
              <div className="flex flex-1 items-center justify-center bg-gradient-to-b from-zinc-600 to-zinc-800 px-1" dir="rtl"
                style={{ fontFamily: "Cairo, sans-serif", fontWeight: t.weight, fontSize: Math.max(11, t.size / 6.2), whiteSpace: "nowrap", color: t.color,
                  textShadow: t.shadow === "none" ? undefined : "0 2px 6px rgba(0,0,0,.7)", WebkitTextStroke: t.stroke ? `${Math.min(2, t.stroke / 4)}px #000` : undefined,
                  paintOrder: "stroke fill", textTransform: t.upper ? "uppercase" : undefined }}>
                {t.emoji && <span className="mr-1">💰</span>}
                <span style={t.box ? { background: t.box, padding: "0 6px", borderRadius: 4 } : undefined}>
                  {t.oneWord ? "سيت" : <>
                    كان عندك{" "}
                    <span style={t.highlightKey ? { background: t.highlightKey, borderRadius: 4, padding: "0 4px", WebkitTextStroke: "0" } :
                      t.active === "box" ? { background: t.activeColor, color: t.activeText, borderRadius: 4, padding: "0 4px", WebkitTextStroke: "0" } :
                      t.active === "color" ? { color: t.activeColor } : undefined}>ريستو</span>
                  </>}
                </span>
              </div>
              <div className="px-2 py-1">
                <div className="text-[11px] font-semibold text-white">{t.label}</div>
                <div className="truncate text-[9px] text-zinc-500">{t.hint}</div>
              </div>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

interface HookReport { score: number; checks: { ok: boolean; label: string; points: number; tip?: string }[]; ideas: string[] }

/** 🎣 Hook score for the first 3 s with reasons, and hook titles to click. */
function HookButton({ projectId, updatedAt }: { projectId: string; updatedAt: string }) {
  const [open, setOpen] = useState(false);
  const [r, setR] = useState<HookReport | null>(null);
  const [own, setOwn] = useState("");
  useEffect(() => { api.getJson<HookReport>(`/api/projects/${projectId}/hook`).then(setR).catch(() => setR(null)); }, [projectId, updatedAt]);
  const color = !r ? "text-zinc-400" : r.score >= 80 ? "text-emerald-400" : r.score >= 55 ? "text-amber-300" : "text-red-400";
  const pick = (text: string) => { useStudio.getState().act(`/api/projects/${projectId}/hook/title`, { text }); setOpen(false); };
  return (
    <>
      <button className="btn" onClick={() => setOpen(!open)} title="How strong are your first 3 seconds?">🎣 Hook <b className={color}>{r?.score ?? "–"}</b></button>
      {open && r && (
        <div className="fixed bottom-[290px] left-1/2 z-[100] w-[460px] max-w-[94vw] -translate-x-1/2 rounded-xl border border-[var(--line)] bg-[var(--panel)] p-3 text-xs shadow-2xl">
          <div className="mb-2 flex items-center justify-between">
            <div className="text-sm font-semibold text-white">Hook score <span className={color}>{r.score}/100</span></div>
            <button className="text-zinc-500" onClick={() => setOpen(false)}>✕</button>
          </div>
          {r.checks.map((c, i) => (
            <div key={i} className="flex gap-2 py-0.5" title={c.ok ? undefined : c.tip}>
              <span className={c.ok ? "text-emerald-400" : "text-red-400"}>{c.ok ? "✓" : "✗"}</span>
              <span className={c.ok ? "text-zinc-300" : "text-zinc-100"}>{c.label}{!c.ok && c.tip ? <span className="text-zinc-500"> · {c.tip}</span> : null}</span>
              <span className="ml-auto text-zinc-600">{c.points}</span>
            </div>
          ))}
          <div className="mt-3 mb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Hook title (big text above your head, 0–1.6 s)</div>
          <div className="flex flex-col gap-1">
            {r.ideas.map((t) => <button key={t} dir="auto" className="btn justify-start text-right" onClick={() => pick(t)}>{t}</button>)}
            <div className="flex gap-1">
              <input dir="auto" value={own} onChange={(e) => setOwn(e.target.value)} placeholder="…or write your own"
                className="flex-1 rounded-md border border-[var(--line)] bg-black/30 px-2 py-1 text-zinc-100" />
              <button className="btn btn-accent" disabled={!own.trim()} onClick={() => pick(own.trim())}>Use</button>
            </div>
            <div className="text-[10px] text-zinc-500">Tip: in the Claude chat, ask « write me 3 better hooks »: Claude reads the whole transcript.</div>
          </div>
        </div>
      )}
    </>
  );
}
