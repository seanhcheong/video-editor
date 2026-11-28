# Video editor

Edit your phone videos by talking to [Claude Code](https://claude.com/claude-code). You film; Claude cuts the
takes, adds word-timed captions and renders an upload-ready vertical video. Your look, effects and rules are
yours to build, one note at a time.

## Install (macOS)

Paste this into Claude Code:

```
Clone https://github.com/seanhcheong/video-editor to ~/video-editor and follow the Setup section in its CLAUDE.md.
```

## What gets installed

| Tool | What it does |
|---|---|
| [Claude Code](https://claude.com/claude-code) | the editor: plans the cut, writes the edit, renders (you already have it) |
| [Remotion](https://www.remotion.dev) | turns the edit, written as React code, into an MP4 |
| [faster-whisper](https://github.com/SYSTRAN/faster-whisper) | transcribes your voice with a time for every word, so captions and cuts land on words |
| [ffmpeg](https://ffmpeg.org) | converts phone video (HDR, rotation) to clean 30 fps, sets loudness to −14 LUFS |
| [yt-dlp](https://github.com/yt-dlp/yt-dlp) | downloads a reference video from a link so Claude can study its style |
| [Node.js](https://nodejs.org) 22 | runs Remotion and the editor scripts |
| [Python](https://www.python.org) 3.12 + [uv](https://github.com/astral-sh/uv) | runs Whisper in its own sandbox |
| [Google Chrome](https://www.google.com/chrome) | Remotion draws each frame in it (only if missing) |
| [Homebrew](https://brew.sh) | installs the system tools above (only if missing) |
| [earshot](https://github.com/Leonxlnx/earshot) | *optional:* AI sound effects (about 3 GB) |

Remotion and Whisper install inside the `~/video-editor` folder; the rest via Homebrew.

## Use

```bash
cd ~/video-editor && claude
```

> New video: ~/Downloads/IMG_1234.MOV. It's a 30-second tip about ___.

Claude preps the clip, proposes a plan, waits for your OK, then gives you `videos/<slug>/drafts/final.mp4`.
Reply with notes ("0:04 cut the um", "make 'free' the accent word") for the next draft.

**Make it yours:** tell Claude your colours and font, rules ("never cover my face, add that to STYLE.md"),
effects to build ("a zoom on emphasised words, make it a component"), or a look to copy ("study this style: <link>").
It all stays in the project, so every video starts where the last left off.

## Files

```
CLAUDE.md            how Claude works as your editor
STYLE.md             your style, empty until you fill it
src/style/           tokens.ts (colours, font, sizes) + Captions
templates/Video.tsx  starter edit: cuts + captions
scripts/             prep, transcribe, finish (render + loudness), setup
videos/              one folder per video
```

Remotion is free for individuals and small teams; larger companies need a [licence](https://www.remotion.dev/license).
