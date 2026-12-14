// The editing agent: Claude with tools that edit project.json. Every tool call is saved as a version (undoable)
// and pushed to the UI over SSE, so the user watches the timeline change live.
import fs from "node:fs";
import path from "node:path";
import Anthropic from "@anthropic-ai/sdk";
import { buildCaptions, buildZooms, outputWords, punchAt } from "../src/lib/auto";
import { addItem, cutRange, findItem, moveItem, removeItem, removeSilences, splitVideoAt, trimItem, updateProps } from "../src/lib/ops";
import { TRACKS, projectDuration, type Item, type Project, type TrackName } from "../src/lib/types";
import { addFollow } from "../src/lib/motion";
import * as actions from "./actions";
import { projectDir, ROOT, STYLE } from "./paths";
import { exportProject, still } from "./render";
import * as store from "./store";

const MODEL = () => process.env.CLAUDE_MODEL || "claude-opus-5-5";
const FALLBACK_MODELS = new Set(["claude-opus-5-5", "claude-opus-5", "claude-fable-5-1", "claude-sonnet-5-5"]);
const running = new Set<string>();

const r2 = (x: number) => Math.round(x * 100) / 100;
const num = { type: "number" } as const;
const str = { type: "string" } as const;

const TOOLS: Anthropic.Tool[] = [
  { name: "get_project", description: "Current edit: duration, every track item (id, start, end, props) and static gaps (moments with no visual change longer than the style allows). Times are OUTPUT seconds.", input_schema: { type: "object", properties: {} } },
  { name: "get_transcript", description: "Transcript words with index i, text, and their OUTPUT time (null = already cut). Use the indices with cut_words.", input_schema: { type: "object", properties: {} } },
  { name: "remove_silences", description: "Remove every pause longer than threshold seconds (default from style).", input_schema: { type: "object", properties: { threshold: num } } },
  { name: "cut_words", description: "Cut transcript words out of the video by index (bad takes, repeated hooks, euh, stutters).", input_schema: { type: "object", properties: { indices: { type: "array", items: { type: "integer" } } }, required: ["indices"] } },
  { name: "cut_range", description: "Cut an OUTPUT time range out of the video (ripple).", input_schema: { type: "object", properties: { start: num, end: num }, required: ["start", "end"] } },
  { name: "split_at", description: "Split the video clip at an output time (jump-cut point).", input_schema: { type: "object", properties: { time: num }, required: ["time"] } },
  { name: "build_captions", description: "Rebuild all captions from the transcript in 1-3 word chunks (Arabic and Latin never mixed). Then fix the text with edit_caption_text.", input_schema: { type: "object", properties: { max_words: { type: "integer" } } } },
  { name: "edit_caption_text", description: "Replace the text of one caption (write darija in Arabic letters exactly as spoken; French/English words in their own caption).", input_schema: { type: "object", properties: { id: str, text: str }, required: ["id", "text"] } },
  { name: "add_caption", description: "Add a caption/title. Use size ~110 and y ~0.12 (above the head) for the hook title; default style otherwise.", input_schema: { type: "object", properties: { start: num, end: num, text: str, size: num, y: num, color: str }, required: ["start", "end", "text"] } },
  { name: "restyle_captions", description: "Change the style of ALL captions (size px, y 0-1, color).", input_schema: { type: "object", properties: { size: num, y: num, color: str } } },
  { name: "build_zooms", description: "Rebuild face-centred zooms: 100%/115% alternation per sentence + 130% punch on the hook.", input_schema: { type: "object", properties: {} } },
  { name: "add_zoom", description: "Add a zoom. punch=true animates a quick punch-in (for keywords). ease (punch only): smooth (soft spring, default), crash (instant jump), expo (fast in, 5 frames), linear (slow push for the whole zoom).", input_schema: { type: "object", properties: { start: num, end: num, scale: num, punch: { type: "boolean" }, ease: { type: "string", enum: ["smooth", "crash", "expo", "linear"] } }, required: ["start", "scale"] } },
  { name: "add_icon", description: "Add a big bouncing icon. name: money, clients, time, 48h, instagram, maps, location, qr, menu, phone, website, google, star, check, fire, rocket, coffee, restaurant, gym, car, house, chat, warning, cross (or one emoji). Default position is under the captions; never over the face.", input_schema: { type: "object", properties: { name: str, time: num, duration: num, label: str, x: num, y: num }, required: ["name", "time"] } },
  { name: "add_broll", description: "Add a designed scene. type: flatlay (business flat-lay + big title), phone (website scrolling in a phone; url = screenshot e.g. http://localhost:8790/assets/screens/x.jpg), google (search bar typing text), notfound ('This webpage is not available'), list (Karim's v3 pastel list: title=text + items [{emoji,label}], numbered for channels), card (v3 glass card under the face: text=title, subtitle, emoji; e.g. name card 'Karim Klifi' / 'CIO · newwebai.app'), pip (the video shrinks into a rounded card, e.g. on 'أنا كريم'), screen (ONLY with the split layout: the tool in a window on top; media = its recording .mp4 or screenshot URL e.g. http://localhost:8790/assets/screens/x.mp4, text = title above with **word** highlighted, subtitle = address shown in the window bar; no media = big title card). layout full or half (flatlay/phone/google/notfound). STYLE 3 scenes (ONLY with the voice layout; uiItems [{emoji,label,sub,at}] with at = seconds from the scene start, each element on the word that names it): vchapter (text = chapter name: a tab in the header, or the rail chip), vhead (headline of the beat: text = bold line, subtitle = blue italic line at textAt), vtitle (text big, `*word*` = blue italic accent, subtitle = 2nd line, uiItems = pills; count + chip = big counter like 3000 DT / 30%), vlevel (LEVEL count · text ribbon), any scene with theme 'dark' turns the stage dark, vcard (app/tool card: emoji or logo URL, text = name, subtitle, cta = button clicked at textAt then shows chip), vlist (checklist: text = title, rows tick at their at; theme 'strike' + chip = the old way crossed out), vtree (folder text + sub-folders uiItems), vnetwork (centre emoji + tools uiItems around it, chip = counter word), vcode (prompt/file card, subtitle = file name, uiItems = lines, sub 'hl'/'add'/'del'), vsteps (recap list filling blue), vtiles (text = comment KEYWORD typed as tiles, subtitle = the DM notification at textAt), vprofile (handle, subtitle, count = followers, Follow -> Following at textAt).", input_schema: { type: "object", properties: { type: { type: "string", enum: ["flatlay", "phone", "google", "notfound", "list", "card", "pip", "screen", "vchapter", "vhead", "vtitle", "vcard", "vlist", "vtree", "vnetwork", "vcode", "vsteps", "vtiles", "vprofile", "vlevel"] }, text: str, start: num, end: num, textAt: num, chip: str, cta: str, count: num, handle: str, uiItems: { type: "array", items: { type: "object", properties: { emoji: str, label: str, sub: str, at: num }, required: ["label"] } }, layout: { type: "string", enum: ["full", "half"] }, color: str, url: str, media: str, subtitle: str, emoji: str, numbered: { type: "boolean" }, theme: { type: "string", enum: ["mint", "lavender", "peach", "sky"] }, items: { type: "array", items: { type: "object", properties: { emoji: str, label: str }, required: ["label"] } } }, required: ["type", "start", "end"] } },
  { name: "add_sfx", description: "Add a sound effect: whoosh, swoosh, pop, click, hit, ding, riser, typing, notification. NEVER music.", input_schema: { type: "object", properties: { name: str, time: num, volume: num }, required: ["name", "time"] } },
  { name: "add_effect", description: "Emphasis effect: flash (0.12s, color #ffffff or #ff2a2a), shake (0.07s) or lightleak (0.8s warm light sweep). Max one per 3s.", input_schema: { type: "object", properties: { type: { type: "string", enum: ["flash", "shake", "lightleak"] }, time: num, color: str }, required: ["type", "time"] } },
  { name: "magic", description: "One-click automatic step using style/keywords.json: keywords (important words become big Latin captions: AI, SITE WEB, ÉTUDIANT…), icons (icon on each important word), emphasis (punch zoom + flash/light leak on important words), broll (designed b-roll where a keyword has one), sfx (sound design from the timeline), all (full automatic edit). Re-running rebuilds only its own items.", input_schema: { type: "object", properties: { step: { type: "string", enum: ["keywords", "icons", "emphasis", "broll", "sfx", "all"] } }, required: ["step"] } },
  { name: "set_look", description: "Light / colour look of the whole video: natural, bright, warm, cinematic, punchy, cool, bw.", input_schema: { type: "object", properties: { look: { type: "string", enum: ["natural", "bright", "warm", "cinematic", "punchy", "cool", "bw"] } }, required: ["look"] } },
  { name: "set_layout", description: "Karim's 3 editing styles (styles/README.md): full = style 1 (his face full screen + motion graphics, @newwebai agency), split = style 2 (education / AI news for @klifi.karim: the tool in a window on top via 'screen' b-rolls, his face in a rounded box below, captions between), voice = style 3 (voice only: white grid stage, kinetic caption line on top, progress rail with his real photo, one v* scene per beat).", input_schema: { type: "object", properties: { layout: { type: "string", enum: ["full", "split", "voice"] } }, required: ["layout"] } },
  { name: "set_caption_template", description: "Caption style preset for the whole video: latin (bold white + big yellow Latin keywords, default), v3 (Karim's favourite clean look: white + blue box on the key word), hormozi (huge uppercase, green word), karaoke (yellow box on the word being said), emoji (emoji above key words), pov (one word at a time in the centre, for screen demos), subtitle (small on a dark band). For v3 you can set props.highlight (word index) on a caption with update_item.", input_schema: { type: "object", properties: { template: { type: "string", enum: ["latin", "v3", "hormozi", "karaoke", "emoji", "pov", "subtitle"] } }, required: ["template"] } },
  { name: "hook_check", description: "Score the first 3 seconds out of 100 with reasons (speaks within 0.4 s, opens with a question/problem/number, short first sentence, big title, punch zoom, whoosh, no filler, lively, clear topic) + hook title ideas. Then use set_hook_title with your best darija hook (write a better one than the ideas when you can).", input_schema: { type: "object", properties: {} } },
  { name: "set_hook_title", description: "Big hook title above the head for the first 1.6 s (replaces the previous hook title). Short darija, max ~6 words, ideally a question.", input_schema: { type: "object", properties: { text: str }, required: ["text"] } },
  { name: "set_voice", description: "Studio voice: light (default: gentle denoise, EQ, de-ess, compression), strong (noisy room / echo: stronger denoise + gate), off (only loudness).", input_schema: { type: "object", properties: { mode: { type: "string", enum: ["off", "light", "strong"] } }, required: ["mode"] } },
  { name: "smart_trim", description: "Pro cut like Submagic/Descript: removes repeated takes (keeps the last one), stutters, fillers (euh, ممم…) and pauses. mode natural (keeps breathing, Karim's default), fast, extra.", input_schema: { type: "object", properties: { mode: { type: "string", enum: ["natural", "fast", "extra"] } } } },
  { name: "quality_check", description: "Check the edit like a pro before export: no captions, white text on white b-roll, two captions at once, icons on the face or in Instagram's zones, >3 s with nothing changing, formal-Arabic words, items after the end, weak hook. fix=true applies every automatic fix (one undoable version) and returns what is left.", input_schema: { type: "object", properties: { fix: { type: "boolean" } } } },
  { name: "remove_item", description: "Delete an item by id (deleting a video clip ripples).", input_schema: { type: "object", properties: { id: str }, required: ["id"] } },
  { name: "move_item", description: "Move an overlay item to a new start time.", input_schema: { type: "object", properties: { id: str, start: num }, required: ["id", "start"] } },
  { name: "trim_item", description: "Set new start/end of an item.", input_schema: { type: "object", properties: { id: str, start: num, end: num }, required: ["id", "start", "end"] } },
  { name: "update_item", description: "Change props of one item (e.g. icon label, b-roll text, caption size).", input_schema: { type: "object", properties: { id: str, props: { type: "object" } }, required: ["id", "props"] } },
  { name: "set_style", description: "Change a rule in style.json for future edits, e.g. rule 'captions.size' value 100.", input_schema: { type: "object", properties: { rule: str, value: {} }, required: ["rule", "value"] } },
  { name: "undo", description: "Undo the last change.", input_schema: { type: "object", properties: {} } },
  { name: "render_preview_frame", description: "Render the edit at an output time and LOOK at it (check caption readability, nothing on the face, safe zones).", input_schema: { type: "object", properties: { time: num }, required: ["time"] } },
  { name: "export", description: "Render the final MP4 + SRT + cover image + Instagram caption.txt (in the exports folder). preset: reel (default, Instagram quality), small (720p light file for WhatsApp), max (best quality). Run quality_check first. Only when the user asks to export.", input_schema: { type: "object", properties: { preset: { type: "string", enum: ["reel", "small", "max"] } } } },
];

