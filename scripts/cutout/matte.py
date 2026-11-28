"""Cut the person out of a talking-head clip, frame by frame, so graphics can sit BEHIND them.

    tools/cutout-venv/bin/python scripts/cutout/matte.py <video> <start_s> <end_s> <out_dir> [png|webp]

Writes <out_dir>/<frame>.png (or .webp: ~10x smaller, use it for new work) (RGBA, the source frame with the person opaque and the rest transparent),
named by the source frame number at the source fps, so a composition picks frame round(sourceTime * fps).
Uses MediaPipe selfie segmentation (local, small); the mask is smoothed over time and feathered so edges
don't boil.

Also writes <out_dir>/heads.json: {frame: [centre x, centre y, top of hair, head height]} in source pixels, measured
from the mask (the head-measure idea from jasonc00person/claude-video-effects, MIT): the top band of the person gives
the head's width and centre, a head is ~1.3x as tall as wide. Merged with any heads.json already there.
"""

import json
import os
import subprocess
import sys

import cv2
import mediapipe as mp
import numpy as np


def probe(path):
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height,r_frame_rate",
        "-of", "json", path,
    ])
    s = json.loads(out)["streams"][0]
    num, den = s["r_frame_rate"].split("/")
    return s["width"], s["height"], float(num) / float(den)


def head_of(a):
    m = a > 0.5
    rows = np.where(m.any(axis=1))[0]
    if not len(rows):
        return None
    h, w = a.shape
    top = int(rows[0])
    band = m[top: top + max(3, int(h * 0.09))]
    cnt = band.sum(axis=1)
    ys, xs = np.nonzero(band)
    hw = int(cnt.max())
    hh = hw * 1.3
    return [round(float(xs.mean())), round(top + 0.55 * hh), top, round(hh)]


def main():
    src, start, end, out = sys.argv[1], float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
    ext = sys.argv[5] if len(sys.argv) > 5 else "png"
    hpath = os.path.join(out, "heads.json")
    heads = json.load(open(hpath)) if os.path.exists(hpath) else {}
    os.makedirs(out, exist_ok=True)
    w, h, fps = probe(src)
    first = round(start * fps)
    proc = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-ss", f"{first / fps:.6f}", "-i", src, "-t", f"{end - start:.6f}",
         "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
        stdout=subprocess.PIPE,
    )
    seg = mp.solutions.selfie_segmentation.SelfieSegmentation(model_selection=0)
    prev = None
    n = 0
    while True:
        buf = proc.stdout.read(w * h * 3)
        if len(buf) < w * h * 3:
            break
        rgb = np.frombuffer(buf, np.uint8).reshape(h, w, 3)
        m = seg.process(rgb).segmentation_mask.astype(np.float32)
        prev = m if prev is None else 0.55 * m + 0.45 * prev  # temporal smoothing against boil
        a = np.clip((prev - 0.35) / 0.3, 0, 1)  # firm core, soft edge
        a = cv2.GaussianBlur(a, (0, 0), 2.0)
        rgba = np.dstack([rgb, (a * 255).astype(np.uint8)])
        params = [cv2.IMWRITE_WEBP_QUALITY, 92] if ext == "webp" else []
        cv2.imwrite(os.path.join(out, f"{first + n}.{ext}"), cv2.cvtColor(rgba, cv2.COLOR_RGBA2BGRA), params)
        heads[str(first + n)] = head_of(a)
        n += 1
    proc.wait()
    json.dump(heads, open(hpath, "w"))
    print(f"{n} frames -> {out} (frames {first}..{first + n - 1} at {fps:g} fps)")


if __name__ == "__main__":
    main()
