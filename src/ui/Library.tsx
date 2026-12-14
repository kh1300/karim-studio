import { useEffect, useState } from "react";
import { BASE } from "../lib/api";
import { addItem } from "../lib/ops";
import type { TrackName } from "../lib/types";
import { useStudio } from "../state";

interface Asset { track: TrackName; label: string; emoji: string; props: Record<string, unknown>; dur: number }

const ASSETS: Record<string, Asset[]> = {
  "B-roll": [
    { track: "broll", label: "Business flat-lay", emoji: "🥐", props: { type: "flatlay", text: "Café", layout: "full" }, dur: 2.5 },
    { track: "broll", label: "Phone website", emoji: "📱", props: { type: "phone", text: "Votre site en 48h", layout: "full" }, dur: 3 },
    { track: "broll", label: "Google search", emoji: "🔍", props: { type: "google", text: "best café Sousse", layout: "full" }, dur: 3 },
    { track: "broll", label: "Page not available", emoji: "🙁", props: { type: "notfound", text: "This webpage is not available", layout: "full" }, dur: 2 },
    { track: "broll", label: "List scene", emoji: "📋", props: { type: "list", text: "فيه كل شي", theme: "mint", items: [{ emoji: "🍽️", label: "Menu" }, { emoji: "📍", label: "Adresse" }, { emoji: "📷", label: "Photos & Vidéos" }] }, dur: 3 },
    { track: "broll", label: "Numbered list", emoji: "🔢", props: { type: "list", text: "الكليون يلقاك", theme: "lavender", numbered: true, items: [{ label: "Instagram" }, { label: "Google Maps" }, { label: "QR Code" }] }, dur: 3.2 },
    { track: "broll", label: "Name card", emoji: "👋", props: { type: "card", text: "Karim Klifi", subtitle: "CIO · newwebai.app", emoji: "👋" }, dur: 2.5 },
    { track: "broll", label: "Notification card", emoji: "💰", props: { type: "card", text: "Nouvelle commande", subtitle: "+1 client via ton site web", emoji: "💰" }, dur: 2 },
    { track: "broll", label: "Glass card", emoji: "⚡", props: { type: "card", text: "Site web prêt", subtitle: "في 48 ساعة", emoji: "⚡" }, dur: 2 },
    { track: "broll", label: "Picture in picture", emoji: "🖼️", props: { type: "pip", text: "" }, dur: 2.5 },
  ],
  Icons: ["money", "clients", "48h", "time", "instagram", "maps", "qr", "menu", "phone", "website", "google", "star", "check", "fire", "rocket", "chat", "warning", "cross"]
    .map((n) => ({ track: "icons" as TrackName, label: n, emoji: "", props: { name: n }, dur: 1.4 })),
  SFX: ["whoosh", "swoosh", "pop", "click", "hit", "ding", "riser", "typing", "notification"]
    .map((n) => ({ track: "sfx" as TrackName, label: n, emoji: "🔊", props: { name: n, volume: 1 }, dur: 0.6 })),
  Effects: [
    { track: "effects", label: "White flash", emoji: "⚪", props: { type: "flash", color: "#ffffff" }, dur: 0.15 },
    { track: "effects", label: "Red flash", emoji: "🔴", props: { type: "flash", color: "#ff2a2a" }, dur: 0.15 },
    { track: "effects", label: "Shake", emoji: "〰️", props: { type: "shake" }, dur: 0.1 },
    { track: "effects", label: "Light leak", emoji: "🌅", props: { type: "lightleak" }, dur: 0.8 },
    { track: "zoom", label: "Punch zoom 130%", emoji: "🔎", props: { scale: 1.3, punch: true }, dur: 0.7 },
  ],
};

const EMOJI: Record<string, string> = {
  money: "💰", clients: "👥", "48h": "⚡", time: "⏱️", instagram: "📸", maps: "📍", qr: "🔳", menu: "🍽️", phone: "📱",
  website: "🌐", google: "🔍", star: "⭐", check: "✅", fire: "🔥", rocket: "🚀", chat: "💬", warning: "⚠️", cross: "❌",
};

/** Media library: click to add at the playhead, or drag onto the timeline. */
export function Library() {
  const project = useStudio((s) => s.project);
  const { commit } = useStudio.getState();
  const [tab, setTab] = useState("B-roll");
  const [screens, setScreens] = useState<string[]>([]);
  useEffect(() => { if (tab === "Screens") fetch(`${BASE}/api/screens`).then((r) => r.json()).then(setScreens).catch(() => {}); }, [tab]);
  const p = project!;
  const add = (a: Asset) => {
    const start = useStudio.getState().frame / p.fps;
    const next = addItem(p, a.track, { start, end: start + a.dur, props: a.props });
    commit(next, `Added ${a.label}`, [next.tracks[a.track].at(-1)!.id]);
  };
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap gap-1 border-b border-[var(--line)] p-2">
        {[...Object.keys(ASSETS), "Screens"].map((k) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-md px-2.5 py-1 text-xs ${tab === k ? "bg-cyan-500 text-black" : "text-zinc-400 hover:bg-white/5"}`}>{k}</button>
        ))}
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-2 content-start gap-2 overflow-auto p-2">
        {tab === "Screens" && (
          <>
            <div className="col-span-2 text-[11px] text-zinc-500">Your site screenshots, shown scrolling in a phone. Add images to <b>karim-studio/assets/screens</b>.</div>
            {screens.map((u) => {
              const a: Asset = { track: "broll", label: decodeURIComponent(u.split("/").pop()!), emoji: "📱", props: { type: "phone", text: "", url: `${BASE}${u}`, layout: "full" }, dur: 3.2 };
              return (
                <div key={u} draggable onDragStart={(e) => e.dataTransfer.setData("application/x-studio", JSON.stringify({ track: a.track, props: a.props, dur: a.dur }))}
                  onClick={() => add(a)} className="panel cursor-pointer overflow-hidden rounded-lg text-[10px] hover:border-cyan-500">
                  <img src={`${BASE}${u}`} className="h-24 w-full object-cover object-top" />
                  <div className="truncate p-1 text-zinc-400">{a.label}</div>
                </div>
              );
            })}
          </>
        )}
        {(ASSETS[tab] ?? []).map((a) => (
          <div key={a.label} draggable
            onDragStart={(e) => e.dataTransfer.setData("application/x-studio", JSON.stringify({ track: a.track, props: a.props, dur: a.dur }))}
            onClick={() => add(a)}
            className="panel flex cursor-pointer flex-col items-center gap-1 rounded-lg p-2 text-center text-[11px] hover:border-cyan-500">
            <div className="text-2xl">{a.emoji || EMOJI[a.label] || "◻️"}</div>
            <div className="text-zinc-300">{a.label}</div>
            {a.track === "sfx" && (
              <button className="text-[10px] text-cyan-300" onClick={(e) => { e.stopPropagation(); new Audio(`${BASE}/assets/sfx/${a.label}.wav`).play(); }}>▶ preview</button>
            )}
          </div>
        ))}
      </div>
      <div className="border-t border-[var(--line)] p-2 text-[10px] text-zinc-500">Click to add at the playhead, or drag onto the timeline.</div>
    </div>
  );
}
