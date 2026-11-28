#!/usr/bin/env bash
# Make a style-free copy of this editor for another person or machine.
#   bash scripts/export-clean.sh [dest]      (default ~/Desktop/editor-starter)
# Leaves out: videos, footage, renders, tools/ (rebuilt by setup.sh), node_modules,
# the personal style cards (opuscar, isobrain, stage), names.txt entries, local settings.
set -euo pipefail
SRC="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${1:-$HOME/Desktop/editor-starter}"
[ -e "$DEST" ] && { echo "$DEST already exists; pick another path or remove it." >&2; exit 1; }

rsync -a \
  --exclude node_modules --exclude 'tools/' --exclude 'videos/' --exclude out --exclude dist \
  --exclude .git --exclude '.studio*' --exclude references --exclude '.claude/settings.local.json' \
  --exclude '*.mp4' --exclude '*.mov' --exclude '*.wav' --exclude .DS_Store \
  --exclude 'styles/opuscar.md' --exclude 'styles/isobrain.md' --exclude 'styles/stage.md' \
  --exclude 'src/techniques/isobrain.tsx' \
  "$SRC/" "$DEST/"
cd "$DEST"

# Own scripts that live in the gitignored tools/ folder.
mkdir -p tools/matte videos
cp "$SRC"/tools/matte/*.py tools/matte/
touch videos/.gitkeep
: > names.txt

# isobrain pieces are personal.
sed -i '' '/isobrain/d' src/techniques/index.ts

# Personal presets out of STYLE.md (everything from the opuscar section on).
awk '/^## Preset: opuscar/{exit} {print}' STYLE.md > STYLE.tmp && mv STYLE.tmp STYLE.md

# AGENTS.md: point the build step at the neutral presets and the starter template.
python3 - <<'PY'
import re, pathlib
p = pathlib.Path("AGENTS.md"); t = p.read_text()
t = re.sub(r"3\. Build it in the \*\*opuscar.*?use `src/techniques/`\.",
  "3. Build it in the preset named in STYLE.md (`desk` unless I name another style card in `styles/`):\n"
  "   start from `templates/Video.tsx`, write this video's scenes, use `src/techniques/`.", t, flags=re.S)
t = t.replace("what changed for my rules (Geist only, white + one orange word, nothing over the face)",
              "what changed for my house rules in STYLE.md")
t = t.replace("with opuscar's `mux.sh`", "with lemo-opuscar's `mux.sh`")
p.write_text(t)
PY

# Edit Studio: list whatever style cards exist instead of the three personal ones.
sed -i '' 's|^const STYLES = \[.*\];|const STYLES = existsSync(path.join(ROOT, "styles")) ? readdirSync(path.join(ROOT, "styles")).filter((f) => f.endsWith(".md") \&\& f !== "TEMPLATE.md").map((f) => f.slice(0, -3)) : [];|' ui/server.mjs

# Empty composition list.
cat > src/Root.tsx <<'TSX'
import { CANVAS } from "./style";

// One <Composition> per video, its slug as the id, its component from
// videos/<slug>/edit/Video.tsx. Newest at the top. Example:
//   import { Video as MyReel, DURATION as MyReelDuration } from "../videos/2026-01-01-my-reel/edit/Video";
//   <Composition id="2026-01-01-my-reel" component={MyReel} durationInFrames={MyReelDuration}
//     fps={CANVAS.fps} width={CANVAS.width} height={CANVAS.height} />
export const RemotionRoot: React.FC = () => {
  void CANVAS;
  return <></>;
};
TSX

# Neutral accent instead of the personal orange, and a neutral STYLE.md intro.
grep -rl "FF5A1F" STYLE.md src ui 2>/dev/null | xargs sed -i '' 's/#FF5A1F/#3B82F6/g; s/accent orange/accent blue/g'
python3 - <<'PY2'
import re, pathlib
p = pathlib.Path("STYLE.md"); t = p.read_text()
t = re.sub(r"AI tech and automation videos.*?never rules\.",
  "Placeholder house style: replace the values here and in `src/style/tokens.ts` with your own.\n"
  "Two presets, `desk` (default) and `split`, share the colour, type and never rules.\n"
  "Add your own look as a card in `styles/` (copy `styles/TEMPLATE.md`).", t, flags=re.S)
p.write_text(t)
p = pathlib.Path("TECHNIQUES.md"); p.write_text(p.read_text().replace("part of the default opuscar (v3) preset", "proven, part of the default preset"))
PY2

# Keep the matte scripts in git (the rest of tools/ is rebuilt by setup.sh).
sed -i '' 's|^tools/$|tools/*\
!tools/matte/|' .gitignore

# Public README, and a note that demo paths point at the original author's videos.
mv templates/README.public.md README.md
python3 - <<'PY3'
import pathlib
p = pathlib.Path("TECHNIQUES.md"); t = p.read_text()
note = "\n> Paths under `videos/` in this file point at the original author's demo projects, which aren't included.\n"
lines = t.split("\n", 1); p.write_text(lines[0] + "\n" + note + lines[1])
PY3

# .mcp.json is rewritten by setup.sh with this machine's path.
rm -f .mcp.json
echo "Clean copy at $DEST. Zip it or push it, then on the new machine: bash scripts/setup.sh"
