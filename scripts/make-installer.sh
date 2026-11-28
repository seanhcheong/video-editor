#!/usr/bin/env bash
# Build ONE file that installs the whole editor (style-free) on another Mac.
#   bash scripts/make-installer.sh            -> ~/Desktop/install-editor.sh
# On the other Mac:  bash install-editor.sh   (installs to ~/Desktop/editor; pass a path to change it)
set -euo pipefail
SRC="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${1:-$HOME/Desktop/install-editor.sh}"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
bash "$SRC/scripts/export-clean.sh" "$TMP/editor" >/dev/null
tar -czf "$TMP/editor.tgz" -C "$TMP" editor
cat > "$OUT" <<'STUB'
#!/usr/bin/env bash
# Video editor installer: Claude Code + Remotion. Run:  bash install-editor.sh [install-dir]
set -euo pipefail
DEST="${1:-$HOME/Desktop/editor}"
[ "${1:-}" = "--extract-only" ] && { DEST="$2"; EXTRACT_ONLY=1; }
[ -e "$DEST" ] && { echo "$DEST already exists. Remove it or pass another folder: bash $0 ~/somewhere/editor" >&2; exit 1; }
cat <<LIST

  VIDEO EDITOR INSTALLER  (Claude Code + Remotion)
  Installs to: $DEST          Time: 10-20 min          Disk: about 6 GB

  WHAT GETS INSTALLED, AND WHAT EACH PART IS RESPONSIBLE FOR

  System tools (via Homebrew)
    Homebrew          installs everything below (only if missing; asks for your password once)
    Node.js 22        runs Remotion, the editor scripts and Edit Studio
    Python 3.12 + uv  runs the transcription, cutout and sound tools in their own sandboxes
    ffmpeg            converts phone video to clean 30 fps SDR and measures/fixes loudness
    yt-dlp            downloads a reference Reel from a link so its style can be studied
    git               downloads the two open-source tools (lemo-opuscar, earshot)
    Google Chrome     draws every frame of the video during render (only if missing)
    Claude Code       the editor itself: plans the cut, writes the edit, renders (only if missing)

  Inside the editor folder
    Remotion + React  the video is written as code; Remotion turns it into an MP4
    faster-whisper    transcribes your voice with a time for every word (captions land on the word)
    mediapipe/opencv  cuts you out of the footage so cards can sit behind your head
    lemo-opuscar      final mastering: loudness to -14 LUFS, true-peak limit, upload-ready MP4
    earshot           makes the sound effects (whooshes, pops) and listens to drafts to check the mix
    Claude skills     Remotion know-how, design rules, earshot instructions for Claude

  Only Homebrew packages and one PATH line in ~/.zprofile are changed outside the editor folder.

LIST
if [ -z "${EXTRACT_ONLY:-}" ] && [ -t 0 ]; then
  read -r -p "Continue? [Y/n] " ok; case "$ok" in [nN]*) echo "Cancelled."; exit 0;; esac
fi
echo "Installing the editor to $DEST"
if [ -z "${EXTRACT_ONLY:-}" ] && ! command -v brew >/dev/null 2>&1; then
  echo "Installing Homebrew (asks for your Mac password once)..."
  /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
  for b in /opt/homebrew/bin/brew /usr/local/bin/brew; do [ -x "$b" ] && eval "$("$b" shellenv)"; done
  grep -q "brew shellenv" ~/.zprofile 2>/dev/null || echo "eval \"\$($(command -v brew) shellenv)\"" >> ~/.zprofile
fi
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
sed '1,/^__PAYLOAD__$/d' "$0" | base64 -D | tar -xzf - -C "$TMP"
mkdir -p "$(dirname "$DEST")"; mv "$TMP/editor" "$DEST"
[ -n "${EXTRACT_ONLY:-}" ] && { echo "Extracted to $DEST"; exit 0; }
cd "$DEST" && bash scripts/setup.sh
echo; echo "All set. Open a NEW terminal, then:  cd \"$DEST\" && claude    (sign in once)"
echo "Edit Studio:  cd \"$DEST\" && npm run ui   ->  http://localhost:4321"
echo "How to use it: open $DEST/USAGE.md"
exit 0
__PAYLOAD__
STUB
base64 < "$TMP/editor.tgz" >> "$OUT"
chmod +x "$OUT"
echo "Installer: $OUT ($(du -h "$OUT" | cut -f1)). Send it; on the other Mac run:  bash install-editor.sh"
