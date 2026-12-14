import { useEffect, useRef, useState } from "react";
import { api, BASE } from "../lib/api";
import { splitVideoAt } from "../lib/ops";
import { useStudio } from "../state";
import { Chat } from "./Chat";
import { Library } from "./Library";
import { PlayerView, type PlayerHandle } from "./PlayerView";
import { Properties } from "./Properties";
import { safeRemove, Timeline } from "./Timeline";
import { Transcript } from "./Transcript";

export function Editor() {
  // select only what the header needs: subscribing to the whole store would re-render the editor every frame
  const project = useStudio((s) => s.project);
  const history = useStudio((s) => s.history);
  const status = useStudio((s) => s.status);
  const lastLabel = useStudio((s) => s.lastLabel);
  const selected = useStudio((s) => s.selected);
  const notice = useStudio((s) => s.notice);
  const { close, undo, redo, select, commit } = useStudio.getState();
  const player = useRef<PlayerHandle>(null);
  const [tab, setTab] = useState<"chat" | "props" | "text">("chat");
  const [exporting, setExporting] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [big, setBig] = useState(false);
  const stage = useRef<HTMLElement>(null);
  const toggleBig = () => {
    if (big) {
      setBig(false);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } else {
      setBig(true);
      // real fullscreen when the browser allows it; the window-filling view works either way
      stage.current?.requestFullscreen?.().catch(() => {});
    }
  };
  useEffect(() => {
    const onFs = () => { if (!document.fullscreenElement) setBig(false); };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);
  const [done, setDone] = useState<ExportResult | null>(null);

  useEffect(() => { if (selected) setTab("props"); }, [selected]);

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input,textarea,select")) return;
      const p = useStudio.getState().project;
      if (!p) return;
      const f = useStudio.getState().frame;
      const k = e.key.toLowerCase();
      if (e.ctrlKey && k === "z") { e.preventDefault(); (e.shiftKey ? redo : undo)(); return; }
      if (e.ctrlKey && k === "y") { e.preventDefault(); redo(); return; }
      if (k === " " || k === "k") { e.preventDefault(); player.current?.toggle(); return; }
      if (k === "f" && !e.ctrlKey) { e.preventDefault(); document.getElementById("big-preview-toggle")?.click(); return; }
      if (k === "escape") { document.getElementById("big-preview-close")?.click(); return; }
      if (k === "s") { commit(splitVideoAt(p, f / p.fps), `Split at ${(f / p.fps).toFixed(2)}s`); return; }
      if ((k === "delete" || k === "backspace") && useStudio.getState().selected) {
        e.preventDefault();
        const next = safeRemove(p, useStudio.getState().selected!);
        if (next) { commit(next, "Deleted item"); select(null); }
        return;
      }
      if (k === "j") player.current?.seek(f - p.fps);
      if (k === "l" && !player.current?.isPlaying()) player.current?.toggle();
      if (k === "arrowleft") player.current?.seek(f - (e.shiftKey ? p.fps : 1));
      if (k === "arrowright") player.current?.seek(f + (e.shiftKey ? p.fps : 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, commit, select]);

  if (!project) return null;

  const doExport = async (preset: string) => {
    setExporting("Rendering…");
    try {
      const r = await api.post<ExportResult>(`/api/projects/${project.id}/export`, { preset });
      setExporting(null);
      setDone(r);
    } catch (e) { setExporting(`Export failed: ${(e as Error).message}`); }
  };

  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)] grid-rows-[48px_minmax(0,1fr)_280px] overflow-hidden">
      <header className="flex items-center gap-2 border-b border-[var(--line)] px-3">
        <button className="btn" onClick={close}>←</button>
        <div className="max-w-[220px] truncate font-semibold text-white">{project.name}</div>
        <button className="btn" disabled={!history.canUndo} onClick={undo} title="Ctrl+Z">↶</button>
        <button className="btn" disabled={!history.canRedo} onClick={redo} title="Ctrl+Shift+Z">↷</button>
        <HistoryMenu />
        <div className="truncate text-xs text-zinc-500">{lastLabel}</div>
        <div className="flex-1" />
        {status && (
          <div className="flex items-center gap-2 text-xs text-cyan-300" title="The auto buttons unlock when this is done">
            <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400" />{status.message}
            {status.progress !== undefined && (
              <span className="h-1.5 w-24 overflow-hidden rounded bg-zinc-800">
                <span className="block h-full bg-cyan-400 transition-all" style={{ width: `${Math.round(status.progress * 100)}%` }} />
              </span>
            )}
          </div>
        )}
        {exporting && <div className="text-xs text-amber-300">{exporting}</div>}
        <button className="btn btn-accent" onClick={() => setChecking(true)} disabled={!!exporting || !project.source}>Export MP4</button>
      </header>
      {checking && <CheckDialog onClose={() => setChecking(false)} onExport={(preset) => { setChecking(false); doExport(preset); }}
        onJump={(t) => player.current?.seek(t * project.fps)} />}
      {done && <DoneDialog r={done} onClose={() => setDone(null)} />}
      {notice && (
        <div className={`fixed top-14 left-1/2 z-50 max-w-[640px] -translate-x-1/2 rounded-lg px-4 py-2 text-sm shadow-xl ${notice.kind === "error" ? "bg-amber-500 text-black" : "bg-cyan-500 text-black"}`}
          onClick={() => useStudio.setState({ notice: null })}>{notice.text}</div>
      )}

      <div className="grid min-h-0 grid-cols-[230px_minmax(0,1fr)_340px]">
        <aside className="min-h-0 border-r border-[var(--line)] bg-[var(--panel)]"><Library /></aside>
        {/* big preview: fills the whole window (works even where the browser blocks real fullscreen) */}
        <main ref={stage} className={big ? "fixed inset-0 z-[95] flex items-center justify-center bg-black p-2" : "relative flex min-h-0 items-center justify-center p-3"}>
          {project.source ? <PlayerView ref={player} /> : <div className="text-zinc-500">Preparing your video…</div>}
          {project.source && (
            <button id={big ? "big-preview-close" : "big-preview-toggle"} className="btn absolute top-3 right-3 z-10 bg-black/60" onClick={toggleBig} title={big ? "Back to the editor (Esc)" : "Big preview (F)"}>
              {big ? "✕ Close" : "⛶ Big preview"}
            </button>
          )}
        </main>
        <aside className="flex min-h-0 flex-col border-l border-[var(--line)] bg-[var(--panel)]">
          <div className="flex border-b border-[var(--line)] text-xs">
            {([["chat", "AI agent"], ["props", "Properties"], ["text", "Transcript"]] as const).map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)} className={`flex-1 py-2 ${tab === k ? "border-b-2 border-cyan-400 text-white" : "text-zinc-500"}`}>{l}</button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-auto">
            {tab === "chat" && <Chat />}
            {tab === "props" && <Properties />}
            {tab === "text" && <Transcript player={player} />}
          </div>
        </aside>
      </div>

      <section className="min-h-0 min-w-0 border-t border-[var(--line)] bg-[var(--panel)]"><Timeline player={player} /></section>
    </div>
  );
}

