# Reference analysis (Phase 1)

Measured with ffmpeg + OpenCV (1 frame per second, scene-change detection at 0.28), and faster-whisper (speech).
Audio is measured (loudness, noise floor, transients per 10 s). I cannot listen, so the sound effects are classified
from measurements and timing, not by ear.

## The 8 Instagram references (Arabic talking-head creators, marketing / content niche)

Files: `references/ig1…ig8_*.mp4` (downloaded 2026-10-14 for private analysis).

### Numbers

| # | Creator | Length | Scene cuts | Longest with no scene change | Loudness | True peak | Noise floor | Transients / 10 s | Light |
|---|---|---|---|---|---|---|---|---|---|
| ig1 | Viren | 25 s | 0 | 25 s | −14.1 | −0.6 | −34 dB | 12.0 | dark purple, 39/255 |
| ig2 | Reham Reda Salem | 90 s | 30 | 6.7 s | −14.1 | −1.0 | −37 dB | 13.9 | dark, cyan tech |
| ig3 | Abdulmajeed Al-Mutaywie | 41 s | 9 | 19 s (screen recording) | −16.0 | −0.1 | −33 dB | 17.7 | bright white UI |
| ig4 | Almoatazbelah Esam | 67 s | 3 | 26 s | −14.2 | −0.3 | −34 dB | 11.2 | dark purple, 38/255 |
| ig5 | Sayed Hussein | 33 s | 4 | 25 s | −14.6 | −0.4 | −37 dB | 14.0 | dark blue, warm skin |
| ig6 | Rawaa | 63 s | 1 | 54 s | −14.1 | −1.9 | −27 dB | 17.0 | saturated purple LED |
| ig7 | Yousef Magdy | 87 s | 8 | 41 s | −14.2 | −0.8 | −33 dB | 10.7 | daylight, window |
| ig8 | Mohamed Azam | 45 s | 0 | 45 s | −14.2 | −3.7 | −29 dB | 11.7 | dark blue, practical lights |

