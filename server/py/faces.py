"""Face centre over time (OpenCV, offline). Prints JSON: [{t, x, y, w}] with x/y/w normalised 0..1.

usage: python faces.py <video> [samples_per_second]
"""
import json
import sys

import cv2


def main():
    path = sys.argv[1]
    rate = float(sys.argv[2]) if len(sys.argv) > 2 else 2.0
    cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    step = max(1, int(round(fps / rate)))
    out = []
    for f in range(0, total, step):
        cap.set(cv2.CAP_PROP_POS_FRAMES, f)
        ok, frame = cap.read()
        if not ok:
            break
        h, w = frame.shape[:2]
        scale = 480 / max(h, w)
        small = cv2.resize(frame, (int(w * scale), int(h * scale)))
        gray = cv2.equalizeHist(cv2.cvtColor(small, cv2.COLOR_BGR2GRAY))
        faces = cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=6, minSize=(30, 30))
        if len(faces):
            x, y, fw, fh = max(faces, key=lambda r: r[2] * r[3])          # biggest face = the speaker
            sh, sw = gray.shape
            out.append({"t": round(f / fps, 3), "x": round((x + fw / 2) / sw, 4),
                        "y": round((y + fh / 2) / sh, 4), "w": round(fw / sw, 4)})
    sys.stdout.write(json.dumps(out))


if __name__ == "__main__":
    main()