/** 🕘 History: every change is a version. Click one to go back to it (later versions stay as redo). */
function HistoryMenu() {
  const project = useStudio((s) => s.project);
  const [open, setOpen] = useState(false);
  const [h, setH] = useState<{ entries: string[]; index: number; meta?: { by: string; at: string }[] } | null>(null);
  useEffect(() => {
    if (open && project) api.get(project.id).then((r) => setH(r.history)).catch(() => {});
  }, [open, project]);
  return (
    <div className="relative">
      <button className="btn" onClick={() => setOpen(!open)} title="History: go back to any earlier version">🕘</button>
      {open && h && (
        <div className="fixed top-12 left-32 z-[100] max-h-[60vh] w-80 overflow-auto rounded-lg border border-[var(--line)] bg-[var(--panel)] p-1 text-xs shadow-2xl">
          {h.entries.map((label, i) => ({ label, i })).reverse().map(({ label, i }) => (
            <button key={i} className={`flex w-full items-center gap-2 rounded px-2 py-1 text-left hover:bg-zinc-800 ${i === h.index ? "bg-cyan-900/50 text-white" : i > h.index ? "text-zinc-600" : "text-zinc-300"}`}
              onClick={() => { useStudio.getState().goTo(i); setOpen(false); }}>
              <span className="w-10 shrink-0 font-mono text-zinc-500">{h.meta?.[i]?.at ? new Date(h.meta[i].at).toLocaleTimeString().slice(0, 5) : ""}</span>
              <span className="flex-1 truncate">{h.meta?.[i]?.by === "agent" ? "🤖 " : ""}{label}</span>
              {i === h.index && <span className="text-cyan-300">now</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface Issue { kind: string; level: "error" | "warn"; at: number; ids: string[]; message: string; fixable: boolean }
const KIND_ICON: Record<string, string> = {
  "no-captions": "💬", unreadable: "👁️", face: "🙂", "safe-zone": "📱", static: "⏸️", overlap: "⧉", formal: "🗣️", outside: "⏭️", hook: "🎣",
};

/** Before export: a pro checklist with one-click fixes (src/lib/check.ts). */
function CheckDialog({ onClose, onExport, onJump }: { onClose: () => void; onExport: (preset: string) => void; onJump: (t: number) => void }) {
  const project = useStudio((s) => s.project)!;
  // style 2 (Karim 2026-11-12): full 4K by default; the others keep the Instagram 1080p default
  const [preset, setPreset] = useState(project.layout === "split" ? "4k" : "reel");
  const [issues, setIssues] = useState<Issue[] | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () => api.getJson<Issue[]>(`/api/projects/${project.id}/check`).then(setIssues)
    .catch((e) => setIssues([{ kind: "outside", level: "error", at: 0, ids: [], message: `Could not run the check (${(e as Error).message}). Is start.bat still running?`, fixable: false }]));
  useEffect(() => { load(); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const fixable = issues?.filter((i) => i.fixable).length ?? 0;
  const errors = issues?.filter((i) => i.level === "error").length ?? 0;
  const fix = async () => {
    setBusy(true);
    const r = await api.post<{ fixed: number; left: Issue[] }>(`/api/projects/${project.id}/check/fix`);
    setIssues(r.left);
    setBusy(false);
    useStudio.getState().notify(`✨ Fixed ${r.fixed} thing${r.fixed > 1 ? "s" : ""} (Ctrl+Z to undo)`);
  };
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60" onClick={onClose}>
      <div className="flex max-h-[80vh] w-[560px] max-w-[92vw] flex-col rounded-xl border border-[var(--line)] bg-[var(--panel)] shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="border-b border-[var(--line)] p-4">
          <div className="text-base font-semibold text-white">Quality check before export</div>
          <div className="mt-1 text-xs text-zinc-400">
            {issues === null ? "Checking…" : issues.length === 0 ? "✅ Everything looks pro. Ready to export." :
              `${errors} problem${errors === 1 ? "" : "s"} · ${issues.length - errors} tip${issues.length - errors === 1 ? "" : "s"} · ${fixable} can be fixed automatically`}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-auto p-2">
          {issues?.map((i, k) => (
            <button key={k} className="flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-zinc-800" onClick={() => onJump(i.at)} title="Click to see this moment">
              <span className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${i.level === "error" ? "bg-red-500" : "bg-amber-400"}`} />
              <span className="w-5 shrink-0">{KIND_ICON[i.kind] ?? "•"}</span>
              <span className="w-10 shrink-0 font-mono text-zinc-500">{i.at.toFixed(1)}s</span>
              <span className="flex-1 text-zinc-200" dir="auto">{i.message}</span>
              {i.fixable && <span className="shrink-0 rounded bg-cyan-900/60 px-1.5 text-[10px] text-cyan-300">auto-fix</span>}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 border-t border-[var(--line)] p-3">
          <button className="btn" onClick={onClose}>Cancel</button>
          <div className="flex-1" />
          {fixable > 0 && <button className="btn btn-accent" disabled={busy} onClick={fix}>{busy ? "Fixing…" : `✨ Fix all (${fixable})`}</button>}
          <select className="btn" value={preset} onChange={(e) => setPreset(e.target.value)} title="Export quality">
            <option value="reel">Instagram / TikTok (1080p)</option>
            <option value="small">Small file · WhatsApp (720p)</option>
            <option value="max">Max quality · YouTube</option>
            <option value="4k">4K full quality (from the 4K original)</option>
          </select>
          <button className={issues?.length ? "btn" : "btn btn-accent"} onClick={() => onExport(preset)} disabled={!project.tracks.video.length}>{issues?.length ? "Export anyway" : "Export MP4"}</button>
        </div>
      </div>
    </div>
  );
}

interface ExportResult { mp4: string; srt: string; cover: string; caption: string; captionText: string }

/** After export: the video, its cover and a ready-to-paste Instagram caption. */
function DoneDialog({ r, onClose }: { r: ExportResult; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60" onClick={onClose}>
      <div className="w-[620px] max-w-[94vw] rounded-xl border border-[var(--line)] bg-[var(--panel)] p-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 text-base font-semibold text-white">✅ Exported to D:\KarimStudio\exports</div>
        <div className="flex gap-4">
          <img src={`${BASE}${r.cover}`} className="h-64 rounded-lg border border-[var(--line)]" />
          <div className="flex min-w-0 flex-1 flex-col gap-2 text-xs">
            <a className="btn btn-accent justify-center" href={`${BASE}${r.mp4}`} target="_blank" rel="noreferrer">▶ Open the video</a>
            <a className="btn justify-center" href={`${BASE}${r.cover}`} target="_blank" rel="noreferrer">🖼️ Cover image</a>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Instagram caption</div>
            <textarea readOnly dir="auto" value={r.captionText} className="h-32 w-full rounded-md border border-[var(--line)] bg-black/30 p-2 text-zinc-200" />
            <button className="btn" onClick={() => { navigator.clipboard.writeText(r.captionText).then(() => setCopied(true)).catch(() => {}); }}>{copied ? "✓ Copied" : "📋 Copy caption"}</button>
            <div className="text-[10px] text-zinc-500">Want it scheduled? Ask Claude in the chat: « schedule it on Metricool tomorrow 19h ».</div>
          </div>
        </div>
        <div className="mt-3 text-right"><button className="btn" onClick={onClose}>Close</button></div>
      </div>
    </div>
  );
}
