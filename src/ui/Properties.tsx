import { useEffect, useState } from "react";
import { findItem, trimItem, updateProps } from "../lib/ops";
import { useStudio } from "../state";
import { itemLabel } from "./Timeline";

type Field = { key: string; label: string; type: "text" | "number" | "color" | "select" | "checkbox" | "lines"; options?: string[]; step?: number };

const FIELDS: Record<string, Field[]> = {
  captions: [
    { key: "text", label: "Text", type: "text" },
    { key: "size", label: "Size (px)", type: "number", step: 2 },
    { key: "y", label: "Height (0–1)", type: "number", step: 0.01 },
    { key: "color", label: "Color", type: "color" },
  ],
  icons: [
    { key: "name", label: "Icon", type: "select", options: ["money", "clients", "time", "48h", "instagram", "maps", "location", "qr", "menu", "phone", "website", "google", "star", "check", "fire", "rocket", "coffee", "restaurant", "gym", "car", "house", "chat", "warning", "cross"] },
    { key: "label", label: "Label", type: "text" },
    { key: "x", label: "X (0–1)", type: "number", step: 0.01 },
    { key: "y", label: "Y (0–1)", type: "number", step: 0.01 },
    { key: "size", label: "Size (0–1 of width)", type: "number", step: 0.01 },
  ],
  broll: [
    { key: "type", label: "Scene", type: "select", options: ["flatlay", "phone", "google", "notfound", "list", "card", "pip"] },
    { key: "text", label: "Text / title", type: "text" },
    { key: "subtitle", label: "Subtitle (card)", type: "text" },
    { key: "emoji", label: "Emoji (card)", type: "text" },
    { key: "items", label: "List rows (one per line: emoji + label)", type: "lines" },
    { key: "numbered", label: "Numbered list", type: "checkbox" },
    { key: "theme", label: "List colours", type: "select", options: ["mint", "lavender", "peach", "sky"] },
    { key: "layout", label: "Layout", type: "select", options: ["full", "half"] },
    { key: "color", label: "Color", type: "color" },
    { key: "url", label: "Website screenshot URL (phone)", type: "text" },
  ],
  sfx: [
    { key: "name", label: "Sound", type: "select", options: ["whoosh", "swoosh", "pop", "click", "hit", "ding", "riser", "typing", "notification"] },
    { key: "volume", label: "Volume (×)", type: "number", step: 0.1 },
  ],
  effects: [
    { key: "type", label: "Effect", type: "select", options: ["flash", "shake", "lightleak"] },
    { key: "color", label: "Flash color", type: "color" },
  ],
  zoom: [
    { key: "scale", label: "Scale", type: "number", step: 0.01 },
    { key: "punch", label: "Punch (animated)", type: "checkbox" },
    { key: "ax", label: "Anchor X (face)", type: "number", step: 0.01 },
    { key: "ay", label: "Anchor Y (face)", type: "number", step: 0.01 },
  ],
};

export function Properties() {
  const project = useStudio((s) => s.project);
  const selected = useStudio((s) => s.selected);
  const { commit } = useStudio.getState();
  const found = project && selected ? findItem(project, selected) : null;
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  useEffect(() => { setDraft(found ? { ...found.item.props, __start: found.item.start, __end: found.item.end } : {}); }, [selected, project?.updatedAt]); // eslint-disable-line

  if (!project || !found) {
    return <div className="p-4 text-sm text-zinc-500">Select an item on the timeline to edit it.<br /><br />Shortcuts: Space play · S split · Delete · Ctrl+Z / Ctrl+Shift+Z · J/K/L · ← → frame step</div>;
  }
  const { track, item } = found;
  const apply = (key: string, value: unknown) => {
    if (key === "__start" || key === "__end") {
      const s = key === "__start" ? Number(value) : item.start;
      const e = key === "__end" ? Number(value) : item.end;
      commit(trimItem(project, item.id, s, e), "Changed timing", [item.id]);
    } else {
      if (track === "captions" && key === "text") {
        // keep word timings, spread the new words over the same span
        const words = String(value).split(/\s+/).filter(Boolean);
        const span = (item.end - item.start) / Math.max(1, words.length);
        commit(updateProps(project, item.id, { text: value, words: words.map((w, i) => ({ text: w, start: item.start + i * span, end: item.start + (i + 1) * span })) }), "Edited caption", [item.id]);
        return;
      }
      commit(updateProps(project, item.id, { [key]: value }), `Edited ${key}`, [item.id]);
    }
  };

  return (
    <div className="space-y-3 p-4 text-sm">
      <div className="text-xs uppercase tracking-wider text-zinc-500">{track}</div>
      <div className="truncate font-semibold text-white">{itemLabel(track, item)}</div>
      <div className="grid grid-cols-2 gap-2">
        {(["__start", "__end"] as const).map((k) => (
          <label key={k} className="text-xs text-zinc-400">{k === "__start" ? "Start (s)" : "End (s)"}
            <input type="number" step={0.05} value={Number(draft[k] ?? 0).toFixed(2)} disabled={track === "video" && k === "__start" && false}
              onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} onBlur={(e) => apply(k, e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--line)] bg-black/30 px-2 py-1 text-zinc-100" />
          </label>
        ))}
      </div>
      {track === "video" && <div className="text-xs text-zinc-500">Source {Number(item.props.in).toFixed(2)}s → {Number(item.props.out).toFixed(2)}s. Shorten a clip by trimming its edges or split (S) and delete.</div>}
      {(FIELDS[track] ?? []).map((f) => (
        <label key={f.key} className="block text-xs text-zinc-400">{f.label}
          {f.type === "select" ? (
            <select value={String(draft[f.key] ?? "")} onChange={(e) => apply(f.key, e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--line)] bg-black/30 px-2 py-1 text-zinc-100">
              {f.options!.map((o) => <option key={o}>{o}</option>)}
            </select>
          ) : f.type === "lines" ? (
            <textarea rows={4} dir="auto" defaultValue={((draft[f.key] as { emoji?: string; label: string }[] | undefined) ?? []).map((r) => `${r.emoji ? `${r.emoji} ` : ""}${r.label}`).join("\n")}
              key={String(project.updatedAt)}
              onBlur={(e) => apply(f.key, e.target.value.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
                const m = l.match(/^(\p{Extended_Pictographic}️?)\s*(.*)$/u);
                return m ? { emoji: m[1], label: m[2] } : { label: l };
              }))}
              className="mt-1 w-full rounded-md border border-[var(--line)] bg-black/30 px-2 py-1 text-zinc-100" />
          ) : f.type === "checkbox" ? (
            <input type="checkbox" className="ml-2" checked={!!draft[f.key]} onChange={(e) => apply(f.key, e.target.checked)} />
          ) : (
            <input type={f.type} step={f.step} value={String(draft[f.key] ?? (f.type === "color" ? "#ffffff" : ""))}
              dir={f.key === "text" ? "auto" : "ltr"}
              onChange={(e) => { setDraft({ ...draft, [f.key]: e.target.value }); if (f.type === "color") apply(f.key, e.target.value); }}
              onBlur={(e) => f.type !== "color" && apply(f.key, f.type === "number" ? (e.target.value === "" ? undefined : Number(e.target.value)) : e.target.value)}
              className="mt-1 w-full rounded-md border border-[var(--line)] bg-black/30 px-2 py-1 text-zinc-100" />
          )}
        </label>
      ))}
    </div>
  );
}
