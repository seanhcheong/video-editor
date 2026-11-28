"""Transcribe videos/<slug>/footage/<name>.mp4 -> videos/<slug>/audio/transcript.json.

Run through `npm run transcribe -- <slug> [<name>] [--force]`.
Local faster-whisper on the CPU (model `small`, int8), word timestamps in the
file's own time. Never overwrites an existing transcript without --force,
because it may have been corrected by hand.
"""
import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODEL_DIR = ROOT / "tools" / "whisper-models"
SAMPLE_RATE = 16000


def main() -> int:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    force = "--force" in sys.argv[1:]
    if not args:
        print("usage: npm run transcribe -- <slug> [<name>] [--force]", file=sys.stderr)
        return 1
    slug = args[0]
    name = args[1] if len(args) > 1 else "source"

    video_dir = ROOT / "videos" / slug
    src = video_dir / "footage" / f"{name}.mp4"
    if not src.exists():
        print(f"no such file: {src} (ingest it first)", file=sys.stderr)
        return 1
    out_dir = video_dir / "audio"
    out = out_dir / ("transcript.json" if name == "source" else f"transcript-{name}.json")
    if out.exists() and not force:
        print(f"{out} already exists; not overwriting (pass --force to redo it)", file=sys.stderr)
        return 1

    # Names and products, one per line, so Whisper spells them right.
    prompt = None
    names_file = ROOT / "names.txt"
    if names_file.exists():
        names = [l.strip() for l in names_file.read_text().splitlines()
                 if l.strip() and not l.lstrip().startswith("#")]
        if names:
            prompt = ", ".join(names) + "."

    # Decode with ffmpeg ourselves: faster-whisper's own decoder fails on some machines.
    import numpy as np
    raw = subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", "-i", str(src), "-map", "0:a:0",
         "-ac", "1", "-ar", str(SAMPLE_RATE), "-f", "f32le", "-"],
        check=True, capture_output=True,
    ).stdout
    audio = np.frombuffer(raw, dtype=np.float32)
    if audio.size == 0:
        print("no audio in file", file=sys.stderr)
        return 1

    from faster_whisper import WhisperModel
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    model = WhisperModel("small", device="cpu", compute_type="int8",
                         download_root=str(MODEL_DIR),
                         cpu_threads=max(1, (os.cpu_count() or 4) - 1))
    segments, info = model.transcribe(
        audio,
        word_timestamps=True,
        condition_on_previous_text=False,
        initial_prompt=prompt,
    )

    seg_list, words = [], []
    for s in segments:
        seg_words = [{"word": w.word.strip(), "start": round(w.start, 3),
                      "end": round(w.end, 3), "probability": round(w.probability, 3)}
                     for w in (s.words or [])]
        words.extend(seg_words)
        seg_list.append({"start": round(s.start, 3), "end": round(s.end, 3),
                         "text": s.text.strip(), "words": seg_words})
        print(f"[{s.start:7.2f} -> {s.end:7.2f}] {s.text.strip()}")

    out_dir.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({
        "source": f"footage/{name}.mp4",
        "language": info.language,
        "duration": round(len(audio) / SAMPLE_RATE, 3),
        "model": "faster-whisper small int8",
        "segments": seg_list,
        "words": words,
    }, indent=2, ensure_ascii=False))
    print(f"wrote {out} ({len(words)} words)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
