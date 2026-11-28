# Setting up the editor on another Mac

This is a Claude Code + Remotion video editor for talking-head Reels. You film yourself on your phone. Claude
cuts the footage, adds captions, zooms, cards and sound in code, and masters an upload-ready 1080×1920 MP4.
You give notes in chat (or in Edit Studio), and Claude renders the next draft.

This guide moves the **engine** to a new machine or person: the scripts, tools, skills and workflow. The original
owner's personal look and their videos stay behind: the opuscar, stage and isobrain styles, their orange and
fonts, and their footage.

## Quick install (one command)

**You (the original owner)** build one file and send it:

```bash
bash ~/Desktop/editor/scripts/make-installer.sh      # -> ~/Desktop/install-editor.sh (about 0.5 MB)
```

**The new person** opens Terminal in the folder where the file landed and runs:

```bash
bash install-editor.sh
```

That's it. It installs Homebrew if it's missing (asking for the Mac password once), unpacks the editor to
`~/Desktop/editor` and installs everything in section 2. It takes 10–20 minutes. When it finishes, open a new
Terminal window, type `cd ~/Desktop/editor && claude` and sign in. Then start Edit Studio with `npm run ui`.

**What it installs** (the installer prints this list and asks before starting):

| | What | Why |
|---|---|---|
| System | Homebrew (only if missing) | package manager for macOS |
| System | Node.js 22 | runs Remotion, the scripts and Edit Studio |
| System | Python 3.12 + uv | runs the transcription, cutout and sound tools |
| System | ffmpeg (`ffmpeg-full` if needed) | converts phone video (HDR → SDR), masters loudness |
| System | yt-dlp | downloads reference videos from links |
| System | git | fetches the two open-source tools below |
| System | Google Chrome (only if missing) | renders the video frames |
| System | Claude Code (only if missing) | the AI editor itself |
| Editor folder | Remotion 4, React 19, TypeScript (about 500 MB) | the video-in-code engine |
| Editor folder | faster-whisper + `small` model (460 MB, first use) | word-timed transcripts |
| Editor folder | mediapipe + opencv | cuts the person out of the footage |
| Editor folder | [lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar) | mastering to −14 LUFS, sound helpers |
| Editor folder | [earshot](https://github.com/Leonxlnx/earshot) (models 1.1 GB, first use) | sound effects and listening to drafts |
| Editor folder | Claude skills | Remotion, frontend-design, earshot |

Apart from the Homebrew packages and a `PATH` line in `~/.zprofile`, everything stays inside the editor folder.
About 6 GB in total.

### What each part of the editor does

| Part | Responsible for |
|---|---|
| `claude` (Claude Code) | The editor. It reads `AGENTS.md`, plans the cut, writes `edit/Video.tsx`, checks frames and renders |
| `AGENTS.md` / `CLAUDE.md` | The workflow rules Claude follows: steps, cut rules, safe zones, sound, output format |
| `STYLE.md` + `src/style/tokens.ts` | The house look: colours, fonts, caption size, motion timing. Every component reads from here |
| `styles/` | Named style cards (one look per file); `TEMPLATE.md` is the blank one |
| `TECHNIQUES.md` + `src/techniques/` | Reusable visual moves (charts, counters, the 17 talking-head effects) and when to use each |
| `src/style/` | Building blocks: captions, punch-in zoom, pop card, hook title, tag, split layout, sound cues |
| `src/Root.tsx` | The list of videos Remotion knows about (one entry per video) |
| `templates/Video.tsx` | A plain starting edit: cuts plus captions |
| `videos/<slug>/` | Everything for one video: footage, transcript, edit, sound, drafts |
| `scripts/prep.mjs` (`npm run prep`) | Phone file → ready-to-edit folder: ingest + transcribe + silence cuts |
| `scripts/ingest.mjs` | Converts phone video to H.264, constant 30 fps, SDR BT.709 (fixes HDR and rotation) |
| `scripts/transcribe.py` | Whisper transcript with a time for every word |
| `scripts/finish.mjs` (`npm run finish`) | Renders the edit, then masters it into `drafts/final.mp4` |
| `scripts/master.mjs` | Fallback mastering: −14 LUFS / −1 dBTP with ffmpeg alone |
| `scripts/sonify.py` | Turns chart bars into short pitched notes |
| `ui/` (`npm run ui`) | Edit Studio: a local web page that runs every step and sends your notes to Claude |
| `tools/matte/` | Cuts the person out, frame by frame, so graphics can sit behind them |
| `tools/lemo-opuscar/` | Final mastering (`mux.sh`) and sound helpers |
| `tools/earshot/` | Sound effects on demand, plus listening to drafts (`timeline`, `critique`) |
| `.mcp.json` | Connects earshot to Claude as a tool |
| `.claude/skills/` | Instructions Claude loads for Remotion, design and sound |
| `remotion.config.ts` | Render settings: BT.709 colour, quality, which Chrome to use |
| `scripts/setup.sh` | Installs everything on a new Mac |
| `scripts/export-clean.sh`, `scripts/make-installer.sh` | Make the style-free copy and the one-file installer |

The rest of this guide explains what that command does, and how to do it by hand.

---

## 1. On the original machine: make a clean copy

```bash
cd ~/Desktop/editor
bash scripts/export-clean.sh ~/Desktop/editor-starter
cd ~/Desktop && zip -r editor-starter.zip editor-starter
```

Send `editor-starter.zip` to the new machine any way you like: AirDrop, a drive, or a private Git repo.

**What the export removes or neutralises**

| Removed or reset | Why |
|---|---|
| `videos/` (all footage, edits and drafts) | personal content; the folder ships empty |
| `styles/opuscar.md`, `styles/isobrain.md`, `src/techniques/isobrain.tsx` | personal style cards |
| The opuscar, isobrain and stage sections of `STYLE.md` | personal presets |
| The orange `#FF5A1F` accent | replaced with a neutral blue `#3B82F6` placeholder |
| `names.txt` | emptied (it held words for Whisper to spell right) |
| `src/Root.tsx` | emptied; it registered the owner's videos |
| `.mcp.json`, `.claude/settings.local.json` | they hold machine paths; `setup.sh` rewrites them |
| `tools/`, `node_modules` | too large to copy; `setup.sh` rebuilds them |

**What it keeps**

- The scripts: prep, ingest, transcribe, finish, master, sonify.
- Edit Studio (`ui/`).
- The `desk` and `split` presets, the caption, card, tag and split-layout components, and every technique.
- All 17 talking-head effects (`src/techniques/fx*.tsx`).
- The Claude skills (`.claude/skills/`).
- `AGENTS.md`, the workflow Claude follows.
- The matte scripts (`tools/matte/*.py`).
- A starter edit in `templates/Video.tsx`.

---

## 2. On the new machine: install

You need macOS on Apple Silicon (an Intel Mac also works, more slowly), about 6 GB of free disk space, and an
Anthropic account for Claude Code (Pro, Max or API).

```bash
# 1. Homebrew, if it is missing
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# 2. Unzip the copy and run setup
unzip editor-starter.zip -d ~/Desktop
mv ~/Desktop/editor-starter ~/Desktop/editor     # optional rename
cd ~/Desktop/editor
bash scripts/setup.sh

# 3. Sign in to Claude Code once
claude
```

`setup.sh` can be run again safely; it skips anything already installed. It installs:

| What | Version | Used for |
|---|---|---|
| Node.js | 22 (needs ≥ 20.19) | Remotion, the scripts, Edit Studio |
| Remotion + React + TypeScript (`npm ci`) | 4.0.547 / 19 / 5.9 | rendering the video in code |
| Python | 3.12, via `uv` | the four tool environments below |
| ffmpeg with `zscale` | 7+ (`ffmpeg-full` if needed) | ingest (HDR → SDR BT.709), loudness mastering |
| yt-dlp | latest | downloading reference videos |
| Google Chrome | latest | renders; Remotion's bundled Chrome crashes on some Macs |
| Claude Code CLI | latest | the editor itself, and `claude -p` in Edit Studio |
| `tools/whisper-venv` | faster-whisper 1.2.1 | word-timed transcripts (the `small` model, about 460 MB, downloads on first use) |
| `tools/matte-venv` | mediapipe 0.10.21, opencv 4.11, numpy 1.26 | cutting the person out (cards behind the head) |
| `tools/lemo-opuscar` | git clone + its `requirements.txt` | `mux.sh` mastering (−14 LUFS, −1 dBTP), sound helpers |
| `tools/earshot` | git clone, `[mcp,listen]` extras | sound effects and draft listening, as an MCP server (the listening models, about 1.1 GB, download on first use) |

**Doing it by hand instead of running `setup.sh`**

```bash
brew install node@22 python@3.12 uv ffmpeg yt-dlp git
brew install --cask google-chrome
npm ci
uv venv -p 3.12 tools/whisper-venv && uv pip install -p tools/whisper-venv/bin/python faster-whisper==1.2.1
uv venv -p 3.12 tools/matte-venv && uv pip install -p tools/matte-venv/bin/python mediapipe==0.10.21 opencv-contrib-python==4.11.0.86 numpy==1.26.4 scipy
git clone https://github.com/lemomo-ai/lemo-opuscar.git tools/lemo-opuscar
uv venv -p 3.12 tools/lemo-opuscar/.venv && uv pip install -p tools/lemo-opuscar/.venv/bin/python -r tools/lemo-opuscar/requirements.txt
git clone https://github.com/Leonxlnx/earshot tools/earshot
uv venv -p 3.12 tools/earshot/.venv && uv pip install -p tools/earshot/.venv/bin/python -e "tools/earshot[mcp,listen]"
```

Then create `.mcp.json` with the earshot server, pointing at **your** absolute path to
`tools/earshot/.venv/bin/python` with args `-m earshot mcp`. Run `/mcp` inside `claude` to confirm earshot is connected.

---

## 3. Check it works

```bash
npx tsc --noEmit                         # TypeScript OK
ffmpeg -hide_banner -filters | grep zscale
tools/earshot/.venv/bin/earshot doctor
npm run ui                               # open http://localhost:4321
```

**First real test:** a 20-second phone clip.

```bash
npm run prep -- ~/Downloads/clip.mov 2026-01-01-test
mkdir -p videos/2026-01-01-test/edit
cp templates/Video.tsx videos/2026-01-01-test/edit/Video.tsx
#   set SLUG in that file, then register it in src/Root.tsx (the example is in the comment there)
npm run finish -- 2026-01-01-test
open videos/2026-01-01-test/drafts/final.mp4
```

In everyday use you don't do this by hand. Open `claude` in the folder and say *"here's a new video:
~/Downloads/clip.mov, it's about X"*. Claude follows `AGENTS.md`: prep, a plan for your OK, the edit, a check,
then render.

---

## 4. The workflow

```
phone file ─► npm run prep ─► plan (wait for OK) ─► edit/Video.tsx ─► stills + burst check ─► npm run finish ─► notes ─► next draft
              ingest + transcribe                    Remotion code                            render + master
              + cuts.json                                                                     drafts/final.mp4
```

| Command | What it does |
|---|---|
| `npm run prep -- <file> <slug>` | Makes `videos/<slug>/`, ingests the file to H.264 30 fps SDR, transcribes, and writes `transcript.txt` and `cuts.json` |
| `npm run dev` | Remotion Studio, to scrub the timeline |
| `npm run finish -- <slug> [<id>]` | Renders and masters to `drafts/final.mp4` |
| `npm run ui` | Edit Studio: the same steps as a local web page, with notes sent to `claude -p` |
| `tools/matte-venv/bin/python tools/matte/matte.py …` | Person cutout masks (Edit Studio's Cutout desk runs this for you) |

---

## 5. Make it yours

1. **House style:** edit `src/style/tokens.ts` (colours, fonts, caption size, easing) and the matching words in
   `STYLE.md`. Every component reads from tokens, so one change restyles everything.
2. **A named look:** copy `styles/TEMPLATE.md` to `styles/<name>.md`. Edit Studio lists every card in
   `styles/` automatically. To copy a look from a reference Reel, give Claude the link: `AGENTS.md` has the
   reference-video workflow (yt-dlp, a contact sheet, frame bursts, a style card).
3. **`AGENTS.md`:** rewrite the first paragraph (who you are, what your videos are about) and anything about
   how you like to work.
4. **`names.txt`:** add your name, brand and tools, one per line, so Whisper spells them right.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| Render fails: "browser has disconnected" | Check Chrome is at `/Applications/Google Chrome.app` (path set in `remotion.config.ts`) |
| `ingest` error: `No such filter: 'zscale'` | `brew install ffmpeg-full`, then add `$(brew --prefix)/opt/ffmpeg-full/bin` to the front of `PATH` in `~/.zprofile` |
| `transcribe` hangs the first time | The model is downloading into `tools/whisper-models/`; wait |
| earshot tools missing in Claude | Check the path in `.mcp.json`, check `.claude/settings.local.json` enables `earshot`, restart `claude` |
| `finish` says lemo-opuscar is missing | It falls back to `scripts/master.mjs`; clone `tools/lemo-opuscar` for the full mastering |
| Edit Studio notes do nothing | Run `claude` once in a terminal to sign in; Edit Studio uses `claude -p` |

---

**Next:** read [USAGE.md](USAGE.md) for how to use the editor day to day: the workflow, notes, effects and making it your own.
