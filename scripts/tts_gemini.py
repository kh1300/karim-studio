"""AI voice for Style 3 (Karim, 2026-11-27): Google Gemini text-to-speech, voice "Charon" by default
(the closest Gemini voice to Karim's own: ~124 Hz vs his ~110-140 Hz; it is NOT a clone of his voice).

    python scripts/tts_gemini.py "<script.txt>" "<out.wav>" [voice] [--style "<how to say it>"] [--speed 1.15]

- The key is read from D:\\KarimStudio\\1.key.txt (never printed, never copied into the project).
- Only the script text is sent: the lite model reads any style instruction out loud, and it refuses system instructions.
- --style (Karim 2 Dec: "slow, like a robot, no energy"): a delivery note sent as a system instruction (put before the
  text, every model read it out loud, 2 Dec); the lite model is skipped then. Check the result with Whisper: the note
  must not be spoken. Energy also comes from the text itself: "!" and short sentences, no "…". --speed: ffmpeg atempo after the call (pitch kept), e.g. 1.15.
- Free tier = 10 requests per day per model (resets ~09:00 Tunisia): the models are tried in order until one answers.
- Then: npx tsx scripts/voice2video.ts "<out.wav>"  ->  import  ->  Layout "Style 3 · Voice only".
"""
import base64, json, sys, urllib.error, urllib.request

KEY_FILE = r"D:\KarimStudio\1.key.txt"
MODELS = ["gemini-3.8-flash-tts", "gemini-3.1-flash-tts-preview", "gemini-2.5-pro-preview-tts",
          "gemini-2.5-flash-preview-tts", "gemini-3.8-flash-lite-tts"]

def opt(name, default=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default

def main():
    pos = [a for i, a in enumerate(sys.argv[1:], 1) if not a.startswith("--") and sys.argv[i - 1] not in ("--style", "--speed")]
    src, out = pos[0], pos[1]
    voice = pos[2] if len(pos) > 2 else "Charon"
    style, speed = opt("--style"), float(opt("--speed", "1"))
    key = open(KEY_FILE, encoding="utf8").read().strip()
    text = open(src, encoding="utf8").read().strip()
    for model in MODELS:
        if style and "lite" in model:
            continue
        body = {"contents": [{"parts": [{"text": text}]}],
                **({"systemInstruction": {"parts": [{"text": style}]}} if style else {}),
                "generationConfig": {"responseModalities": ["AUDIO"],
                                     "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}}
        req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                                     data=json.dumps(body).encode(),
                                     headers={"x-goog-api-key": key, "Content-Type": "application/json"})
        try:
            data = json.load(urllib.request.urlopen(req, timeout=600))
        except urllib.error.HTTPError as e:
            msg = e.read().decode()[:160].replace(key, "***").replace("\n", " ")
            print(f"{model}: HTTP {e.code} {msg}")
            continue
        except Exception as e:  # timeout on a slow connection: try the next model
            print(f"{model}: {type(e).__name__}")
            continue
        part = data["candidates"][0]["content"]["parts"][0]["inlineData"]
        raw = base64.b64decode(part["data"])
        if raw[:4] != b"RIFF":  # raw 24 kHz 16-bit mono PCM: wrap it
            import wave
            with wave.open(out, "wb") as w:
                w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(raw)
        else:
            open(out, "wb").write(raw)
        if speed != 1:
            import os, shutil, subprocess
            ff = os.path.join(os.path.dirname(__file__), "..", "node_modules", "ffmpeg-static", "ffmpeg.exe")
            tmp = out + ".slow.wav"; shutil.move(out, tmp)
            subprocess.run([ff, "-y", "-v", "error", "-i", tmp, "-filter:a", f"atempo={speed}", out], check=True); os.remove(tmp)
        print(f"OK {model} voice={voice} style={'yes' if style else 'no'} speed={speed} -> {out}")
        return
    print("No model answered (free quota resets ~09:00 Tunisia).")
    sys.exit(1)

if __name__ == "__main__":
    main()
