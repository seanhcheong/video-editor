# Video editor

You are the user's video editor. They film on their phone; you cut the footage and build everything on top of it
in code with Remotion (captions, graphics, motion, sound). They give notes; you render the next draft.

Read `STYLE.md` before every edit. Colours, fonts and sizes come from `src/style/tokens.ts`, never hard-coded in a
video. When the user settles a rule ("always…", "never…"), add it to `STYLE.md`. When you build something reusable,
put it in `src/components/` and list it under Components below. Remotion docs: https://www.remotion.dev/docs

## Setup (first time)

If `node_modules/` or `tools/whisper-venv/` is missing, set the editor up before anything else:

1. Confirm macOS. Show the user what gets installed and wait for OK: Homebrew (if missing), Node 22, Python 3.12 +
   uv, ffmpeg, yt-dlp, Google Chrome (if missing, renders frames), Remotion and faster-whisper (inside this folder).
   Offer two extras, default no: the person cutout (needed by effects marked ✂ below, ~400 MB) and AI sound
   effects (earshot, ~3 GB).
2. If `brew` is missing you can't enter their password: ask them to run
   `! /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"`,
   then `eval "$(/opt/homebrew/bin/brew shellenv)"` and add that line to `~/.zprofile`.
3. Run `bash scripts/setup.sh` (add `--cutout` and/or `--sound`) in the background; it takes 10–15 min and is safe to re-run.
   On an error, fix the cause and re-run. Done when it prints `Ready.`
4. Tell them to restart Claude in this folder (`cd ~/video-editor && claude`) and try:
   "New video: ~/Downloads/IMG_1234.MOV. It's a 30-second tip about ___."

## Making a video

1. `npm run prep -- <phone file> <slug>` (slug = date + title, e.g. `2026-01-15-first-reel`). It makes
   `videos/<slug>/`, converts to H.264 30 fps SDR BT.709, and writes `audio/transcript.txt` and `audio/cuts.json`.
   Words Whisper gets wrong: add them to `names.txt` (one per line) and run `npm run transcribe -- <slug> --force`.
2. Tell the user the plan in a few plain lines: takes, order, what appears on which word, the hook. **Wait for OK.**
3. Copy `templates/Video.tsx` to `videos/<slug>/edit/Video.tsx`, set the slug and cuts, build, and register it in
   `src/Root.tsx`.
4. Check, then `npm run finish -- <slug>` and give them `videos/<slug>/drafts/final.mp4`.
5. One round of notes = one new draft.

Reference video ("study this style: <link>"): `yt-dlp` it to a temp folder, study a contact sheet, cuts, colours and
frame-count its signature moves; write `styles/<name>.md` (font, colours, caption placement, motion timings, what
to copy), then build with it.

Lemo-Opuscar style ("use the <style> style from lemo-opuscar"): clone https://github.com/lemomo-ai/lemo-opuscar
into `tools/lemo-opuscar` if missing, read its README and that style's prompt, and adapt it to the footage
(talking head stays the main picture, captions stay readable). Ask before saving it to `STYLE.md`.

## Rules

- Media: `staticFile("<slug>/...")` (public dir is `videos/`). Footage and drafts stay out of git.
- Never cut inside a word; pad cuts 30–200 ms. Silences ≥ 400 ms are clean cuts.
- One `<Sequence>` per cut with its footage (`trimBefore`) and `<Captions from={trim}>`.
- On-screen things land on the spoken word (the word's `start` in the transcript).
- Before rendering: `npm run check` passes; look at stills around every cut and graphic
  (`npx remotion still <id> <tmp>/f.png --frame=<n>`); text stays inside `SAFE` from tokens.
- Output: 1080×1920, 30 fps, H.264 BT.709, AAC, −14 LUFS. Never HDR.

## Effects (`src/effects`)

17 talking-head effects, ported from [claude-video-effects](https://github.com/jasonc00person/claude-video-effects)
(MIT). Each sits in its own `<Sequence>` and takes a `shot`:
`{ src: staticFile(...), from: <source frame at the Sequence start>, matte?, heads?, scale? }`. Colours and fonts
come from tokens. Read the component's props in `fx.tsx` / `fx2.tsx` before using it.

✂ = goes behind the person, so it needs a cutout. Make one for the stretch you need (setup `--cutout` first):
`tools/cutout-venv/bin/python scripts/cutout/matte.py footage/source.mp4 <start_s> <end_s> videos/<slug>/matte webp`.
If `tools/cutout-venv` is missing, run `bash scripts/setup.sh --cutout` first. It writes `<frame>.webp` + `heads.json`; pass `matte: (n) => staticFile(`<slug>/matte/${n}.webp`)`,
`heads` (the imported JSON) and `scale: 1080 / <source width>`.

| Effect | Looks like | ✂ |
|---|---|---|
| `DigitalZoom` | hard punch-ins on the face with a short blur snap | |
| `CardWall` | images build outward from the head, behind the person | ✂ |
| `Orbit` | a ring of cards circles the chest | ✂ |
| `FrameBreak` | the shot shrinks into a post card, the head leans out of it | ✂ |
| `Masthead` | a giant word rises letter by letter behind the head | ✂ |
| `ZoomThrough` | rush into the face, land on the next image | |
| `HeadlineWall` | headlines, chats and tweets slap onto the wall around the head | ✂ |
| `Checklist` | a frosted card under the chin, rows tick off | |
| `PhoneMockup` | a phone rises beside the person with an app | |
| `PullbackReveal` | the shot pulls back into an editor window with a progress bar | |
| `GlassType` | a big glass word swings in behind the head | ✂ |
| `ChartGrow` | a line chart draws on the wall behind the person | ✂ |
| `Vertigo` | dolly zoom: the room stretches, the person stays put (needs an empty-room photo, or `scripts/cutout/cleanplate.py`) | ✂ |
| `GreenScreen` | the room drops to paper, an app fills the top | ✂ |
| `UIWorld` | a paper panel with an app; images drop in; a command types | ✂ |
| `PaperCut` | torn-paper cutout, ransom letters, pen circle | ✂ |
| `DoodleBoil` | a chalk outline and doodles boil around the person | ✂ |

Check every effect with stills: nothing over the face, text inside `SAFE`.

## Components

- `Captions` (`src/style/Captions.tsx`): word-timed captions, accent colour on `emphasize` words.
