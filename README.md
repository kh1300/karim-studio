<div align="center">

# 🎬 Karim Studio

**A local AI video editor for Arabic & Tunisian Darija creators.**
Drop a raw talking-head video, and Claude edits it in your style: cuts, captions, scenes, sound and a 4K export.

![React](https://img.shields.io/badge/React_19-20232a?logo=react&logoColor=61dafb)
![Remotion](https://img.shields.io/badge/Remotion-0b84f3?logo=remotion&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Python](https://img.shields.io/badge/Whisper-faster--whisper-3776ab?logo=python&logoColor=white)
![Claude](https://img.shields.io/badge/Claude-tool--use_agent-d97757?logo=anthropic&logoColor=white)
![ffmpeg](https://img.shields.io/badge/ffmpeg-007808?logo=ffmpeg&logoColor=white)

<img src="media/three-styles.jpg" width="820" alt="Frames from the three editing styles: agency full face, split education, voice-only explainer">

*Three editing styles, one engine: agency full-face · education split · voice-only explainer.*

</div>

---

## Why I built it

I post 3 reels a week for my agency **[newwebai](https://newwebai.app)** in Tunisian Darija. CapCut auto-captions don't
understand Darija, and editing every reel by hand took hours. Karim Studio is a mini CapCut that runs on my PC
(8 GB of RAM, no GPU). It **learns my dialect** and edits the way I would.

## ✨ Features

| | |
|---|---|
| 🗣️ **Darija transcription** | faster-whisper on CPU, plus a correction memory: every word you fix becomes a rule for the next videos, and learned words are passed to Whisper as hints |
| 🤖 **Claude editing agent** | Tool-use agent (`server/agent.ts`) that edits `project.json` through typed operations. Changes stream live to the timeline over SSE, and every step is an undo point |
| ✂️ **Smart Trim** | Removes repeated takes (keeps the last), stutters, fillers and pauses, with Natural / Fast / Extra-fast pace |
| 💬 **7 caption styles** | Arabic right-to-left captions with a keyword highlight box, Latin keywords, karaoke, one-word POV… |
| 🎯 **Face-aware layout** | OpenCV face tracking: zooms follow your face, and icons/cards are never placed on your face or under Instagram's buttons |
| 🪟 **Motion scenes** | Remotion scenes: phone/desktop mockups, lists, counters, percent rings, chat bubbles, end cards |
| 🔊 **Auto sound design** | Whoosh / pop / click / riser placed on cuts, ducked under the voice, loudness-normalised. No music by design |
| ✅ **Quality check** | Pre-export checklist (empty captions, text on text, icon on face, dead air, weak hook) with one-click *Fix all* |
| 🎣 **Hook score** | Scores the first 3 seconds and suggests hook titles |
| 🖼️ **Covers + post files** | 4K cover, `.srt`, caption with hashtags, comment-keyword reply and DM text |
| 🧩 **Carousel renderer** | 1080×1350 Instagram carousels from a JSON deck (RTL Arabic, real tool logos) |
| 📺 **4K pipeline** | Renders 2160×3840 from the camera original, plus a 1080p copy for schedulers |

## 📸 Results

<img src="media/carousels.jpg" width="820" alt="Instagram carousel slides rendered by the studio">

*Carousels rendered by `scripts/carousel.ts` (Remotion stills, Arabic + English tech words).*

## 🧱 Architecture

```
React + Vite UI (5173) ──► Node/Express server (8790) ──► Python helpers (.venv)
   timeline, library,        projects, jobs, SSE,          faster-whisper, OpenCV faces,
   Remotion <Player>         Claude agent, render queue    loudness / breath detection
                                     │
                                     ▼
                          Remotion renderer + ffmpeg ──► MP4 · SRT · cover · caption.txt
```

| Folder | What's inside |
|---|---|
| `src/` | React UI, Zustand state, `lib/ops.ts` (every edit operation), `remotion/` (compositions & scenes) |
| `server/` | API, agent, render pipeline, `py/` Python workers |
| `scripts/` | CLI (`studio.ts`), carousel/cover renderers, audio tools (breath cutting, nasheed bed, remix) |
| `style/` · `styles/` | The editing style as rules + numbers, and the 3 named styles |
| `guides/` | Visual and sound guides used by the agent |

## 🚀 Run it

Needs **Node.js 20+** and **Python 3.10+** on Windows.

```bash
setup.bat     # once: npm install + Python venv + models
start.bat     # opens http://localhost:5173
```

Settings live in `.env` (copy `.env.example`): `WHISPER_MODEL` (`medium` fits in 8 GB), `STUDIO_DATA` (where videos and
exports are stored). An `ANTHROPIC_API_KEY` is **optional**: without it, you can drive the studio from Claude Code
through the CLI:

```bash
npx tsx scripts/studio.ts import my-video.mp4
npx tsx scripts/studio.ts tools <projectId> calls.json
npx tsx scripts/studio.ts export <projectId> 4k
```

## 📝 Notes

- Sound effects in `assets/sfx` are CC0 (Kenney.nl + generated). See `assets/sfx/LICENSE.txt`.
- Remotion has its own license: free for individuals and teams of up to 3 people.
- Personal videos, projects and reference reels are not included in this repo.

---

<div align="center">

Built by **Karim Klifi** · founder of [newwebai](https://newwebai.app), Sousse 🇹🇳
[Instagram @klifi.karim](https://instagram.com/klifi.karim) · [@newwebai](https://instagram.com/newwebai)

© 2026 Karim Klifi. All rights reserved. Contact me for licensing.

</div>
