#!/usr/bin/env bash
# Installs everything the editor needs on a Mac. Safe to re-run.
#   bash scripts/setup.sh           core: Node, Python, ffmpeg, yt-dlp, Chrome, Claude Code, Remotion, Whisper
#   bash scripts/setup.sh --cutout  also the person cutout (needed by effects that go behind you, ~400 MB)
#   bash scripts/setup.sh --sound   also earshot (AI sound effects, about 3 GB with its models)
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
say() { printf '\n\033[1m== %s\033[0m\n' "$*"; }
has() { command -v "$1" >/dev/null 2>&1; }

say "System tools"
has brew || { echo "Homebrew is required: https://brew.sh"; exit 1; }
for f in node@22 python@3.12 uv ffmpeg yt-dlp git; do brew list --formula "$f" >/dev/null 2>&1 || brew install "$f"; done
has node || export PATH="$(brew --prefix)/opt/node@22/bin:$PATH"
[ -d "/Applications/Google Chrome.app" ] || brew install --cask google-chrome

say "Remotion (npm)"
npm ci

say "Whisper (transcription)"
[ -x tools/whisper-venv/bin/python ] || uv venv -q -p 3.12 tools/whisper-venv
uv pip install -q -p tools/whisper-venv/bin/python faster-whisper==1.2.1
mkdir -p tools/whisper-models   # the model (~460 MB) downloads here on the first transcribe

if [[ " $* " == *" --cutout "* ]]; then
  say "Cutout (MediaPipe, optional)"
  [ -x tools/cutout-venv/bin/python ] || uv venv -q -p 3.12 tools/cutout-venv
  uv pip install -q -p tools/cutout-venv/bin/python mediapipe==0.10.21 opencv-contrib-python==4.11.0.86 numpy==1.26.4 scipy
fi

if [[ " $* " == *" --sound "* ]]; then
  say "earshot (sound effects, optional)"
  [ -d tools/earshot ] || git clone -q https://github.com/Leonxlnx/earshot tools/earshot
  [ -x tools/earshot/.venv/bin/python ] || uv venv -q -p 3.12 tools/earshot/.venv
  uv pip install -q -p tools/earshot/.venv/bin/python -e "tools/earshot[mcp,listen]"
  cat > .mcp.json <<JSON
{ "mcpServers": { "earshot": { "type": "stdio", "command": "$ROOT/tools/earshot/.venv/bin/python", "args": ["-m", "earshot", "mcp"] } } }
JSON
  mkdir -p .claude
  [ -f .claude/settings.local.json ] || echo '{ "enabledMcpjsonServers": ["earshot"] }' > .claude/settings.local.json
fi

say "Check"
node -v && ffmpeg -version | head -1 && npm run -s check && echo "Ready."
