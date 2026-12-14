import cv2, numpy as np, sys
src, out = sys.argv[1], sys.argv[2]
im = cv2.imread(src); H, W = im.shape[:2]
s = 720 / W; sm = cv2.resize(im, (720, int(H * s)))
h, w = sm.shape[:2]
gray = cv2.cvtColor(sm, cv2.COLOR_BGR2GRAY)
cas = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
f = max(cas.detectMultiScale(gray, 1.1, 6, minSize=(60, 60)), key=lambda r: r[2] * r[3])
fx, fy, fw, fh = f
mask = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
# sure background: outer border band
mask[:, :int(w * 0.03)] = cv2.GC_BGD; mask[:, -int(w * 0.03):] = cv2.GC_BGD; mask[:int(h * 0.02), :] = cv2.GC_BGD
# probable foreground: head + body cone below the face
x0, x1 = max(0, fx - int(fw * 0.12)), min(w, fx + fw + int(fw * 0.12))
mask[max(0, fy - int(fh * 0.32)):fy + fh, x0:x1] = cv2.GC_PR_FGD
for yy in range(fy + fh, h):
    k = (yy - fy - fh) / max(1, h - fy - fh)
    half = int(fw * (0.5 + 1.25 * min(1, k * 3.0)))
    cx = fx + fw // 2
    mask[yy, max(0, cx - half):min(w, cx + half)] = cv2.GC_PR_FGD
# sure background: beside the head, above the shoulders
yb = fy + int(fh * 1.15)
mask[:yb, :max(0, fx - int(fw * 0.55))] = cv2.GC_BGD
mask[:yb, min(w, fx + fw + int(fw * 0.55)):] = cv2.GC_BGD
mask[:max(0, fy - int(fh * 0.4)), :] = cv2.GC_BGD
# sure foreground: face core + chest core
mask[fy + fh // 5: fy + fh, fx + fw // 5: fx + fw - fw // 5] = cv2.GC_FGD
mask[fy + int(fh * 1.6):, fx + fw // 4: fx + fw - fw // 4] = cv2.GC_FGD
bgd = np.zeros((1, 65), np.float64); fgd = np.zeros((1, 65), np.float64)
cv2.grabCut(sm, mask, None, bgd, fgd, 6, cv2.GC_INIT_WITH_MASK)
m = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
# keep the biggest blob, fill holes, smooth
n, lab, st, _ = cv2.connectedComponentsWithStats(m)
if n > 1:
    big = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); m = np.where(lab == big, 255, 0).astype(np.uint8)
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
m = cv2.erode(m, np.ones((3, 3), np.uint8), iterations=1)
mbig = cv2.resize(m, (W, H), interpolation=cv2.INTER_LINEAR)
try:
    mbig = cv2.ximgproc.guidedFilter(im, mbig, 12, 1e-2 * 255 * 255)
except Exception as e:
    mbig = cv2.GaussianBlur(mbig, (0, 0), 3)
rgba = cv2.cvtColor(im, cv2.COLOR_BGR2BGRA); rgba[:, :, 3] = np.clip(mbig, 0, 255)
cv2.imwrite(out, rgba)
prev = rgba.copy(); bg = np.zeros_like(im); bg[:] = (36, 17, 10)
a = (rgba[:, :, 3:4] / 255.0); comp = (im * a + bg * (1 - a)).astype(np.uint8)
cv2.imwrite(out.replace('.png', '_check.jpg'), cv2.resize(comp, (540, int(H * 540 / W))))
print(out, (fx, fy, fw, fh))
