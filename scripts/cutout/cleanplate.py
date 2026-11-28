"""Empty-room plate for Vertigo when there's no photo of the empty set.

    tools/cutout-venv/bin/python scripts/cutout/cleanplate.py <video> <first_frame> <last_frame> <matte_dir> <out.jpg>

Takes the first frame, cuts out everywhere the person is in ANY frame of the window (from the matte, grown a little),
and paints the hole with the room's own colours (OpenCV inpaint): the repo's no-photo fallback. A real photo of the
empty room from the same spot always looks better.
"""
import os, sys
import cv2
import numpy as np

src, a, b, mdir, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], sys.argv[5]
cap = cv2.VideoCapture(src)
cap.set(cv2.CAP_PROP_POS_FRAMES, a)
ok, frame = cap.read()
assert ok, "could not read frame"
mask = np.zeros(frame.shape[:2], np.uint8)
for n in range(a, b + 1):
    for ext in ("webp", "png"):
        p = os.path.join(mdir, f"{n}.{ext}")
        if os.path.exists(p):
            m = cv2.imread(p, cv2.IMREAD_UNCHANGED)
            mask = np.maximum(mask, (m[:, :, 3] > 40).astype(np.uint8) * 255)
            break
# stray hairs above the head are too thin for the matte: clear a band above the head top too (heads.json)
hp = os.path.join(mdir, "heads.json")
if os.path.exists(hp):
    import json
    rows = [r for k, r in json.load(open(hp)).items() if a <= int(k) <= b]
    if rows:
        cx = int(np.mean([r[0] for r in rows])); top = min(r[2] for r in rows); hh = max(r[3] for r in rows)
        cv2.rectangle(mask, (int(cx - 0.5 * hh), max(0, int(top - 0.35 * hh))), (int(cx + 0.5 * hh), top + 30), 255, -1)
mask = cv2.dilate(mask, np.ones((25, 25), np.uint8))
# inpaint at quarter size (a big hole), then blur the fill so it reads as soft wall, not smeared streaks
small = cv2.resize(frame, None, fx=0.25, fy=0.25, interpolation=cv2.INTER_AREA)
ms = cv2.resize(mask, (small.shape[1], small.shape[0]), interpolation=cv2.INTER_NEAREST)
fill = cv2.inpaint(small, ms, 12, cv2.INPAINT_TELEA)
fill = cv2.GaussianBlur(fill, (0, 0), 6)
fill = cv2.resize(fill, (frame.shape[1], frame.shape[0]), interpolation=cv2.INTER_CUBIC)
k = cv2.GaussianBlur(mask, (0, 0), 6).astype(np.float32)[:, :, None] / 255
plate = (frame * (1 - k) + fill * k).astype(np.uint8)
cv2.imwrite(out, plate, [cv2.IMWRITE_JPEG_QUALITY, 92])
print("plate ->", out)
