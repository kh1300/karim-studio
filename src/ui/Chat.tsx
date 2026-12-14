import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { useStudio } from "../state";

const SUGGESTIONS = [
  "Auto-edit this video in my style",
  "Make the hook stronger",
  "Remove the part where I say euh",
  "Add a Google search B-roll at 0:12",
  "Captions bigger",
];

/** Chat with the editing agent. Its actions arrive over SSE and appear on the timeline live. */
export function Chat() {
  const project = useStudio((s) => s.project);
  const chat = useStudio((s) => s.chat);
  const agentBusy = useStudio((s) => s.agentBusy);
  const { pushChat } = useStudio.getState();
  const [text, setText] = useState("");
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [chat.length]);
  useEffect(() => { api.getJson<{ hasKey: boolean }>("/api/settings").then((s) => setHasKey(s.hasKey)).catch(() => setHasKey(null)); }, []);

  const [showKey, setShowKey] = useState(false);
  if (hasKey === false && showKey) return <KeySetup onDone={() => setHasKey(true)} />;
  if (hasKey === false) {
    // No API key: Claude edits from the Claude chat; its actions and messages still show up here live.
    return (
      <div className="flex h-full flex-col">
        <div className="min-h-0 flex-1 space-y-2 overflow-auto p-3 text-sm">
          <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-3">
            <div className="font-semibold text-white">Editing with Claude in the chat</div>
            <div className="mt-1 text-zinc-400">Send your video and what you want in the Claude chat. Claude edits this project and every change appears here and on the timeline, live.</div>
          </div>
          {chat.map((m, i) => (
            <div key={i} dir="auto" className={m.role === "tool"
              ? "rounded-md border border-[var(--line)] px-2 py-1 font-mono text-[11px] text-zinc-400"
              : "mr-6 whitespace-pre-wrap rounded-xl bg-white/5 px-3 py-2"}>{m.text}</div>
          ))}
          <div ref={end} />
        </div>
        <button className="m-2 text-left text-[11px] text-zinc-500 underline" onClick={() => setShowKey(true)}>I have a Claude API key (optional: edit inside the studio)</button>
      </div>
    );
  }

  const send = async (msg: string) => {
    if (!msg.trim() || agentBusy) return;
    setText("");
    pushChat({ role: "user", text: msg });
    try {
      await api.post(`/api/projects/${project!.id}/agent`, { message: msg });
    } catch (e) {
      pushChat({ role: "agent", text: `⚠️ ${(e as Error).message}` });
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1 space-y-2 overflow-auto p-3 text-sm">
        {chat.length === 0 && (
          <div className="space-y-2">
            <div className="text-zinc-500">Ask the agent to edit. You will see every change appear on the timeline.</div>
            {SUGGESTIONS.map((s) => <button key={s} onClick={() => send(s)} className="btn w-full justify-start text-left">{s}</button>)}
          </div>
        )}
        {chat.map((m, i) => (
          <div key={i} dir="auto" className={
            m.role === "user" ? "ml-6 rounded-xl bg-cyan-500/15 px-3 py-2 text-cyan-50"
              : m.role === "tool" ? "rounded-md border border-[var(--line)] px-2 py-1 font-mono text-[11px] text-zinc-400"
                : "mr-6 whitespace-pre-wrap rounded-xl bg-white/5 px-3 py-2"}>
            {m.text}
          </div>
        ))}
        {agentBusy && <div className="flex items-center gap-2 text-xs text-cyan-300"><span className="h-2 w-2 animate-pulse rounded-full bg-cyan-400" /> Editing…</div>}
        <div ref={end} />
      </div>
      <form className="flex gap-2 border-t border-[var(--line)] p-2" onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <textarea value={text} onChange={(e) => setText(e.target.value)} dir="auto" rows={2}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(text); } }}
          placeholder="e.g. make the hook stronger…" className="min-w-0 flex-1 resize-none rounded-lg border border-[var(--line)] bg-black/30 p-2 text-sm outline-none focus:border-cyan-500" />
        <button className="btn btn-accent" disabled={agentBusy || !text.trim()}>Send</button>
      </form>
    </div>
  );
}

/** First-time setup: the user pastes their own Claude API key; the server saves it in .env. */
function KeySetup({ onDone }: { onDone: () => void }) {
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    setError("");
    try {
      await api.post("/api/settings", { anthropicKey: key });
      setKey("");
      onDone();
    } catch (e) { setError((e as Error).message); } finally { setSaving(false); }
  };
  return (
    <div className="space-y-3 p-4 text-sm">
      <div className="text-base font-semibold text-white">Connect the AI agent</div>
      <ol className="list-decimal space-y-1 pl-5 text-zinc-400">
        <li>Open <span className="select-all text-cyan-300">console.anthropic.com/settings/keys</span> and sign in.</li>
        <li>Add a few dollars of credit in Billing (each edit costs a few cents).</li>
        <li>Click <b>Create Key</b>, copy it, and paste it here.</li>
      </ol>
      <input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)}
        placeholder="sk-ant-…" className="w-full rounded-lg border border-[var(--line)] bg-black/30 p-2 font-mono outline-none focus:border-cyan-500" />
      {error && <div className="rounded-md bg-red-500/10 p-2 text-red-300">{error}</div>}
      <button className="btn btn-accent w-full justify-center" disabled={saving || !key.trim()} onClick={save}>{saving ? "Saving…" : "Save key"}</button>
      <div className="text-xs text-zinc-500">The key is saved only on this PC (in the studio's .env file) and is never shown again.</div>
    </div>
  );
}
