# Karim's style in numbers (Oct 13, 2026)

Measured with ffmpeg + OpenCV on:
- `D:\final11.mp4`: the v3 edit you said you liked.
- `D:\KarimStudio\exports\min8ir_chyyyy_2026-10-12-22-05.mp4`: the studio's auto edit.
- The raw recording.
- The two reference reels on D: (the "Building FRIDAY" and "Streaming has become easy" POV reels).

I also read the edit history of your 3 studio projects to see what you change by hand.

## 1. The numbers

| | v3 (you liked) | Studio auto edit | Raw video | Reference POV reels |
|---|---|---|---|---|
| Length | 27.2 s | 25.8 s | 27.5 s | 38–40 s |
| Visual change (scene/B-roll) every | 3.9 s | 3.2 s | – | one long shot |
| Longest moment with no scene change | 7.2 s | 10.7 s | 17 s | 40 s |
| Pauses kept (> 0.25 s) | **5, up to 1.1 s** | 3, max 0.27 s | 8, up to 1.5 s | 0 |
| Loudness | −15.3 LUFS | −14.8 LUFS | −21.7 LUFS | −14.1 LUFS |
| Words per caption | 2–3 | 1–3 | – | **1** |
| Caption height | ~62 % (chest) | ~62 % | – | centre |

(Zoom jumps are not counted as "visual changes". The studio adds them every sentence on top of these numbers.)

## 2. What your v3 edit has (and the studio does not have yet)

1. **Correct darija in the captions**: ريستو، كافي، أجونص، سيت، كليون. The studio shows raw Whisper text in formal
   Arabic, often wrong: "رثتو" for ريستو, "الأجانز" for أجونص, "WebEl" for newwebai, "إذا كان لديك" for "كان عندك".
2. **Blue box on the key word** (one word per caption), clean white text, no stroke.
3. **Designed full-screen scenes**: pastel gradient + title + list of glass cards
   ("فيه كل شي → Menu 3D / Adresse / Photos & Vidéos", "الكليون يلقاك → Instagram / Google Maps / QR Code").
4. **Glass info cards under the face**: "Karim Klifi · CIO", "#1 AI Web Agency", "Nouvelle commande", "Site web prêt".
5. **Picture-in-picture**: the video shrinks into a card on the intro ("أنا كريم").
6. **A phone mockup with real photos** of a café site, not a drawn placeholder.
7. **Watermark** `newwebai.app` top right.
8. **Natural pace**: short breathing pauses are kept (that is what you asked for: "just cut useless silence, not all").

## 3. What you changed by hand in the studio

- **You fixed captions to French/English words**: "كاتوديو" → "etudient", "باليارة" → "AI".
  - Whisper hears "étudiant" as "كاتوديو" and "AI" as "باليارة", so the keyword list cannot match those words.
  - **The studio must learn these fixes.**
- **You made captions bigger** (story_1, "Edited size").
- **You added your own sound effects** (min8ir project): 3 swoosh, 5 whoosh, 1 pop and 1 click in 20 seconds. That is more
  sound than the auto button adds.
- You moved zooms twice, so the automatic zoom timing does not always fit.

## 4. Problems the history shows (real bugs to fix)

1. **Auto-edit pressed too early.**
   - On "Enregistrement 2026-10-12 213937" you pressed Auto-edit at 11:42, but the transcript arrived at 11:48.
   - Result: 0 captions, 0 keywords, 0 icons, and no warning. The buttons must wait or say "still listening… 63 %".
2. **Deleting a clip deletes everything on top of it.**
   - In story_1 you pressed Delete 11 times. Each video clip took its captions, zooms, icons and sounds with it, and the project ended empty.
   - There was no question or warning. (The edit is still in the undo history: it can be restored.)
3. **Readability.** On the Google B-roll the white/yellow captions sit on a white page and can't be read (export 3–5 s).
4. **Too aggressive pause cutting** compared with v3: max 0.27 s kept vs 1.1 s in the edit you liked.

## 5. Reference reels (on your D: drive)

- Both are "POV" screen-recording reels: one long shot, a small fixed hook line at the top ("POV: you built JARVIS…"),
  **one white word at a time** in the centre, 16:9 screen footage letterboxed in 9:16.
- This is a different style from your talking-head reels. It is worth having as a template ("POV / screen demo")
  for your AI-agent showcase videos.
- No gsn_vfx reels are saved on this PC. To analyse them, download 2–3 and put them in `D:\refs\`.

## 6. Changes made to the style files (data is clear)

- `style.json`: `silences.maxPause` 0.3 → **0.5 s** (your v3 and your feedback both say: natural pace).
- `STYLE.md`: same rule, plus "the studio learns caption fixes".
