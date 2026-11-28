# Video editor: Claude Code + Remotion

A bare starting point for editing your phone videos by talking to Claude. You film; Claude cuts the takes, adds
word-timed captions and renders an upload-ready vertical video. Everything else (your look, your effects, your
rules) is yours to build, one note at a time.

## Install (macOS)

Open [Claude Code](https://claude.com/claude-code) anywhere and paste:

```
Install the video editor from https://github.com/seanhcheong/video-editor: clone it to ~/video-editor and follow the INSTALL.md inside it.
```

Claude shows what it will install, asks first, and sets everything up (10–15 min). You need a Mac and a Claude
account (Pro, Max or API).

<details><summary>Prefer a terminal command?</summary>

```bash
curl -fsSL https://raw.githubusercontent.com/seanhcheong/video-editor/main/install.sh | bash
```
Add `-s -- --sound` after `bash` for AI sound effects ([earshot](https://github.com/Leonxlnx/earshot)).
</details>

## Start

```bash
cd ~/video-editor && claude
```

> New video: ~/Downloads/IMG_1234.MOV. It's a 30-second tip about ___.

Claude preps the clip, proposes a plan, waits for your OK, edits, and gives you `videos/<slug>/drafts/final.mp4`.
Reply with notes ("0:04 cut the um", "make 'free' pop") and it renders the next draft.

**Read [GUIDE.md](GUIDE.md)** for what's in the box and how to grow it into your own editor.

## What's inside

```
INSTALL.md           setup steps Claude follows when you paste the install prompt
AGENTS.md            how Claude works as your editor (workflow, cuts, checks)
STYLE.md             your style, nearly empty: fill it in as you go
styles/TEMPLATE.md   a card for copying a look from a reference video
src/style/           tokens.ts (colours, font, caption size) + Captions
templates/Video.tsx  the starter edit: cuts + captions
scripts/             prep (ingest + transcribe + silences), finish (render + master), setup
videos/              one folder per video (footage stays out of git)
```

## Credits

[Remotion](https://www.remotion.dev) (free for individuals and small companies, larger companies need a
[licence](https://www.remotion.dev/license)) · [faster-whisper](https://github.com/SYSTRAN/faster-whisper) ·
Remotion skill from [remotion-dev/skills](https://github.com/remotion-dev/skills).
