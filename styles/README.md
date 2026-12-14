# Karim's 3 editing styles

Set on 2026-11-02 from the "EDITOR" workflow reel (@mrcreates.ai, DfKFK7RJdjl). In the editor, the **Layout** menu
picks the style. The agent tool `set_layout` does the same.

| | Style 1 | Style 2 | Style 3 |
|---|---|---|---|
| For | @newwebai agency: offers, sites, referral, clients | @klifi.karim education + AI news: one tool / one resource | @klifi.karim: workflows and explainers, when Karim records only his voice |
| You record | your face, talking (as now) | your face + a screen recording of the tool | **your voice only** (phone voice memo is fine) |
| Layout value | `full` | `split` | `voice` |
| Guide | [style1/STYLE.md](style1/STYLE.md) | [style2/STYLE.md](style2/STYLE.md) | [style3/STYLE.md](style3/STYLE.md) |
| Inspired by (format only, never the content) | Karim's own reels C0080, karim chy, min8ir | @salmanalfares00, @kraiem.ai, @ouerfelli_raed, @moujtabakhalifa | @mrcreates.ai |

## The folders (one per style, on D: because videos are big)

```
D:\KarimStudio\styles\
  style-1\  Raw Footage\   References\   Exports\
  style-2\  Raw Footage\   References\   Exports\
  style-3\  Raw Footage\   References\   Exports\
```

- **Raw Footage:** drop the new recording here.
- **References:** the reels this style learns from (downloaded with yt-dlp + their caption in `.info.json`). Style 1's are Karim's own best reels.
- **Exports:** the finished videos of that style. Copy the export here after you approve it.

The rules (guides, prompts) live here in `karim-studio/styles/`, next to the code.

## The workflow from the reel, done in Karim Studio

| Step in the reel | In Karim Studio |
|---|---|
| 1. Claude desktop app → Claude Code, local, not the browser | ✅ This is how Karim already works (Code tab, folder `karim-studio`) |
| 2. One folder with Raw Footage / References / Exports | ✅ `D:\KarimStudio\styles\style-N\` (3 folders, one per style) |
| 3. Five tools: Remotion, HyperFrames, FFmpeg, Whisper, yt-dlp | ✅ Remotion 4.0.535 · ✅ FFmpeg (ffmpeg-static) · ✅ Whisper (faster-whisper, medium) · ✅ yt-dlp 2026.08.19 · ✅ HyperFrames 0.9.0 (installed 2026-11-02, run it with `node scripts/hf.mjs …`) |
| 4. "Learn my taste": 3–5 reference videos, inspired not copied | ✅ Done for the 3 styles: each STYLE.md is that analysis. Prompt 02 in [PROMPTS.md](PROMPTS.md) to redo it with new references |
| 5. Film, drop the raw file, "Edit" prompt | Prompt 03 in [PROMPTS.md](PROMPTS.md) |
| 6. Feedback in plain words ("make the hook bigger") | Same: write it in the chat, Claude changes the project and re-exports |

**HyperFrames** (HeyGen, v0.9.0, a dev dependency) makes motion graphics from HTML + GSAP.
- Always run it through `node scripts/hf.mjs <command>`. The wrapper gives it the studio's FFmpeg/FFprobe and puts its
  frame cache on `D:\KarimStudio\hyperframes\.cache`. It renders with the system Chrome.
- Its projects live in `D:\KarimStudio\hyperframes\`. A 3 s test is `hf-test\test.mp4`.
- Telemetry is off.
- Remotion stays the main engine (all Karim Studio scenes). Use HyperFrames for one-off motion pieces.

## Where the tools live (checked 2026-11-02)

| What | Where | Size |
|---|---|---|
| Remotion, HyperFrames, FFmpeg, FFprobe | `karim-studio\node_modules` (C:, OneDrive) | 1.55 GB |
| Whisper engine (faster-whisper), yt-dlp | `karim-studio\server\.venv` (C:, OneDrive) | 0.65 GB |
| Whisper models (tiny, small, medium) | **D:\KarimStudio\models\huggingface** (C:\Users\User\.cache\huggingface is a junction to it) | 1.95 GB |
| npm download cache | **D:\npm-cache** (`npm config get cache`) | 2.9 GB |
| pip download cache | **D:\pip-cache** (`%APPDATA%\pip\pip.ini`) | 0.9 GB |
| HyperFrames frame cache, projects | **D:\KarimStudio\hyperframes** | |
| Videos, projects, exports | **D:\KarimStudio** (`STUDIO_DATA` in .env) | |

## Rules that stay the same in every style

- No music. A vocal nasheed only if Karim gives the file (`scripts/add-bed.ts`).
- His face and his voice are never AI-generated or edited. Style 3 uses his **real photo** (`assets/app/karim_avatar.jpg`, from a real cut-out), never a drawing or an AI avatar.
- Honest claims only, no fake numbers. Other people's tools and sites are credited.
- No real business names or photos (invented names + icons).
- Nothing is posted without his OK.
