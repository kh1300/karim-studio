"""Word-level transcript with faster-whisper. Prints JSON: [{i, text, start, end}] in source seconds.

usage: python transcribe.py <audio> [model] [language] [out.json] [hints.json]
hints.json: {"prompt": "...", "hotwords": "..."} built from Karim's keywords + learned darija fixes.
"""
import json
import sys

from faster_whisper import WhisperModel


def main():
    audio = sys.argv[1]
    model_name = sys.argv[2] if len(sys.argv) > 2 else "large-v3"
    language = sys.argv[3] if len(sys.argv) > 3 else "ar"
    try:
        import ctranslate2
        device = "cuda" if ctranslate2.get_cuda_device_count() > 0 else "cpu"
    except Exception:
        device = "cpu"
    model = None
    # large-v3 needs ~3 GB of free RAM; fall back to smaller models on PCs that don't have it
    for name in dict.fromkeys([model_name, "medium", "small"]):
        try:
            model = WhisperModel(name, device=device, compute_type="float16" if device == "cuda" else "int8")
            if name != model_name:
                print(json.dumps({"fallback": name}), file=sys.stderr, flush=True)
            break
        except (RuntimeError, MemoryError) as e:
            print(json.dumps({"failed": name, "error": str(e)[:200]}), file=sys.stderr, flush=True)
    if model is None:
        raise SystemExit("Not enough memory for any Whisper model. Close other apps and try again.")
    hints = {"prompt": "تونسي، دارجة، site web، business، clients، Sousse، Instagram، Google Maps، QR code.", "hotwords": None}
    if len(sys.argv) > 5:
        with open(sys.argv[5], encoding="utf-8") as f:
            hints.update({k: v for k, v in json.load(f).items() if v})
    segments, _ = model.transcribe(
        audio, language=language or None, word_timestamps=True, vad_filter=True,
        initial_prompt=hints["prompt"], hotwords=hints["hotwords"],
    )
    words = []
    for seg in segments:
        for w in seg.words or []:
            t = w.word.strip()
            if t:
                words.append({"i": len(words), "text": t, "start": round(w.start, 3), "end": round(w.end, 3)})
        print(json.dumps({"progress": round(seg.end, 2)}), file=sys.stderr, flush=True)
    data = json.dumps(words, ensure_ascii=False)
    if len(sys.argv) > 4:                       # write straight to a UTF-8 file (Windows consoles can't print Arabic)
        with open(sys.argv[4], "w", encoding="utf-8") as f:
            f.write(data)
    else:
        sys.stdout.buffer.write(data.encode("utf-8"))


if __name__ == "__main__":
    main()
