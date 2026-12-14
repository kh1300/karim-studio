# Karim Studio: upgrade plan (phases 2 + 3)

Based on `style/STYLE-REPORT.md` (your videos and edit history) and research on CapCut, Submagic, Captions.ai,
Opus Clip, Descript, VEED, DaVinci Resolve and Premiere Pro.

## Phase 2: what the other editors do

| Feature | Who has it | Offline on 8 GB RAM? | Value for you |
|---|---|---|---|
| Captions in the real spoken dialect | Submagic/CapCut (good English, weak darija) | Yes: Whisper + your fix list; Tunisian Whisper models exist (see #1) | **High** |
| Caption templates (dozens, animated) | Submagic, CapCut, Captions.ai | Yes (Remotion) | **High** |
| Smart Trim: Natural / Fast / Extra fast, filler + bad takes | Submagic, Descript ("Edit for clarity" + intensity slider) | Yes (transcript rules + silences) | **High** |
| Edit video by editing text | Descript | Already have it (Transcript tab) | done |
| Magic Zoom styles: smooth, crash, expo, linear | Submagic | Yes | Medium |
| Auto B-roll from the transcript, frequency slider | Submagic, Captions.ai, VEED | Designed scenes yes; stock video needs internet | **High** (designed scenes) |
| Hook / virality score 0–99 (hook, flow, value, trend) | Opus Clip | Rules-based score yes; real AI score no | Medium |
| Studio Sound / Enhance speech / voice isolation | Descript, Premiere, DaVinci | Yes: DeepFilterNet3 runs on one CPU core (~27 s for 10 min) | Medium–High |
| Auto reframe (follow the subject) | CapCut (Pro), Premiere | Yes (have face tracking; needs smoothing) | Medium |
| Colour: auto balance, skin tones, LUTs | DaVinci, Premiere | Yes (.cube LUT via ffmpeg/CSS filter) | Medium |
| Background removal, gaze correction | CapCut, Captions.ai | Too heavy for 8 GB / not needed | Low |
| Stock music | everyone | **No: your rule, never music** | – |
| AI clips from long videos | Opus Clip | Possible, but you record short reels | Low |
| Publish / schedule | Submagic, Opus | Metricool is already connected | Medium |

## Phase 3: top 10 upgrades (ranked by value ÷ effort)

### 1. Darija-smart captions that learn from your fixes (value: very high, effort: medium)
- **What you see:**
  - Captions come out in darija on the first try, more often.
  - When you fix a word ("كاتوديو" → "étudiant"), every later video fixes it automatically, and the word is added to the important-word list.
- **How:**
  - Each manual caption edit saves "heard → correct" to `style/corrections.json`, and new captions apply it.
  - Whisper gets your words as hints (initial prompt + hotwords from `keywords.json` and the corrections).
  - A test bench compares 3 transcription models on your own clip against your corrected text, and picks the best:
    - the current medium model
    - `Rziane/whisper-medium-aeb_ENT` (Tunisian, Apache-2.0)
    - `medyas/FarukSTT` (Tunisian large-v3 with code-switching; no licence listed, and its RAM use must be tested)
- **Files:** `server/py/transcribe.py`, `server/actions.ts`, `src/lib/magic.ts`, `src/ui/Properties.tsx`, new `style/corrections.json`.
- **Risk:**
  - A model download of 1.5–3 GB, stored on D:. I ask you first.
  - If a model doesn't fit in RAM, the studio stays on medium.

### 2. Safety guards: no more empty or destroyed edits (value: high, effort: small)
- **What you see:**
  - While the video is being processed, the buttons show "Listening… 63 %". Auto-edit waits and then runs by itself.
  - Deleting a video clip asks first: "Delete this clip and its 6 captions / 2 zooms?"
  - A "Restore earlier version" list.
- **How:** use the processing status from the pipeline; add a confirm on cascade delete; add a version picker that reads `history.json`.
- **Files:** `src/ui/Timeline.tsx`, `src/ui/Editor.tsx`, `server/index.ts`, `server/pipeline.ts`.
- **Risk:** low.

### 3. Quality check before export + "Fix all" (value: high, effort: medium)
- **What you see:** a checklist before export, where each item has a fix button:
  - ⚠ captions unreadable on a white B-roll
  - ⚠ an icon over your face
  - ⚠ text in the Instagram zone
  - ⚠ 4 s with nothing changing
  - ⚠ two captions overlapping
  - ⚠ formal-Arabic words
  - ⚠ loudness
- **How:** rules on `project.json` + `faces.json` + frame checks. "Fix all" moves, resizes or adds a dark background box.
- **Files:** new `src/lib/check.ts`, `server/agent.ts` (tool `quality_check`), new export dialog in `src/ui/`.
- **Risk:** low.

### 4. Caption templates with live preview (value: high, effort: medium)
- **What you see:** 6 clickable cards, each a moving preview:
  - **v3 Clean** (white + blue box on the key word: what you liked)
  - **Hormozi** (big uppercase, yellow/green words)
  - **Karaoke box**
  - **Emoji pop**
  - **POV one-word** (the reference reels)
  - **Latin keywords** (current)
- **How:** template presets in `style/templates.json`, rendered in `Main.tsx`; the agent tool `set_caption_template`.
- **Files:** `src/remotion/Main.tsx`, `src/lib/types.ts`, `src/ui/Properties.tsx`, `server/agent.ts`.
- **Risk:** low.

### 5. Smart Trim: Natural / Fast / Extra + darija filler and retake finder (value: high, effort: medium)
- **What you see:**
  - One slider replaces "Remove pauses".
  - Fillers ("euh", "ممم", "يعني" repeated, "مالا"…) and repeated takes show crossed out in the Transcript, so you can review them.
  - One click cuts them, keeping the last take.
- **How:** pause rules per mode + a filler list in `style/fillers.json` + repeated-phrase detection within 4 s.
- **Files:** `src/lib/ops.ts`, `src/lib/auto.ts`, `src/ui/Transcript.tsx`, `src/ui/Timeline.tsx`, `server/agent.ts`.
- **Risk:** Whisper sometimes skips fillers, so silence detection stays as a backup.

### 6. Bring back your v3 designed scenes (value: high, effort: medium–large)
- **What you see:** new library items, all automatic from the transcript when possible:
  - **list scene** (gradient + title + glass cards)
  - **glass info card** under the face
  - **name card** "Karim Klifi · CIO"
  - **notification card** ("Nouvelle commande")
  - **picture-in-picture** shrink
  - **newwebai.app watermark**
  - **phone with your own screenshots** (drop images in `assets/screens/`)
- **How:** port the designs from `newwebai-editor/editor/graphics.py` and `mockup.py` to Remotion components.
- **Files:** `src/remotion/Broll.tsx`, `src/remotion/Main.tsx`, `src/ui/Library.tsx`, `src/lib/magic.ts`, `style/keywords.json`.
- **Risk:** medium (most work, but you already liked the result).

### 7. Smarter motion: emphasis from your voice + smooth face tracking (value: medium–high, effort: small–medium)
- **What you see:**
  - Punch zooms land where your voice gets stronger, not only on listed words.
  - Zoom styles: smooth / crash / expo.
  - No jitter when you move.
- **How:** loudness and pitch peaks from `clean.wav`; a smoothing filter on `faces.json`; zoom easing presets.
- **Files:** `server/py/faces.py`, new `server/py/energy.py`, `src/lib/auto.ts`, `src/lib/magic.ts`, `src/remotion/Main.tsx`.
- **Risk:** low.

### 8. Hook lab (value: medium, effort: small)
- **What you see:**
  - A score out of 100 for your first 3 seconds, with reasons: "starts with a question ✓", "talks within 0.3 s ✓", "no big title ✗", "filler at 0.8 s ✗".
  - 3 hook title options to click. In the chat, Claude writes them in darija.
- **How:** rules modelled on Opus Clip's 4 criteria (hook, flow, value, trend). It is offline and honest: a checklist, not a prediction.
- **Files:** new `src/lib/hook.ts`, `server/agent.ts`, `src/ui/Editor.tsx`.
- **Risk:** low.

### 9. Pro audio (value: medium–high, effort: medium)
- **What you see:** a "Studio voice" switch with Off / Light / Strong, plus a de-esser. Sound effects automatically duck under your voice.
- **How:**
  - DeepFilterNet3 on CPU, capped at 12 dB (it stays natural).
  - ffmpeg de-ess.
  - SFX volume driven by the voice envelope.
- **Files:** `server/pipeline.ts`, `server/media.ts`, `server/py/` (new `denoise.py`), `src/remotion/Main.tsx`.
- **Risk:** a Python package install (~100 MB). Fallback: the current cleanup.

### 10. Export and publish pack (value: medium, effort: small–medium)
- **What you see:**
  - An export progress bar with time left.
  - Presets: Reel / Story / TikTok / Shorts.
  - A cover image (your best face frame + hook title).
  - A `caption.txt` with the Instagram caption + hashtags (written by Claude in the chat).
  - Optionally, scheduling with Metricool.
- **Files:** `server/render.ts`, `server/index.ts`, `src/ui/Editor.tsx`, `scripts/studio.ts`.
- **Risk:** low.

### Later (good, but less urgent)
- **CapCut-like timeline:** snapping, multi-select, markers, zoomable timeline, ripple-delete toggle.
- **More transitions:** whip, zoom-through, glitch, slide.
- **Colour:** auto white balance + `.cube` LUT import.
- **A "POV / screen demo" template** for your AI-agent showcase reels.

### Not doing
- Music (your rule).
- Background removal or gaze correction (too heavy for 8 GB, not needed).
- Paid APIs.

## Suggested order
**2 → 1 → 3 → 5 → 4 → 6 → 7 → 8 → 9 → 10.**
#2 comes first because it is small and fixes the two failures found in your history. After each step: tests, frames
checked, and playback checked in the browser.
