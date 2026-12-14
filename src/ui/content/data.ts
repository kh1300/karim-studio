// Content Studio data hook: one state object from /api/content/state, polled (fast while the agent works).
import { useCallback, useEffect, useRef, useState } from "react";
import { BASE } from "../../lib/api";
import type { Activity, Calendar, Checkpoint, JobInfo, Post, Stage, Warning } from "../../lib/content";

export type PostS = Post & { stage: Stage };
export interface CState {
  month: string; months: string[]; profile: Record<string, unknown>; calendar: Calendar | null; posts: PostS[];
  warnings: Warning[]; needs: Checkpoint[]; activity: Activity[]; job: JobInfo | null; lastJob: JobInfo | null; canUndo: boolean;
}

export async function call<T = { ok: boolean }>(method: string, url: string, body?: unknown): Promise<T> {
  const r = await fetch(`${BASE}${url}`, { method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ?? r.statusText);
  return j as T;
}

export function useContent(month: string | null) {
  const [state, setState] = useState<CState | null>(null);
  const [offline, setOffline] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const load = useCallback(async () => {
    try {
      const s = await call<CState>("GET", `/api/content/state${month ? `?month=${month}` : ""}`);
      setState(s); setOffline(false);
      return s;
    } catch { setOffline(true); return null; }
  }, [month]);
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      const s = await load();
      if (alive) timer.current = window.setTimeout(tick, s?.job ? 2000 : 6000);
    };
    tick();
    return () => { alive = false; window.clearTimeout(timer.current); };
  }, [load]);
  return { state, offline, reload: load };
}

export const imgUrl = (name: string) => `${BASE}/api/content/img/${name}`;
export const fmtDay = (date: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", opts);
export const ago = (iso: string) => {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
};
