#!/usr/bin/env bash
# One-time setup on a new Mac. Run from the editor folder:  bash scripts/setup.sh
# Safe to re-run: it skips what is already there.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(pwd)"
say() { printf '\n\033[1m== %s\033[0m\n' "$*"; }
need() { command -v "$1" >/dev/null 2>&1; }

say "System tools (Homebrew)"
need brew || { echo "Install Homebrew first: https://brew.sh"; exit 1; }
for f in node@22 python@3.12 uv ffmpeg yt-dlp git; do
  brew list --formula "$f" >/dev/null 2>&1 || brew install "$f"
done
# ingest.mjs needs ffmpeg's zscale filter (HDR phone footage). Plain ffmpeg may lack it.
ffmpeg -hide_banner -filters 2>/dev/null | grep -q zscale || {
  echo "ffmpeg has no zscale; installing ffmpeg-full"; brew install ffmpeg-full
  FF="$(brew --prefix)/opt/ffmpeg-full/bin"; export PATH="$FF:$PATH"
  grep -q ffmpeg-full ~/.zprofile 2>/dev/null || echo "export PATH=\"$FF:\$PATH\"" >> ~/.zprofile; }
[ -d "/Applications/Google Chrome.app" ] || brew install --cask google-chrome
need claude || curl -fsSL https://claude.ai/install.sh | bash

say "Node packages"
npm ci

say "Whisper (transcription)"
[ -x tools/whisper-venv/bin/python ] || uv venv -p 3.12 tools/whisper-venv
uv pip install -p tools/whisper-venv/bin/python faster-whisper==1.2.1
mkdir -p tools/whisper-models   # the 'small' model downloads here on the first transcribe (~460 MB)

say "Matte (cut the person out of the footage)"
[ -x tools/matte-venv/bin/python ] || uv venv -p 3.12 tools/matte-venv
uv pip install -p tools/matte-venv/bin/python mediapipe==0.10.21 opencv-contrib-python==4.11.0.86 numpy==1.26.4 scipy
[ -f tools/matte/matte.py ] || echo "WARNING: tools/matte/*.py missing; copy them from the original machine."

say "lemo-opuscar (mastering mux.sh, sound helpers)"
[ -d tools/lemo-opuscar ] || git clone https://github.com/lemomo-ai/lemo-opuscar.git tools/lemo-opuscar
[ -x tools/lemo-opuscar/.venv/bin/python ] || uv venv -p 3.12 tools/lemo-opuscar/.venv
uv pip install -p tools/lemo-opuscar/.venv/bin/python -r tools/lemo-opuscar/requirements.txt

say "earshot (sound effects MCP server)"
[ -d tools/earshot ] || git clone https://github.com/Leonxlnx/earshot tools/earshot
[ -x tools/earshot/.venv/bin/python ] || uv venv -p 3.12 tools/earshot/.venv
uv pip install -p tools/earshot/.venv/bin/python -e "tools/earshot[mcp,listen]"
cat > .mcp.json <<JSON
{
  "mcpServers": {
    "earshot": {
      "type": "stdio",
      "command": "$ROOT/tools/earshot/.venv/bin/python",
      "args": ["-m", "earshot", "mcp"],
      "env": { "EARSHOT_THREADS": "3" }
    }
  }
}
JSON
mkdir -p .claude
[ -f .claude/settings.local.json ] || echo '{ "enabledMcpjsonServers": ["earshot"] }' > .claude/settings.local.json
[ -d .claude/skills/earshot ] || { [ -d tools/earshot/skills/earshot ] && cp -R tools/earshot/skills/earshot .claude/skills/; } || true

say "Check"
node -v; ffmpeg -version | head -1; yt-dlp --version; claude --version || true
npx tsc --noEmit && echo "TypeScript OK"
tools/earshot/.venv/bin/earshot doctor || true
echo; echo "Done. Next: claude login (if not signed in), then: npm run ui  ->  http://localhost:4321"