function systemPrompt(): string {
  const md = fs.readFileSync(path.join(STYLE, "STYLE.md"), "utf8");
  const json = fs.readFileSync(path.join(STYLE, "style.json"), "utf8");
  return `You are the video editor inside Karim Studio. Karim makes vertical Instagram reels in Tunisian darija about AI-built websites for Tunisian small businesses. You edit ONLY through the tools; every tool call appears live on his timeline and can be undone.

STYLE (follow by default, Karim's words override):
${md}

style.json:
${json}

HOW TO AUTO-EDIT a fresh video (when asked to edit / auto-edit):
1. get_transcript and get_project. Find repeated takes (keep the best, usually the last complete one), "euh", stutters, false starts -> cut_words.
2. remove_silences.
3. build_captions, then go through every caption and edit_caption_text so the Arabic is darija exactly as spoken (fix Whisper's Fusha-isms and errors), French/English words in their own chunk.
4. Hook (0-1.5s): add_caption with the problem as a big title (size ~110, y ~0.12, above the head), whoosh at 0.
5. build_zooms, then add_zoom punch (1.3) on 2-4 key words.
6. Icons on keywords (money, clients, 48h, instagram, maps, qr, menu...) with a pop sfx each.
7. B-roll every 5-8s, chosen from what he says (problem -> notfound or google; offer -> phone or flatlay with the business type). whoosh on each. Keep b-roll 1.5-3s.
8. Emphasis effects on the 2-3 strongest words (max one per 3s). Low "hit" sfx on the main reveal.
9. CTA at the end: big caption (e.g. "Commenti SITE") + icon.
10. Self-check: get_project (no static gap > 2s), render_preview_frame at 3-5 moments (hook, a b-roll, an icon, the CTA). Fix anything unreadable, overlapping the face, or in the bottom 18% / right 12%.
Then answer in 2-4 short lines (what you did, anything Karim should check). Same language as Karim (darija/French/English).

For a specific request ("captions bigger", "remove the euh at 0:12"), do only that, check one frame if visual, and answer in one line.
Never add music. Never invent facts in captions: captions are what he says; titles/labels may summarise.`;
}

