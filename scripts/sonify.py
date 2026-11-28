# Sonified marks: one short pitched note per value (pitch = value), made with lemo-opuscar's sound engine
# (tools/lemo-opuscar/core/audio/sfx.py). Ordinary values snap to a pentatonic scale, an outlier floats free
# and rings brighter (FM index rises with the value: wood -> metal). Also writes a soft "hiss" for a line
# drawing across and a "pin" click for a pinned note.
#
# tools/lemo-opuscar/.venv/bin/python -I scripts/sonify.py <out_dir> <prefix> <v1> <v2> ...
#   -> <out_dir>/<prefix>-0.wav ... <prefix>-N.wav, <out_dir>/hiss.wav, <out_dir>/pin.wav
# Technique: TECHNIQUES.md "Sonified bars".
import os, sys
import numpy as np, soundfile as sf

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "tools", "lemo-opuscar", "core", "audio"))
import sfx
from sfx import SR, t_, env_exp, lp, bp, noise, norm

out, prefix, vals = sys.argv[1], sys.argv[2], [float(v) for v in sys.argv[3:]]
os.makedirs(out, exist_ok=True)
ref = sum(vals) / len(vals)
PENTA = [0, 2, 4, 7, 9]

def pitch(value):
    st = 24 * value / max(ref * 3.2, 1e-6)
    if value <= ref * 1.5:
        o, r = divmod(round(st), 12)
        st = o * 12 + min(PENTA, key=lambda p: abs(p - r))
    return 220 * 2 ** (st / 12)

def plonk(f, value, d=0.18):
    tt = t_(d)
    mod = np.sin(2 * np.pi * f * 2 * tt) * (0.6 + 3.5 * value) * env_exp(d, 0.03)
    x = np.sin(2 * np.pi * f * tt + mod) * env_exp(d, 0.035 + 0.05 * value)
    x[:48] *= np.linspace(0, 1, 48)
    return lp(x, 2500 + 4000 * value)

w = lambda name, x: sf.write(os.path.join(out, name), np.stack([x, x], 1) * 0.9, SR, subtype="PCM_24")
for i, v in enumerate(vals):
    w(f"{prefix}-{i}.wav", norm(plonk(pitch(v), min(v / max(vals), 1))))
d = 0.4
w("hiss.wav", norm(bp(noise(d), 2500, 7000) * np.sin(np.pi * t_(d) / d) ** 1.5) * 0.6)
w("pin.wav", norm(sfx.click(1.3, 1.0)))  # never "tick.wav": that name is a stock effect
print(f"wrote {len(vals)} notes + hiss + tick to {out}")
