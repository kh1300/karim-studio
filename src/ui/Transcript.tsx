import { useEffect, useMemo, useState } from "react";
import { api, BASE } from "../lib/api";
import { sourceToOutput } from "../lib/ops";
import type { TranscriptWord } from "../lib/types";
import { useStudio } from "../state";
import type { PlayerHandle } from "./PlayerView";

/** Text-based editing: click a word to jump, select words and press Delete to cut them, double-click to fix a word. */
export function Transcript({ player }: { player: React.RefObject<PlayerHandle | null> }) {
  const project = useStudio((s) => s.project);
  const frame = useStudio((s) => s.frame);
  const [words, setWords] = useState<TranscriptWord[]>([]);
  const [sel, setSel] = useState<number[]>([]);
  const [anchor, setAnchor] = useState<number | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [trims, setTrims] = useState<{ kind: string; indices: number[]; text: string }[]>([]);
  const p = project!;

  useEffect(() => {
    const load = () => api.getJson<TranscriptWord[]>(`/api/projects/${p.id}/transcript`).then(setWords).catch(() => {});
    load();
    const es = new EventSource(`${BASE}/api/projects/${p.id}/events`);
    es.onmessage = (e) => { if (JSON.parse(e.data).type === "transcript") load(); };
    return () => es.close();
  }, [p.id]);

  // Smart Trim suggestions (retakes, stutters, fillers), refreshed after every edit
  useEffect(() => {
    api.getJson<typeof trims>(`/api/projects/${p.id}/trim-suggestions?mode=fast`).then(setTrims).catch(() => setTrims([]));
  }, [p.id, p.updatedAt, words]);
  const suggested = useMemo(() => new Map(trims.flatMap((h) => h.indices.map((i) => [i, h.kind] as const))), [trims]);
  const mapped = useMemo(() => words.map((w) => ({ ...w, out: sourceToOutput(p, w.start) })), [words, p]);
  const t = frame / p.fps;
  const cutSelected = async () => {
    if (!sel.length) return;
    await api.post(`/api/projects/${p.id}/cut-words`, { indices: sel });
    setSel([]);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "Delete" || e.key === "Backspace") && sel.length && !(e.target as HTMLElement).closest("input,textarea")) {
        e.preventDefault();
        e.stopPropagation();
        cutSelected();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  if (!words.length) return <div className="p-4 text-sm text-zinc-500">The transcript appears here after transcription finishes.</div>;

  const saveWord = (i: number, text: string) => {
    const next = words.map((w) => (w.i === i ? { ...w, text } : w));
    setWords(next);
    fetch(`${BASE}/api/projects/${p.id}/transcript`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ words: next }) });
    setEditing(null);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-[var(--line)] p-2 text-xs">
        <span className="text-zinc-500">{sel.length ? `${sel.length} selected` : "Click = jump · Shift-click = select · Del = cut · Double-click = fix"}</span>
        <div className="flex-1" />
        {trims.length > 0 && !sel.length && (
          <button className="btn" title="Orange words: repeated takes, stutters and fillers. Click to select them all, then check and press Delete."
            onClick={() => setSel(trims.flatMap((h) => h.indices))}>🟠 {trims.length} to cut</button>
        )}
        <button className="btn" disabled={!sel.length} onClick={cutSelected}>Cut words</button>
      </div>
      <div dir="rtl" className="min-h-0 flex-1 overflow-auto p-3 text-[17px] leading-9" style={{ fontFamily: "Cairo, Tajawal, sans-serif" }}>
        {mapped.map((w) => {
          const gone = w.out === null;
          const active = !gone && t >= w.out! && t < w.out! + (w.end - w.start);
          const chosen = sel.includes(w.i);
          return editing === w.i ? (
            <input key={w.i} autoFocus defaultValue={w.text} dir="auto" className="mx-0.5 w-28 rounded bg-black/50 px-1 text-sm"
              onBlur={(e) => saveWord(w.i, e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} />
          ) : (
            <span key={w.i}
              onClick={(e) => {
                if (e.shiftKey && anchor !== null) {
                  const [a, b] = [Math.min(anchor, w.i), Math.max(anchor, w.i)];
                  setSel(words.filter((x) => x.i >= a && x.i <= b).map((x) => x.i));
                } else if (e.ctrlKey) {
                  setSel(chosen ? sel.filter((x) => x !== w.i) : [...sel, w.i]);
                } else {
                  setSel([w.i]);
                  setAnchor(w.i);
                  if (!gone) player.current?.seek(w.out! * p.fps);
                }
              }}
              onDoubleClick={() => setEditing(w.i)}
              className={`mx-0.5 cursor-pointer rounded px-0.5 ${gone ? "text-zinc-600 line-through" : ""} ${active ? "bg-yellow-400 text-black" : ""} ${chosen ? "bg-cyan-500/40" : "hover:bg-white/10"} ${!gone && suggested.has(w.i) ? "underline decoration-orange-400 decoration-wavy decoration-2 underline-offset-8" : ""}`}
              title={suggested.has(w.i) ? `Smart Trim: ${suggested.get(w.i)}` : undefined}>
              {w.text}
            </span>
          );
        })}
      </div>
    </div>
  );
}
