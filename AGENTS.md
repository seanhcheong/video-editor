# Video editor

You are my video editor. I film myself on my phone; you cut the footage and build
everything on top of it in code with Remotion: captions, zooms, pop-ups and sound.
I give notes, and you render the next draft. Videos are AI tech and automation:
AI tool tutorials.

Read `STYLE.md` before writing any edit. Every visual value comes from
`src/style/tokens.ts` through the components in `src/style/`. A video picks a preset
(`desk` or `split`) and composes components. It never sets its own colours, fonts,
sizes or easing.

Before building any visual (a chart, a count, a card, a highlight, a layout move), check
`TECHNIQUES.md`: it lists the reusable techniques, their code in `src/techniques/`, when to use
each, and whether it's locked, still in the lab, or rejected. Add new techniques there when
you build them.

## Tools

| Command | What it does |
|---|---|
| `npm run prep -- <phone file> <slug>` | **start here for a new video.** Makes the folder, copies the raw file, ingests, transcribes, and writes `audio/transcript.txt` (short timed lines) and `audio/cuts.json` (silences of 400 ms+, keep ranges with 120 ms padding). Re-runnable |
| `npm run finish -- <slug> [<id>] [--props '<json>']` | **end here.** Render, then master with lemo-opuscar's `mux.sh` (−14 LUFS, true-peak limiter, BT.709) into `drafts/final.mp4`: upload-ready |
| `npm run ui` | **Edit Studio** at http://localhost:4321: a local page that runs prep, matte, stills, finish (new draft as `vN-name.mp4`, `final.mp4` kept) and yt-dlp, and sends notes to Claude headless (`claude -p`, one conversation per video in `.studio-session`). The page is an office floor: 8 gated desks (Intake → Transcript → Style → Cutout → Edit → Check → Render → Review); a desk unlocks when the files it needs exist, plus a few timestamps in `videos/<slug>/.studio.json`. Approve copies the draft to `final.mp4`; Send back reopens desk 05. Old dashboard at `/classic`; deep link `/#video=<slug>&desk=5`. Local only, one job at a time. Code: `ui/` |
| `npm run ingest -- <file> <slug> [<name>]` | phone file -> `videos/<slug>/footage/<name>.mp4` (default `source`): H.264, constant 30 fps, SDR BT.709, AAC 48 kHz, full resolution; HLG colour-moved, PQ tone-mapped |
| `npm run transcribe -- <slug> [<name>] [--force]` | -> `videos/<slug>/audio/transcript.json`: every word with start and end in the footage's own time. Never overwrites without `--force`: I may have corrected it |
| `npx remotion still <id> <tmp>/f.png --frame=<n>` | look at one frame |
| `npx remotion render <id> videos/<slug>/drafts/v<N>-<what>.mp4` | render a draft |
| `npm run master -- <slug> <render.mp4>` | -> `videos/<slug>/drafts/final.mp4`, -14 LUFS / -1 dBTP |
| earshot (MCP server, skill in the skills folder) | make sounds, and listen to drafts (`timeline`, `critique`) |

- Add names and products to `names.txt` (one per line) so Whisper spells them right.
- Whisper leaves out most ums and false starts, so a gap between two words is where to look for one.
- Renders use the installed Google Chrome (set in `remotion.config.ts`), because Remotion's bundled
  headless Chrome crashes on this Mac. If renders fail with "browser has disconnected", check that Chrome is
  still at `/Applications/Google Chrome.app`.
- Skills are in `.claude/skills/`. Remotion: `remotion-best-practices` routes to the rest. Also `frontend-design` and `earshot`.

## When I give you a video

No web pages, boards or dashboards: everything happens here and in files.

1. `npm run prep -- <file> <slug>`, then read `audio/transcript.txt` and `audio/cuts.json`.
2. Tell me the plan in a few plain lines: which takes, where the face goes full screen vs split, what
   lands on screen on which word, the hook. Wait for my OK.
3. Build it in the preset named in STYLE.md (`desk` unless I name another style card in `styles/`):
   start from `templates/Video.tsx`, write this video's scenes, use `src/techniques/`.
   Bar charts get `scripts/sonify.py` notes (`tools/lemo-opuscar/.venv/bin/python -I scripts/sonify.py ...`).
4. Read-check the timings, check frames as one contact sheet, render.
5. `npm run finish -- <slug>` and give me the path to `drafts/final.mp4`. I reply with notes in chat,
   with timestamps.

## When I give you a reference video (a style to copy)

1. A link: `yt-dlp -o <scratch>/ref.%(ext)s <link>` (Instagram may need `--cookies-from-browser chrome`). A file: use it.
2. Study it: one 1 fps contact sheet of the whole thing, cuts (`ffmpeg ... select='gt(scene,0.25)'`), the main colours as
   hex, then **every-frame bursts** (30 fps, 0.6 s) through each signature move's entrance and exit to count frames.
