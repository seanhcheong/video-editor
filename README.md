# Video editor

Edit your phone videos by talking to [Claude Code](https://claude.com/claude-code). You film; Claude cuts the
takes, adds word-timed captions and renders an upload-ready vertical video. Your look, effects and rules are
yours to build, one note at a time.

## Install (macOS)

Paste this into Claude Code:

```
Clone https://github.com/seanhcheong/video-editor to ~/video-editor and follow the Setup section in its CLAUDE.md.
```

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

Built on [Remotion](https://www.remotion.dev) (free for individuals and small teams; larger companies need a
[licence](https://www.remotion.dev/license)) and [faster-whisper](https://github.com/SYSTRAN/faster-whisper).