function summary(p: Project) {
  const maxStatic = (JSON.parse(fs.readFileSync(path.join(STYLE, "style.json"), "utf8")).rhythm?.maxStaticSeconds) ?? 2;
  const changes = new Set<number>([0]);
  for (const t of ["video", "zoom", "captions", "icons", "broll", "effects"] as TrackName[]) {
    for (const it of p.tracks[t] as Item[]) { changes.add(r2(it.start)); if (t !== "video") changes.add(r2(it.end)); }
  }
  const dur = projectDuration(p);
  const pts = [...changes, r2(dur)].sort((a, b) => a - b);
  const gaps = pts.slice(1).map((t, k) => [pts[k], t]).filter(([a, b]) => b - a > maxStatic).map(([a, b]) => ({ from: a, to: b }));
  const tracks: Record<string, unknown[]> = {};
  for (const t of TRACKS) {
    tracks[t] = (p.tracks[t] as Item[]).map((it) => ({ id: it.id, start: r2(it.start), end: r2(it.end), ...compact(t, it.props) }));
  }
  return { duration: r2(dur), tracks, static_gaps: gaps };
}

function compact(t: TrackName, props: Record<string, unknown>) {
  if (t === "captions") { const { words, ...rest } = props; void words; return rest; }
  return props;
}

