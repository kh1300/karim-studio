"""Biggest face in an image (OpenCV Haar, offline). Prints JSON {w, h, fx, fy, fw, fh} in pixels, or {} if none.

usage: python facebox.py <image>
Used by scripts/carousel.ts to auto-place a cover photo (same face size and position for every photo).
"""
import json
import sys

import cv2
import numpy as np


def main():
    path = sys.argv[1]
    data = np.fromfile(path, dtype=np.uint8)             # works with non-ASCII paths on Windows
    im = cv2.imdecode(data, cv2.IMREAD_UNCHANGED)
    if im is None:
        print("{}"); return
    if im.ndim == 3 and im.shape[2] == 4:                 # cut-out PNG: put it on grey so the face is visible
        a = im[:, :, 3:4] / 255.0
        im = (im[:, :, :3] * a + 128 * (1 - a)).astype(np.uint8)
    h, w = im.shape[:2]
    s = 900 / max(h, w)
    small = cv2.resize(im, (int(w * s), int(h * s)))
    gray = cv2.equalizeHist(cv2.cvtColor(small, cv2.COLOR_BGR2GRAY))
    faces = []
    for name in ("haarcascade_frontalface_default.xml", "haarcascade_frontalface_alt2.xml", "haarcascade_profileface.xml"):
        cas = cv2.CascadeClassifier(cv2.data.haarcascades + name)
        faces = cas.detectMultiScale(gray, 1.1, 5, minSize=(60, 60))
        if len(faces):
            break
    if not len(faces):
        print("{}"); return
    x, y, fw, fh = max(faces, key=lambda r: r[2] * r[3])
    print(json.dumps({"w": w, "h": h, "fx": int(x / s), "fy": int(y / s), "fw": int(fw / s), "fh": int(fh / s)}))


if __name__ == "__main__":
    main()