How to read this:
- **Loudness:** all of them sit at −14 LUFS (Instagram's level).
- **Noise floor:** none of them ever goes silent (−27 to −37 dB), so all 8 have a **background bed (music) under the voice**. Your rule stays no music.
- **Scene cuts:** most are one camera angle the whole time. The rhythm comes from **graphics, not cuts**. Jump cuts in the same framing are not counted here.
- **Light:** 6 of 8 use a dark room with practical lights (purple / blue) and a well-lit face.

### Element by element

| Element | What they do (where) | Copy / adapt / skip |
|---|---|---|
| **Captions: base** | 1 line, small-to-medium (≈ 55–70 px at 1080), white, modern Arabic sans (Cairo/Almarai type), light shadow, **no thick stroke**, on the chest at ≈ 58–65 % height (ig1, ig4, ig6, ig7, ig8) | **Adapt**: smaller + cleaner than your 90 px with a 6 px stroke |
| **Captions: keyword line** | A 2nd line, bigger, **in colour by meaning**: yellow/orange = topic, green = positive / result, red = problem (ig4 "فرق كبير في ارقامك" green, "نفس المشكلة" red; ig7 "Whiteboard Videos" yellow Latin; ig1 red word in the hook) | **Copy** |
| **Special-word font** | A display / calligraphic Arabic font for the main word, big and yellow (ig5 "صناعة محتوى", stacked kinetic words around the person) | **Copy** (e.g. Lalezar, Aref Ruqaa or Reem Kufi from Google Fonts: to choose in the interview) |
| **Text behind the head** | Big words placed behind the person (ig2 "فاهمين", ig4 "في 2026", ig5) = person cut-out | **Adapt** (needs an offline person-segmentation model, ≈ 5 MB; optional) |
| **Recurring top UI** | A board at the top that fills in as the video goes: tier list 1–10 (ig7), star ratings views/followers/sales (ig8), a wheel "TYPE #1…#5" around the head (ig4) | **Copy**: this is the "chapter UI" of your prompt |
| **Captions + UI** | Screenshot / video card in the lower half, rounded corners, **yellow glow** (ig7); or background **blurred + darkened** with the card in the centre (ig6, ig4) | **Copy** |
| **Half / full screen** | Full-screen screen recordings (ig3 jitter.video, ig6 Premiere), neon graphic scenes (ig5 social-network graph), AI-generated 3D scenes every ~3 s (ig2) | Copy screen recordings + graphic scenes; **skip** ig2's AI 3D (needs an image generator) |
| **Animation categories** | Text-centric (kinetic words: ig2, ig5), object-centric (3D speedometer ig2, phone, cards), graphic-centric (UI, star boards, tier lists, Google Doc), person-centric (B&W cut-out of the speaker: ig1 20 s, ig6 18 s) | Copy all 4 |
| **Backgrounds of animations** | Dark navy/black with soft glow (ig2, ig5), plain white/grey paper texture for UI (ig3) | Adapt: dark-glow for graphics, light for UI |
| **Composition** | Main object centre, small floating elements around (ig2 question marks, ig6 GIF stickers), depth with blur | Copy (3-object rule) |
| **Emphasis** | **Black & white** for 1–2 s on the key sentence + one red word (ig1, ig6), glow frames; no white flashes | **Copy**: replace white flash with B&W |
| **Zooms / camera** | Few zooms; locked tripod shot, slight punch-ins on strong lines | Adapt (fewer zooms than your 100/115 % every sentence) |
| **Hook** | First 1–2 s: big question or number promise **at the top**, one word in red (ig1 "ليه فيديوهاتك مش بتجيبلك عملاء؟"), a list promise (ig8 "3 انواع بس", ig4 "5 types"), the top board appears immediately | Copy |
| **Ending** | Comment CTA "قول انت رايك" (ig7), "CTA في النهاية" (ig4) | Copy (comment CTA) |
| **Sound** | Music bed under everything (skip). Transient density 11–18 per 10 s (voice + SFX: whooshes on cards, pops on list items, by timing) | Keep no music; target SFX density to set in the sound interview |
| **Colour** | Dark moody room, coloured practical light (purple/blue), warm, well-exposed face | Adapt to your room (your v3 already has the blue/pink light) |

### Karim's decisions (2026-10-14)

| Proposal | Decision |
|---|---|
| Keyword line in colour (yellow topic / green result / red problem) | ✅ **Yes** |
| Captions + UI: card in the lower half, glow, background blurred + darkened | ✅ **Yes** |
| Special-word display font | ❌ No |
| Smaller, cleaner base captions (≈ 65 px, no stroke) | ❌ No (keep 90 px + stroke) |
| Hook question at the top with a red word | ❌ No |
| Recurring top board (tier list / stars / wheel) | ❌ No |
| Black & white emphasis instead of flash | ❌ No |
| Text behind the head | ❌ No |
| POV-demo proposals (from the 2 POV reels) | not answered yet |

## ref_friday_pov.mp4 (40.3 s, 720×1280): "everyone is building jarvis, i'm building friday"

| Element | What they do | Time | Copy / adapt / skip |
|---|---|---|---|
| Format | Phone filming real monitors (16:9 shot), letterboxed in the middle of 9:16. Black bars use ~45 % of the screen | whole | **Skip** the black bars; **adapt**: screen footage on a brand background, or cropped to fill |
| Hook text | 2 fixed lines at the top, white, lowercase, small (~28 px at 1080), sans-serif, no stroke, stays the whole video | 0–40 s | **Adapt** as a "POV line" for demo reels (darija + Latin) |
| Captions | ONE word at a time, white, lowercase, thin sans (Inter/SF Medium look), ~60 px, centre of the video area, no stroke, soft shadow | 3–40 s | **Adapt** only for demo/POV reels; keep 1–3 word darija chunks for talking-head |
| Scene types | 100 % real screen footage (graphic-centric, real UI), no added animation | whole | **Copy** the idea: show real newwebai sites and agents working |
| Cuts / camera | 0 cuts: one handheld take, slow natural push toward the screens | whole | **Skip** for talking-head (needs rhythm); **copy** for demo reels |
| Zoom / effects / colour | None; dark room, cool blue/teal, low brightness (24/255) | whole | **Skip** the darkness (Instagram compresses dark shadows) |
| Story | Dialogue with an AI assistant voice (TTS), "boss": question → AI answers → visual reveal (world map) | 2.5–40 s | **Adapt**: "my AI agent answers a client" format |
| Sound | −14.1 LUFS, peak −1.9 dBTP, noise floor −23 dB (never silent → a continuous bed under the voice), ~13 transients / 10 s (mostly speech) | whole | **Skip** the bed (no music rule); keep −14 LUFS |
| Hook technique | Contrast statement ("everyone… / i'm…") + the AI greets "Greetings, boss" | 0–6 s | **Copy** the contrast structure |
| Ending | "Let me open up the world monitor" → reveal of the big visual (loops) | 36–40 s | **Copy**: end on the reveal (the finished site) |

## ref_streaming_pov.mp4 (38.5 s, 720×1280): "POV: you built JARVIS to change your life"

| Element | What they do | Time | Copy / adapt / skip |
|---|---|---|---|
| Format | Phone filming a desk setup with blue LED light, monitors centred, keyboard glow at the bottom | whole | **Adapt** (your desk + screens) for demo reels |
| Hook text | One fixed "POV:" line at the top, white, sentence case, ~30 px, whole video | 0–38 s | **Adapt** (POV line in darija) |
| Captions | None besides the POV line (the AI voice carries the story) | — | **Skip**: you need captions (85 % watch muted) |
| Scene types | 100 % screen footage: Instagram stats, OBS, Twitch, Telegram (real UI) | whole | **Copy**: real proof screens (your clients' sites, Metricool stats) |
| Cuts / camera | 0 cuts, near-static camera | whole | **Skip** for talking-head |
| Colour | Saturated blue (sat 148, warmth −35), dark | whole | **Skip** (your v3 look is brighter) |
| Story | Social proof first ("3.8 million views"), then tasks done by the AI one after another | 0–38 s | **Copy**: proof in the first 5 s |
| Sound | −14.1 LUFS, peak −0.4 dBTP (too hot), floor −40 dB (quiet bed), ~14 transients / 10 s | whole | Keep −14 LUFS but peak ≤ −1 dBTP |

## Your own v3 edit (D:\final11.mp4) for comparison

Voice only (floor −56 dB = real silence between phrases, no bed), −15.3 LUFS, ~10 transients / 10 s (voice + SFX).

## What these two references teach (proposals)

1. **Add a second video type, "POV demo"**, for showcase / agent videos. Its rules:
   - fixed POV line at the top
   - one-word captions
   - real screen footage (or Library → Screens)
   - few cuts
   - end on the reveal

   Your talking-head style stays the default.
2. **Proof in the first 5 s** (number, result, client). Add it to the hook rules.
3. **Never letterbox**: screen footage goes on a brand background or is cropped to fill 9:16.
4. **Peaks:** keep −14 LUFS and also cap true peak at −1 dBTP (the streaming reel hits −0.4).
5. **Both references use a sound bed.** Your rule is no music, so nothing changes there.

These two are screen-demo reels, not talking-head reels: they don't show captions-on-face, zooms, icons or sound design.
To build the visual and sound guides you need references in your talking-head style (for example gsn_vfx) **with sound**.