/** Length of a sound file in assets/sfx (WAV 48 kHz stereo 16-bit), so a riser or a long hit is never cut short. */
function sfxSeconds(name: string): number {
  const f = path.join(ROOT, "assets", "sfx", `${name}.wav`);
  try {
    const buf = fs.readFileSync(f);
    const rate = buf.readUInt32LE(24), ch = buf.readUInt16LE(22), bits = buf.readUInt16LE(34);
    const data = buf.indexOf("data");
    const bytes = data > 0 ? buf.readUInt32LE(data + 4) : buf.length - 44;
    return Math.max(0.1, Math.round((bytes / (rate * ch * (bits / 8))) * 1000) / 1000);
  } catch {
    return 0.8;
  }
}

/** Set the ease of the punch zoom that punchAt just added at time t. */
function updateLastZoom(p: Project, t: number, ease?: string): Project {
  if (!ease) return p;
  const z = p.tracks.zoom.find((x) => Math.abs(x.start - t) < 0.01 && x.props.punch);
  if (z) z.props.ease = ease as never;
  return p;
}

type Result = { text: string; image?: Buffer; changed?: string[]; project?: Project; label?: string };

export async function exec(id: string, name: string, input: Record<string, unknown>): Promise<Result> {
  const p = store.load(id);
  const n = (k: string, d?: number) => (input[k] === undefined || input[k] === null ? d : Number(input[k])) as number;
  const s = (k: string) => (input[k] === undefined ? undefined : String(input[k]));
  const added = (np: Project, track: TrackName) => (np.tracks[track] as Item[]).filter((x) => !(p.tracks[track] as Item[]).some((y) => y.id === x.id)).map((x) => x.id);
  switch (name) {
    case "get_project": return { text: JSON.stringify(summary(p)) };
    case "get_transcript": {
      const out = outputWords(p, actions.transcript(id));
      const map = new Map(out.map((w) => [w.i, w]));
      return { text: JSON.stringify(actions.transcript(id).map((w) => ({ i: w.i, text: w.text, t: map.has(w.i) ? r2(map.get(w.i)!.start) : null }))) };
    }
    case "remove_silences": {
      const th = n("threshold", actions.style().silences.maxPause);
      const np = removeSilences(p, actions.silences(id), th, 0.04);
      return { text: `Removed pauses > ${th}s. New duration ${r2(projectDuration(np))}s`, project: np, label: `Removed pauses > ${th}s`, changed: np.tracks.video.map((v) => v.id) };
    }
    case "cut_words": {
      const before = projectDuration(p);
      const np = actions.doCutWords(id, (input.indices as number[]) ?? [], "agent");
      return { text: `Cut. Duration ${r2(before)} -> ${r2(projectDuration(np))}s` };
    }
    case "cut_range": { const np = cutRange(p, n("start"), n("end")); return { text: "Cut", project: np, label: `Cut ${n("start").toFixed(2)}–${n("end").toFixed(2)}s` }; }
    case "split_at": { const np = splitVideoAt(p, n("time")); return { text: "Split", project: np, label: `Split at ${n("time").toFixed(2)}s` }; }
    case "build_captions": {
      const np = buildCaptions(p, actions.captionWords(id), n("max_words", actions.style().captions.maxWords));
      return { text: JSON.stringify(np.tracks.captions.map((c) => ({ id: c.id, start: r2(c.start), end: r2(c.end), text: c.props.text }))), project: np, label: `Captions (${np.tracks.captions.length})`, changed: np.tracks.captions.map((c) => c.id) };
    }
    case "edit_caption_text": {
      const f = findItem(p, s("id")!);
      if (!f) return { text: "No such caption" };
      const words = s("text")!.split(/\s+/).filter(Boolean);
      const span = (f.item.end - f.item.start) / Math.max(1, words.length);
      const old = (f.item.props.words ?? []) as { start: number; end: number }[];
      const timed = words.map((w, i) => old.length === words.length ? { text: w, start: old[i].start, end: old[i].end }
        : { text: w, start: f.item.start + i * span, end: f.item.start + (i + 1) * span });
      const np = updateProps(p, f.item.id, { text: s("text"), words: timed });
      return { text: "ok", project: np, label: `Caption: ${s("text")}`, changed: [f.item.id] };
    }
    case "add_caption": {
      const props: Record<string, unknown> = { text: s("text"), words: [], lang: /[؀-ۿ]/.test(s("text")!) ? "ar" : "lat" };
      if (input.size) props.size = n("size");
      if (input.y) props.y = n("y");
      if (input.color) props.color = s("color");
      const np = addItem(p, "captions", { start: n("start"), end: n("end"), props });
      return { text: "ok", project: np, label: `Title: ${s("text")}`, changed: added(np, "captions") };
    }
    case "restyle_captions": {
      let np = p;
      const props: Record<string, unknown> = {};
      for (const k of ["size", "y", "color"]) if (input[k] !== undefined) props[k] = input[k];
      for (const c of p.tracks.captions) np = updateProps(np, c.id, props);
      return { text: "ok", project: np, label: `Restyled captions ${JSON.stringify(props)}`, changed: p.tracks.captions.map((c) => c.id) };
    }
    case "build_zooms": {
      const st = actions.style();
      const np = addFollow(buildZooms(p, actions.transcript(id), actions.facesOf(id), { base: st.zoom.base, alt: st.zoom.alt, punch: st.zoom.punch, hookSeconds: st.hook.seconds }), actions.facesOf(id));
      return { text: `${np.tracks.zoom.length} zooms`, project: np, label: "Face zooms", changed: np.tracks.zoom.map((z) => z.id) };
    }
    case "add_zoom": {
      const np = input.punch
        ? updateLastZoom(punchAt(p, n("start"), actions.facesOf(id), n("scale", 1.3), n("end", n("start") + 0.7) - n("start")), n("start"), s("ease"))
        : addItem(p, "zoom", { start: n("start"), end: n("end", n("start") + 1.5), props: { scale: n("scale") } });
      return { text: "ok", project: np, label: `Zoom ${Math.round(n("scale") * 100)}% at ${n("start").toFixed(2)}s`, changed: added(np, "zoom") };
    }
    case "add_icon": {
      const props: Record<string, unknown> = { name: s("name") };
      for (const k of ["label", "x", "y"]) if (input[k] !== undefined) props[k] = input[k];
      const np = addItem(p, "icons", { start: n("time"), end: n("time") + n("duration", 1.4), props });
      return { text: "ok", project: np, label: `Icon ${s("name")} at ${n("time").toFixed(2)}s`, changed: added(np, "icons") };
    }
    case "add_broll": {
      const extra = Object.fromEntries(["color", "url", "media", "subtitle", "emoji", "numbered", "theme", "items", "uiItems", "textAt", "chip", "cta", "count", "handle"].filter((k) => input[k] !== undefined).map((k) => [k, input[k]]));
      const np = addItem(p, "broll", { start: n("start"), end: n("end"), props: { type: s("type"), text: s("text") ?? "", layout: s("layout") ?? "full", ...extra } });
      return { text: "ok", project: np, label: `B-roll ${s("type")}: ${s("text")}`, changed: added(np, "broll") };
    }
    case "add_sfx": {
      const np = addItem(p, "sfx", { start: n("time"), end: n("time") + sfxSeconds(s("name")!), props: { name: s("name"), volume: n("volume", 1) } });
      return { text: "ok", project: np, label: `SFX ${s("name")} at ${n("time").toFixed(2)}s`, changed: added(np, "sfx") };
    }
    case "add_effect": {
      const d = s("type") === "flash" ? 0.12 : s("type") === "lightleak" ? 0.8 : 0.07;
      const np = addItem(p, "effects", { start: n("time"), end: n("time") + d, props: { type: s("type"), ...(input.color ? { color: s("color") } : {}) } });
      return { text: "ok", project: np, label: `${s("type")} at ${n("time").toFixed(2)}s`, changed: added(np, "effects") };
    }
    case "magic": return { text: actions.doMagic(id, s("step") as actions.MagicName, "agent") };
    case "set_look": { actions.doLook(id, s("look")!, "agent"); return { text: `look ${s("look")}` }; }
    case "set_layout": { actions.doLayout(id, s("layout")!, "agent"); return { text: `layout ${s("layout")}` }; }
    case "set_caption_template": { actions.doTemplate(id, s("template")!, "agent"); return { text: `caption style ${s("template")}`, label: `Caption style: ${s("template")}` }; }
    case "hook_check": return { text: JSON.stringify(actions.doHook(id)) };
    case "set_hook_title": { actions.doHookTitle(id, s("text")!, "agent"); return { text: "ok", label: `Hook title: ${s("text")}` }; }
    case "set_voice": { await actions.doVoice(id, s("mode") as never, "agent"); return { text: `voice ${s("mode")}`, label: `Studio voice: ${s("mode")}` }; }
    case "smart_trim": { const label = actions.doSmartTrim(id, (s("mode") ?? "natural") as never, "agent"); return { text: label, label }; }
    case "quality_check": {
      if (input.fix) { const r = actions.doFixAll(id, "agent"); return { text: JSON.stringify(r), label: `Quality fixes (${r.fixed})` }; }
      return { text: JSON.stringify(actions.doCheck(id)) };
    }
    case "remove_item": return { text: "ok", project: removeItem(p, s("id")!), label: "Deleted item" };
    case "move_item": return { text: "ok", project: moveItem(p, s("id")!, n("start")), label: "Moved item", changed: [s("id")!] };
    case "trim_item": return { text: "ok", project: trimItem(p, s("id")!, n("start"), n("end")), label: "Trimmed item", changed: [s("id")!] };
    case "update_item": return { text: "ok", project: updateProps(p, s("id")!, (input.props ?? {}) as Record<string, unknown>), label: "Edited item", changed: [s("id")!] };
    case "set_style": {
      const file = path.join(STYLE, "style.json");
      const st = JSON.parse(fs.readFileSync(file, "utf8"));
      const keys = s("rule")!.split(".");
      let o = st;
      for (const k of keys.slice(0, -1)) o = o[k] ??= {};
      o[keys.at(-1)!] = input.value;
      fs.writeFileSync(file, JSON.stringify(st, null, 2));
      store.emit(id, { type: "style", style: st });
      return { text: `style ${s("rule")} = ${JSON.stringify(input.value)}` };
    }
    case "undo": { const np = store.undo(id); return { text: np ? "Undone" : "Nothing to undo" }; }
    case "render_preview_frame": {
      const img = await still(p, n("time"));
      return { text: `Frame at ${n("time").toFixed(2)}s`, image: img };
    }
    case "export": {
      const r = await actions.doExport(id, (s("preset") ?? "reel") as never);
      return { text: `Exported ${decodeURIComponent(r.mp4)} + cover + caption.txt` };
    }
  }
  return { text: `Unknown tool ${name}` };
}