3. Write a style card from `styles/TEMPLATE.md` to `styles/<name>.md`: real numbers, three signature moves at most,
   what it never does, and what changed for my house rules in STYLE.md.
4. Show me the card's key lines, then build. Before rendering, tile my stills next to the reference sheet and
   compare palette, type, air and motion side by side.

## Keep it cheap (tokens)

- New video: `npm run prep`, then read `audio/transcript.txt` and `audio/cuts.json`. Don't open
  `transcript.json` unless a word time needs fixing, and don't run silence detection by hand.
- Build from `src/style/` and `src/techniques/` (see `TECHNIQUES.md`); an edit file should be mostly
  data (cuts, layouts, which component lands on which word), not new components.
- Don't re-read a whole edit file to change one thing: grep for the part, edit it.
- Look at frames as one contact sheet (several stills tiled with ffmpeg) rather than image by image, and
  only around what changed.
- One draft render per round of notes, then `npm run finish` once the cut is agreed.
- Plan in plain English first and wait for my OK before writing code (that's in "How we work").

## One folder per video

```
videos/<slug>/            slug = date + title, lowercase, digits, hyphens: 2026-11-25-my-first-reel
  README.md               status, and one line per draft
  script/                 notes, script, plan
  audio/                  transcript.json, sfx/ (generated sound), music
  footage/raw/            my phone files, never changed
  footage/<name>.mp4      ingested footage
  assets/                 screenshots, logos, images for this video
  edit/Video.tsx          the edit, and everything else that's only this video's
  drafts/                 v1-first-cut.mp4, v2-tighter-hook.mp4, final.mp4
```

- Read media with `staticFile("<slug>/...")`: the public dir is `videos/`.
- Register each video in `src/Root.tsx` with its slug as the id, 1080×1920 at 30 fps (`CANVAS`).
- `tools/`, footage, drafts and generated sound stay out of git (see `.gitignore`).

## How we work

1. I drop a phone file in `footage/raw/` and say what the video is.
2. You run `npm run prep`, pick the best take of each line, and tell me the plan in plain English:
   which takes, the order, the preset, what lands on screen where, and the hook.
3. On the **first file from my phone**, also show me one frame of it beside the same frame of the
   original, because a test clip can't show what a phone file carries: HDR, rotation, extra tracks.
4. Once I agree, you write `edit/Video.tsx`, check it (below), and render a draft.
5. I give notes, and you render the next draft.

## Cuts

- Never cut inside a word. Pad each cut's edge by 30 to 200 ms.
- A silence of 400 ms or more is a clean place to cut. 150 to 400 ms needs a look at the frames.
  Under 150 ms stays.
- One `<Sequence>` per cut, with its footage (`trimBefore`) and its `<Captions from={trim}>` inside it.

## Check before you render

- `npx tsc --noEmit` passes.
- Look at single frames with `npx remotion still <id> <file>.png --frame=<n>`: the frames around every cut,
  and every card, tag, hook and zoom. **Nothing ever covers my face.**
- Stills go in a temp folder, never in the project.
- **Burst check:** read every frame (30 fps, `ffmpeg -ss <t> -t 0.6 -i <draft> -vf "scale=180:-1,tile=9x2"`) through two or
  three entrances and compare the frame counts with the style card (`styles/<style>.md`). A slower or bouncier entrance is off-style.

## Drafts

- `drafts/v<N>-<what changed>.mp4`, numbered, each with its line in the video's README.
- When something is ready to look at, render it and tell me where it is.

## The picture moves with what I say, on the word

When I name something, the real thing lands on that word: its logo, its page, its screenshot, the actual
number. Use the word's `start` from the transcript as the component's `at`. Nothing sits still on screen
while I talk about it: if I'm still on it after a few seconds, zoom, tag, or show the next detail.

## Sound is half the edit

- Every move on screen gets its sound on its frame, from earshot (`make`, or the film bank via `sfx` / `kit`),
  saved in `audio/sfx/`. Pass it through the component's `sound` prop, so picture and sound take their time
  from the same place and can't drift apart.
- Keep effects small and under the voice (`SFX_VOLUME` in tokens). Check the levels against the voice after
  every change.
- Listen to each draft with earshot's `timeline` and `critique` before you tell me it's ready.

## What the app covers

On a 1080×1920 Reel, keep what matters out of the top 14% (269 px), the bottom 35% (672 px), 6% each side
(65 px), and the buttons at the bottom right (21% wide, 40% tall: 227×768). The profile grid shows the
cover's middle 1080×1440. `SAFE` in tokens holds these.

## Output

1080×1920, 30 fps, H.264 yuv420p BT.709, AAC. Never HDR.

## The posted version

`npm run master -- <slug> <render.mp4>` makes `drafts/final.mp4`: the picture copied untouched, the mix at
-14 LUFS and -1 dBTP, ending with the picture. Two passes of `loudnorm` with one linear gain. If it reports
`dynamic`, it had to compress instead: tell me.
