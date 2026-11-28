# Guide

This editor starts plain on purpose: cuts, captions and clean output. The point is to grow it into **your**
editor. Every rule, look and effect you add stays in the project, so each video starts where the last one left off.

## 1. How it works

- **Claude Code is the editor.** There's no timeline. Claude writes each edit as React code (Remotion) and renders it.
- **You direct in plain English**, with timestamps or the words you said.
- **Files are memory.** `AGENTS.md` = how Claude works. `STYLE.md` + `src/style/tokens.ts` = your look.
  `src/components/` = moves you've built. Change them and every future video follows.

## 2. Your first video

**Film:** vertical, face at eye level, light in front of you. Pause a second between takes; flub a line, just say
it again. Claude picks the best take.

**Hand it over** in `claude`:

> New video: ~/Downloads/IMG_1234.MOV. 30-second tip on ___. Hook: "___".

Claude runs `npm run prep` (convert, transcribe, find silences), tells you the plan, and **waits for your OK**.
Then it builds `videos/<slug>/edit/Video.tsx`, checks stills, and runs `npm run finish`.

**Give notes**, all in one message:

> 0:02 start on "Stop". 0:09 cut the um. Make "free" the accent word. End right after "link in bio".

One round of notes = one new draft in `drafts/`.

## 3. Make it yours

Start small. After each video, keep one thing you liked.

| Want | Say |
|---|---|
| Your colours and font | "Accent #22C55E, font Inter 900, captions bigger" → edits `tokens.ts` |
| A permanent rule | "Always hook in under 2 s. Never cover my face. Add that to STYLE.md." |
| A reusable effect | "Build a punch-in zoom on emphasised words and make it a component" |
| A text card, a logo on a word | "Put the Notion logo on 'Notion'" (drop images in `videos/<slug>/assets/`) |
| A split screen | "From 0:15, screen recording on top, me below" |
| A look you admire | "Study this style: <link>" → Claude measures it into `styles/<name>.md` |
| Correct spellings | "Add my name and brand to names.txt" |

Claude records reusable pieces in `src/components/` and lists them in `AGENTS.md`, so your toolbox grows with
each video.

## 4. Commands (if you want to drive by hand)

| Command | Does |
|---|---|
| `npm run prep -- <file> <slug>` | New video folder: convert + transcript + cuts |
| `npm run dev` | Remotion Studio: scrub the timeline in the browser |
| `npx remotion still <id> f.png --frame=60` | Look at one frame |
| `npm run finish -- <slug>` | Render + master → `drafts/final.mp4` |
| `npm run transcribe -- <slug> --force` | Redo the transcript |
| `bash scripts/setup.sh --sound` | Add AI sound effects (earshot) later |

## 5. What each part does

| Part | Job |
|---|---|
| `AGENTS.md` / `CLAUDE.md` | Claude's working rules: workflow, cuts, checks, output |
| `STYLE.md` | Your style in words (starts empty) |
| `styles/TEMPLATE.md` | A card for a named look measured from a reference |
| `src/style/tokens.ts` | Your style in numbers: colours, font, caption size, safe zones |
| `src/style/Captions.tsx` | Word-timed captions |
| `src/Root.tsx` | The list of videos Remotion knows |
| `templates/Video.tsx` | Starter edit: cuts + captions |
| `scripts/prep.mjs` | Phone file → ready-to-edit folder |
| `scripts/ingest.mjs` | Converts to H.264, 30 fps, SDR BT.709 (fixes HDR and rotation) |
| `scripts/transcribe.py` | Whisper transcript with a time per word |
| `scripts/finish.mjs` + `master.mjs` | Render, then loudness to −14 LUFS / −1 dBTP |
| `remotion.config.ts` | Render settings (colour, quality, Chrome) |
| `.claude/skills/remotion-best-practices` | Remotion know-how Claude loads when needed |

## 6. Troubleshooting

| Problem | Fix |
|---|---|
| Render: "browser has disconnected" | Check Google Chrome is in /Applications |
| First transcribe is slow | The Whisper model is downloading (once) |
| Colours look washed out | Ask Claude to check the ingest of your phone's HDR file |
| Something else | Paste the error to Claude |
