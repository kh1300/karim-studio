import type { Project } from "./types";

export const BASE = "http://localhost:8790";

async function j<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error((await res.json().catch(() => ({ error: res.statusText }))).error);
  return res.json();
}

export interface HistoryState { canUndo: boolean; canRedo: boolean; entries: string[]; index: number; meta?: { by: string; at: string }[] }
export interface ServerStatus { stage: string; message: string; progress?: number }

export const api = {
  list: () => fetch(`${BASE}/api/projects`).then(j<{ id: string; name: string; updatedAt: string; duration: number }[]>),
  get: (id: string) => fetch(`${BASE}/api/projects/${id}`).then(j<{ project: Project; history: HistoryState; status: ServerStatus | null }>),
  save: (project: Project, label: string, changed: string[] = []) =>
    fetch(`${BASE}/api/projects/${project.id}`, {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ project, label, changed }),
    }).then(j<{ ok: boolean; history: HistoryState }>),
  undo: (id: string) => fetch(`${BASE}/api/projects/${id}/undo`, { method: "POST" }).then(j),
  redo: (id: string) => fetch(`${BASE}/api/projects/${id}/redo`, { method: "POST" }).then(j),
  goTo: (id: string, index: number) => fetch(`${BASE}/api/projects/${id}/history/${index}`, { method: "POST" }).then(j<{ project: Project | null }>),
  waveform: (id: string) => fetch(`${BASE}/api/projects/${id}/waveform`).then(j<number[]>),
  faces: (id: string) => fetch(`${BASE}/api/projects/${id}/faces`).then(j<{ t: number; x: number; y: number; w: number }[]>),
  style: () => fetch(`${BASE}/api/style`).then(j<{ json: Record<string, unknown>; md: string }>),
  upload: (file: File, prompt: string, onProgress: (p: number) => void) =>
    new Promise<{ id: string }>((resolve, reject) => {
      const fd = new FormData();
      fd.append("prompt", prompt);
      fd.append("video", file);
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${BASE}/api/projects`);
      xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
      xhr.onload = () => (xhr.status < 300 ? resolve(JSON.parse(xhr.responseText)) : reject(new Error(xhr.responseText)));
      xhr.onerror = () => reject(new Error("Upload failed. Is the server running?"));
      xhr.send(fd);
    }),
  post: <T = unknown>(path: string, body: unknown = {}) =>
    fetch(`${BASE}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(j<T>),
  getJson: <T = unknown>(path: string) => fetch(`${BASE}${path}`).then(j<T>),
};