const historyFile = (id: string) => path.join(projectDir(id), "agent.json");
const loadHistory = (id: string): Anthropic.MessageParam[] =>
  fs.existsSync(historyFile(id)) ? JSON.parse(fs.readFileSync(historyFile(id), "utf8")) : [];
const saveHistory = (id: string, m: Anthropic.MessageParam[]) => fs.writeFileSync(historyFile(id), JSON.stringify(m));

export const isRunning = (id: string) => running.has(id);
export function clearChat(id: string) { if (fs.existsSync(historyFile(id))) fs.unlinkSync(historyFile(id)); }

/** Run one user request to completion. Progress goes to the UI over SSE. */
export async function runAgent(id: string, userText: string) {
  if (running.has(id)) throw new Error("The agent is already working on this project");
  if (!process.env.ANTHROPIC_API_KEY) throw new Error("Add your ANTHROPIC_API_KEY to the .env file, then restart the studio.");
  running.add(id);
  store.emit(id, { type: "agent", busy: true });
  const client = new Anthropic();
  const messages = loadHistory(id);
  messages.push({ role: "user", content: userText });
  try {
    for (let step = 0; step < 80; step++) {
      const params: Record<string, unknown> = {
        model: MODEL(), max_tokens: 16000, system: systemPrompt(), tools: TOOLS, messages,
        cache_control: { type: "ephemeral" }, output_config: { effort: "medium" },
      };
      if (FALLBACK_MODELS.has(MODEL())) { params.betas = ["server-side-fallback-2026-07-01"]; params.fallbacks = "default"; }
      const response = (await client.beta.messages.create(params as never)) as unknown as Anthropic.Message;
      if (response.stop_reason === "refusal") { store.emit(id, { type: "chat", role: "agent", text: "I can't help with that request." }); break; }
      messages.push({ role: "assistant", content: response.content });
      for (const b of response.content) if (b.type === "text" && b.text.trim()) store.emit(id, { type: "chat", role: "agent", text: b.text.trim() });
      if (response.stop_reason === "pause_turn") continue;
      const uses = response.content.filter((b): b is Anthropic.ToolUseBlock => b.type === "tool_use");
      if (!uses.length) break;
      const results: Anthropic.ToolResultBlockParam[] = [];
      for (const u of uses) {
        try {
          const r = await exec(id, u.name, (u.input ?? {}) as Record<string, unknown>);
          if (r.project) store.save(r.project, r.label ?? u.name, "agent", r.changed ?? []);
          if (r.label || ["cut_words", "undo", "set_style", "export"].includes(u.name)) {
            store.emit(id, { type: "chat", role: "tool", text: `▸ ${r.label ?? r.text}` });
          }
          results.push({
            type: "tool_result", tool_use_id: u.id,
            content: r.image
              ? [{ type: "text", text: r.text }, { type: "image", source: { type: "base64", media_type: "image/jpeg", data: r.image.toString("base64") } }]
              : r.text,
          });
        } catch (e) {
          results.push({ type: "tool_result", tool_use_id: u.id, is_error: true, content: String((e as Error).message ?? e) });
        }
      }
      messages.push({ role: "user", content: results });
      saveHistory(id, messages);
    }
    saveHistory(id, messages);
  } catch (e) {
    const msg = e instanceof Anthropic.AuthenticationError ? "Your ANTHROPIC_API_KEY is missing or wrong (.env)."
      : e instanceof Anthropic.RateLimitError ? "Rate limited by the Claude API, try again in a minute."
        : e instanceof Anthropic.APIError ? `Claude API error ${e.status}: ${e.message}` : String((e as Error).message ?? e);
    store.emit(id, { type: "chat", role: "agent", text: `⚠️ ${msg}` });
  } finally {
    running.delete(id);
    store.emit(id, { type: "agent", busy: false });
  }
}
