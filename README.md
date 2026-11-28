# Video editor: Claude Code + Remotion

Turn phone footage into edited, upload-ready Reels by talking to Claude. You film yourself; Claude cuts the takes,
adds word-timed captions, zooms, cards, 17 talking-head effects and sound design in code (Remotion), then masters a
1080×1920 MP4 at −14 LUFS. You give notes in plain English, and Claude renders the next draft.

## Install (macOS, one command)

```bash
curl -fsSLO https://github.com/seanhcheong/video-editor/releases/latest/download/install-editor.sh && bash install-editor.sh
```

It lists everything it will install and asks before starting. It takes 10–20 minutes and about 6 GB, and installs
the editor to `~/Desktop/editor`. Then:

```bash
cd ~/Desktop/editor && claude      # sign in to Claude Code once
npm run ui                         # Edit Studio → http://localhost:4321
```

You need a Mac (Apple Silicon recommended) and a Claude account (Pro, Max or API).

## Guides

- **[SETUP.md](SETUP.md)**: what gets installed, what each part does, manual install, troubleshooting
- **[USAGE.md](USAGE.md)**: your first Reel, giving notes, Edit Studio, all 17 effects, making the style your own

## How it works

```
phone file → prep (ingest + transcribe + find silences) → plan (you OK it) → Claude writes the edit
           → stills check → render + master → your notes → next draft
```

The look is a neutral placeholder. Set your own in `src/style/tokens.ts`, or have Claude copy a reference Reel's
style into a card in `styles/`.

## Credits and licences

- [Remotion](https://www.remotion.dev): free for individuals and small companies. Larger companies need a
  [company licence](https://www.remotion.dev/license).
- Installed at setup from their own repos: [earshot](https://github.com/Leonxlnx/earshot) (sound) and
  [lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar) (mastering, techniques).
- Talking-head effects ported from [claude-video-effects](https://github.com/jasonc00person/claude-video-effects) (MIT).
- Claude skills in `.claude/skills/` come from [remotion-dev/skills](https://github.com/remotion-dev/skills) and
  [anthropics/skills](https://github.com/anthropics/skills), under their own licences.
- Transcription: [faster-whisper](https://github.com/SYSTRAN/faster-whisper). Cutout: [MediaPipe](https://github.com/google-ai-edge/mediapipe).
