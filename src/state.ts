// Client state. The server is the source of truth; every change goes through api.save and comes back over SSE.
import { create } from "zustand";
import { api, BASE, type HistoryState } from "./lib/api";
import type { Project } from "./lib/types";

export interface Status { stage: string; message: string; progress?: number }
export interface ChatMsg { role: "user" | "agent" | "tool"; text: string }

interface S {
  project: Project | null;
  history: HistoryState;
  style: Record<string, unknown> | null;
  frame: number;
  selected: string | null;
  changed: Record<string, number>;          // item id -> time it was changed (for the 2 s highlight)
  status: Status | null;
  lastLabel: string;
  chat: ChatMsg[];
  agentBusy: boolean;
  waveform: number[];
  faces: { t: number; x: number; y: number; w: number }[];
  notice: { text: string; kind: "info" | "error" } | null;  // short message under the header (button results, errors)
  notify: (text: string, kind?: "info" | "error") => void;
  /** Run a server button: shows its error or queued message instead of failing silently. */
  act: (path: string, body?: unknown) => Promise<void>;
  goTo: (index: number) => Promise<void>;
  open: (id: string) => Promise<void>;
  close: () => void;
  commit: (p: Project, label: string, changed?: string[]) => Promise<void>;
  undo: () => Promise<void>;
  redo: () => Promise<void>;
  setFrame: (f: number) => void;
  select: (id: string | null) => void;
  pushChat: (m: ChatMsg) => void;
  setAgentBusy: (b: boolean) => void;
}

let source: EventSource | null = null;

export const useStudio = create<S>((set, get) => ({
  project: null,
  history: { canUndo: false, canRedo: false, entries: [], index: 0 },
  style: null,
  frame: 0,
  selected: null,
  changed: {},
  status: null,
  lastLabel: "",
  chat: [],
  agentBusy: false,
  waveform: [],
  faces: [],
  notice: null,

  notify: (text, kind = "info") => {
    set({ notice: { text, kind } });
    const mine = get().notice;
    setTimeout(() => { if (get().notice === mine) set({ notice: null }); }, kind === "error" ? 9000 : 5000);
  },
  act: async (path, body = {}) => {
    try {
      const r = await api.post<{ queued?: boolean; summary?: string }>(path, body);
      if (r?.queued && r.summary) get().notify(`⏳ ${r.summary}`);
    } catch (e) { get().notify(`⚠️ ${(e as Error).message}`, "error"); }
  },
  goTo: async (index) => {
    const p = get().project;
    if (!p) return;
    const r = await api.goTo(p.id, index);
    if (r.project) set({ project: r.project, history: (await api.get(p.id)).history, lastLabel: "Restored version" });
  },

  open: async (id) => {
    const [{ project, history, status }, style] = await Promise.all([api.get(id), api.style()]);
    set({ project, history, style: style.json, frame: 0, selected: null, chat: [], status, notice: null });
    api.waveform(id).then((w) => set({ waveform: w })).catch(() => {});
    api.faces(id).then((f) => set({ faces: f })).catch(() => {});
    source?.close();
    source = new EventSource(`${BASE}/api/projects/${id}/events`);
    source.onerror = () => {
      // server restarted: reload the latest project once the stream reconnects
      setTimeout(() => { if (get().project?.id === id) api.get(id).then(({ project, history }) => set({ project, history })).catch(() => {}); }, 1500);
    };
    source.onmessage = (e) => {
      const ev = JSON.parse(e.data);
      if (ev.type === "project") {
        const now = Date.now();
        const changed = { ...get().changed };
        for (const cid of ev.changed ?? []) changed[cid] = now;
        set({
          project: ev.project, lastLabel: ev.label,
          history: { ...get().history, canUndo: ev.canUndo, canRedo: ev.canRedo }, changed,
        });
        if (ev.label === "Imported video" || ev.label === "Cleaned audio") api.waveform(id).then((w) => set({ waveform: w }));
      } else if (ev.type === "status") {
        set({ status: ev.stage === "ready" ? null : { stage: ev.stage, message: ev.message, progress: ev.progress } });
        if (ev.stage === "ready" && ev.message === "Ready") api.get(id).then(({ history }) => set({ history })).catch(() => {});
      } else if (ev.type === "chat") {
        set({ chat: [...get().chat, { role: ev.role, text: ev.text }] });
      } else if (ev.type === "learned") {
        get().notify(`🧠 Learned ${ev.count} darija fix${ev.count > 1 ? "es" : ""}: next videos get them automatically (style/corrections.json)`);
      } else if (ev.type === "agent") {
        set({ agentBusy: ev.busy });
      } else if (ev.type === "style") {
        set({ style: ev.style });
      }
    };
  },

  close: () => { source?.close(); source = null; set({ project: null }); },

  commit: async (p, label, changed = []) => {
    set({ project: p });                         // optimistic
    const r = await api.save(p, label, changed);
    set({ history: r.history });
  },
  undo: async () => {
    const p = get().project;
    if (!p) return;
    const r = (await api.undo(p.id)) as { project: Project | null };
    if (r.project) set({ project: r.project, history: (await api.get(p.id)).history, lastLabel: "Undo" });
  },
  redo: async () => {
    const p = get().project;
    if (!p) return;
    const r = (await api.redo(p.id)) as { project: Project | null };
    if (r.project) set({ project: r.project, history: (await api.get(p.id)).history, lastLabel: "Redo" });
  },
  setFrame: (frame) => set({ frame }),
  select: (selected) => set({ selected }),
  pushChat: (m) => set({ chat: [...get().chat, m] }),
  setAgentBusy: (agentBusy) => set({ agentBusy }),
}));
