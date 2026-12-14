"""Compare speech-to-text setups on one clip against the correct darija text (word error rate, lower = better).

usage: python asr_bench.py <audio.wav> <reference.txt> <config.json>
config.json: [{"name": "...", "model": "medium", "prompt": "...", "hotwords": "..."}]
Prints one JSON line per setup: {"name", "wer", "seconds", "text"}.
"""
import json
import re
import sys
import time

from faster_whisper import WhisperModel

PUNCT = re.compile(r"[\s،؛؟.,!?:;\"'«»()…\-]+")


def toks(t):
    return [w for w in PUNCT.split(t.lower()) if w]


def wer(ref, hyp):
    r, h = toks(ref), toks(hyp)
    d = list(range(len(h) + 1))
    for i in range(1, len(r) + 1):
        prev, d[0] = d[0], i
        for j in range(1, len(h) + 1):
            cur = d[j]
            d[j] = min(d[j] + 1, d[j - 1] + 1, prev + (r[i - 1] != h[j - 1]))
            prev = cur
    return d[len(h)] / max(1, len(r))


def main():
    audio, ref_file, cfg_file = sys.argv[1:4]
    ref = open(ref_file, encoding="utf-8").read()
    models = {}
    for c in json.load(open(cfg_file, encoding="utf-8")):
        name = c.get("model", "medium")
        if name not in models:
            models.clear()                      # one model in RAM at a time (8 GB PC)
            models[name] = WhisperModel(name, device="cpu", compute_type="int8")
        t0 = time.time()
        segs, _ = models[name].transcribe(audio, language="ar", vad_filter=True,
                                          initial_prompt=c.get("prompt"), hotwords=c.get("hotwords"))
        text = " ".join(s.text.strip() for s in segs)
        out = {"name": c["name"], "wer": round(wer(ref, text), 3), "seconds": round(time.time() - t0, 1), "text": text}
        with open(cfg_file + ".out.jsonl", "a", encoding="utf-8") as f:
            f.write(json.dumps(out, ensure_ascii=False) + "\n")
        print(json.dumps({k: out[k] for k in ("name", "wer", "seconds")}), flush=True)


if __name__ == "__main__":
    main()
