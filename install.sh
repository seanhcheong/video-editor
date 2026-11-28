#!/usr/bin/env bash
# One-line install:
#   curl -fsSL https://raw.githubusercontent.com/seanhcheong/video-editor/main/install.sh | bash
# Optional: add sound effects with  ... | bash -s -- --sound
set -euo pipefail
DEST="${EDITOR_DIR:-$HOME/video-editor}"
cat <<LIST

  VIDEO EDITOR: Claude Code + Remotion          installs to $DEST (10-15 min)

  Homebrew        installs the tools below (only if missing; asks for your Mac password)
  Node.js 22      runs Remotion and the editor scripts
  Python 3.12/uv  runs Whisper in its own sandbox
  ffmpeg          converts phone video, masters loudness
  yt-dlp          downloads reference videos from links
  Google Chrome   renders video frames (only if missing)
  Claude Code     your editor: you talk, it edits (only if missing)
  Remotion        the video-in-code engine (inside the folder)
  faster-whisper  word-timed transcripts (inside the folder)
LIST
[ "${1:-}" = "--sound" ] && echo "  earshot         AI sound effects (inside the folder, about 3 GB)"
echo
if [ -r /dev/tty ]; then
  read -r -p "Continue? [Y/n] " ok < /dev/tty || ok=y
  case "$ok" in [nN]*) echo "Cancelled."; exit 0;; esac
fi
if ! command -v brew >/dev/null 2>&1; then
  /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)" < /dev/tty
  for b in /opt/homebrew/bin/brew /usr/local/bin/brew; do [ -x "$b" ] && eval "$("$b" shellenv)"; done
  grep -q "brew shellenv" ~/.zprofile 2>/dev/null || echo "eval \"\$($(command -v brew) shellenv)\"" >> ~/.zprofile
fi
command -v git >/dev/null 2>&1 || brew install git
if [ -d "$DEST/.git" ]; then git -C "$DEST" pull -q; else git clone -q https://github.com/seanhcheong/video-editor "$DEST"; fi
bash "$DEST/scripts/setup.sh" "${1:-}"
echo
echo "Done. Open a new terminal and run:  cd $DEST && claude"
echo "Then say: \"New video: ~/Downloads/<your clip>.mov, it's about ...\""
echo "Guide: $DEST/GUIDE.md"
