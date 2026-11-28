# Using the editor

You film. Claude edits. You give notes. This guide shows how to get the most out of it, from your first Reel to
building your own look. Install first with [SETUP.md](SETUP.md).

---

## 1. The idea in one minute

- **Claude Code is the editor.** There's no timeline app. Claude writes the edit as code (Remotion) and renders it to an MP4.
- **You direct in plain English.** For example: "cut the second take", "zoom on 'free'", "put the logo on 'Notion'", "louder whoosh at 0:12".
- **Everything is a file.** Each video lives in its own folder under `videos/<slug>/`, so any version can be rebuilt, compared or tweaked.
- **The rules live in files too.** `AGENTS.md` (workflow), `STYLE.md` + `src/style/tokens.ts` (look) and `TECHNIQUES.md` (moves).
  When you change them, every future video follows.

You can work in two ways. They do the same thing, so use whichever you like:

| | Terminal (Claude Code) | Edit Studio (`npm run ui`) |
|---|---|---|
| Best for | Full control, long conversations, new features | Click-through flow, seeing drafts side by side |
| How | `cd ~/Desktop/editor && claude` | Open http://localhost:4321 |

---

## 2. Your first Reel (the whole loop)

### Film

- Phone **vertical**, face at eye level, quiet room, light in front of you.
- Leave **a second of silence** before you start and between takes. The silence is where Claude finds the cuts.
- Say a line again if you flub it, and keep going. Claude picks the best take.
- Plain footage works for most effects. Effects that put graphics **behind you** work best with a
  plain wall and a bit of space above your head.

### Hand it over

In `claude`:

> New video: ~/Downloads/IMG_1234.MOV. It's a 40-second tip on automating email with Claude. Hook: "I haven't
> opened my inbox in a week."

Claude then:

1. **Preps** the clip (`npm run prep`): converts it, transcribes every word, and finds the silences.
2. **Plans** in a few lines: which takes, the order, what lands on screen on which word, and the hook. **It waits for your OK.**
3. **Builds** `videos/<slug>/edit/Video.tsx`: cuts, captions, zooms, cards, effects and sound.
4. **Checks** frames around every cut and effect, and that nothing covers your face.
5. **Renders and masters** `drafts/final.mp4`, ready to upload: 1080×1920, −14 LUFS.

### Give notes

Watch `final.mp4`, then reply with timestamps:

> 0:03 hook text too late, land it on "week". 0:11 cut the "um". 0:18 show the Gmail logo on "Gmail".
> 0:25–0:30 feels static, add a zoom. End on the checklist effect.

Claude edits and renders `v2-…`. Repeat until you're happy. **One round of notes = one draft**, so put all your
notes in one message.

---

## 3. Edit Studio, desk by desk

`npm run ui` opens an office floor with 8 desks. A desk unlocks when the one before it has produced its files.

| Desk | What happens there | Your job |
|---|---|---|
| 01 Intake | Drop the phone file, or paste a link | Name the video |
| 02 Transcript | Transcript and silences appear | Fix misheard names (also add them to `names.txt`) |
| 03 Style | Pick a style card from `styles/` | Choose the look |
| 04 Cutout | The person is cut out of the footage (needed for behind-the-head effects) | Run it, or skip if the style doesn't need it |
| 05 Edit | Notes go to Claude (`claude -p`), which writes the edit | Describe the video, then give notes |
| 06 Check | Stills at the cuts and effects | Spot problems before rendering |
| 07 Render | Renders a new draft `vN-name.mp4` | Wait |
| 08 Review | Watch the draft | **Approve** (copies it to `final.mp4`) or **Send back** (reopens desk 05 with notes) |

The Intake desk also has a **yt-dlp** box for downloading reference videos.

---

## 4. Talking to Claude: phrases that work

| You want | Say |
|---|---|
| Tighter pacing | "Cut every pause over 300 ms" / "Lose the second sentence at 0:14" |
| A different take | "Use the first take of 'this saves me an hour'" |
| Text on a word | "Put 'ONE HOUR' as a hook title on 'hour'" |
| A punch word in the captions | "Make 'free' the highlighted word" |
| Show the real thing | "Logo of Notion on 'Notion'" / "screenshot of the pricing page at 0:20" (drop images in `videos/<slug>/assets/`) |
| A zoom | "Punch in on 'never'" / "slow push through 0:08–0:12" |
| An effect | "Card wall on 'all my videos'" / "checklist of the 3 steps at 0:30" (list in section 5) |
| Layout | "Split screen from 0:15: screen recording on top, me below" |
| Sound | "Whoosh on the card, softer pop on each tick" / "music bed under, quiet" |
| Check the mix | "Run earshot critique on the draft" |
| Look at a moment | "Show me stills at 0:05, 0:12 and 0:20" |
| Start over on one part | "Rebuild 0:20–0:35, it's too busy" |

**Tips**
- Name the **word**, not just the second: everything in the editor lands on spoken words.
- Ask for **one change per note line**. Claude handles many lines at once.
- If something keeps coming back wrong, ask Claude to **write it as a rule in `AGENTS.md` or `STYLE.md`**. Then it sticks for every video.

---

## 5. The toolbox

### Built-in pieces (`src/style/`)

Captions (word by word, one highlighted word), **punch-in** zoom, **pop card** (screenshot or UI card), **hook title**,
**tag** (label pointing at something), **split layout** (face and screen), and **sound cues** tied to each move.

### The 17 talking-head effects (`src/techniques/fx.tsx`, `fx2.tsx`)

Effects marked ✂ put graphics behind you and need the **cutout** (desk 04, or ask Claude to run the matte).

| Effect | What it looks like | Good for |
|---|---|---|
| Digital zoom | Hard punch-ins on the face with a short blur snap | Emphasis, a joke, a key line |
| Card wall ✂ | Stills build outward from your head, behind you | "All of these…", showing many examples |
| Orbit ✂ | A ring of cards circles your chest | Several tools or videos at once |
| Frame break ✂ | The shot shrinks into a post card and your head leans out of it | "This post…", social proof |
| Masthead ✂ | A giant word rises letter by letter behind your head | Topic intro, a big claim |
| Zoom through | Rush into the face, land on the next scene | Section changes |
| Headline wall ✂ | Headlines, tweets and chats slap onto the wall around you | News, "everyone is saying…" |
| Checklist | A frosted card under your chin; rows tick off | Steps, features, "3 things" |
| Phone mockup | A phone rises beside you with an app | App demos, "on your phone" |
| Pullback reveal | The shot pulls back into an editor window with a progress bar | "Here's how it's made" |
| Glass type ✂ | A big glass word swings in behind your head | One-word emphasis |
| Chart grow ✂ | A line chart draws on the wall behind you | Growth, numbers, results |
| Vertigo ✂ | Dolly zoom: the room stretches, you stay put | A reveal, "wait…" moment (needs an empty-room photo) |
| Green screen ✂ | The room drops away to paper; an app fills the top | Tutorials with UI |
| UI world ✂ | A paper panel with an app; things drop in; a command types | Workflow demos |
| Paper cut ✂ | Torn-paper cutout of you, ransom letters, pen circle | Playful, collage feel |
| Doodle boil ✂ | A chalk outline and doodles boil around you | Fun, hand-made feel |

### Data and screen moves (`TECHNIQUES.md`)

Counting numbers, a line that draws itself, stepped bars, a segmented progress bar, a pinned note, highlighter
sweeps, a hand-drawn circle, cards dropping in, typed commands, and bars that play notes as they land.
Ask for them by name, or just describe the number or screenshot and Claude picks.

### Sound (earshot)

Every move on screen gets its own sound, made by earshot and saved in `audio/sfx/`. Claude keeps effects under
your voice and listens to each draft (`timeline`, `critique`) before calling it ready. Ask for "punchier",
"softer", "no sound on the captions" and so on.

---

## 6. Make it look like *you*

1. **House look:** ask Claude:
   > Change the house style: accent #22C55E, font Inter 800, captions bigger and lower.

   It edits `src/style/tokens.ts` and `STYLE.md`. Every video after that uses the new look.
2. **Copy a style you like:** send a reference Reel:
   > Study this style: https://www.instagram.com/reel/…

   Claude downloads it, measures its colours, type and motion frame by frame, and writes a style card in
   `styles/<name>.md`. Then: "edit my next video in `<name>` style". The card appears in Edit Studio's Style desk.
3. **Make it the default:** "Make `<name>` the default style": Claude updates `AGENTS.md`.
4. **Your words:** add your name, brand and tools to `names.txt` so the captions spell them right.
5. **Your rules:** anything you say twice ("never cover my face", "no emojis", "hook in under 2 s") goes into
   `AGENTS.md`.

---

## 7. Commands (if you want to drive by hand)

| Command | Does |
|---|---|
| `npm run prep -- <file> <slug>` | New video folder: ingest + transcript + cuts |
| `npm run dev` | Remotion Studio: scrub the timeline in the browser |
| `npx remotion still <id> out.png --frame=120` | Look at one frame |
| `npm run finish -- <slug> [<id>]` | Render and master to `drafts/final.mp4` |
| `npm run master -- <slug> <file.mp4>` | Master an existing render only |
| `npm run transcribe -- <slug> --force` | Redo the transcript |
| `npm run ui` | Edit Studio |

**Slug** = date + title: `2026-03-14-email-automation`.

---

## 8. Habits that make it great

- **Hook first.** Tell Claude your first line and what should be on screen in the first 2 seconds.
- **Show, don't tell.** Drop real screenshots and logos in `assets/` and say which word each lands on.
- **Something moves every few seconds.** If you're on one point for a while, ask for a zoom, a tag or the next detail.
- **Keep it in the safe zone.** Claude keeps text clear of Instagram's buttons and caption area. If you move things by hand, check the safe zones in `STYLE.md`.
- **Check on your phone.** AirDrop `final.mp4` to yourself before posting.
- **Keep drafts.** Every version stays in `drafts/` with a line in the video's `README.md`, so you can always go back.
- **Batch.** Film 3–5 videos in one session, then prep them all. Claude works through them one by one.

---

## 9. When something's off

| Problem | Ask |
|---|---|
| Caption misspelled | "Fix 'Clawd' → 'Claude' in the transcript" (and add it to `names.txt`) |
| Graphic covers my face | "Move the card at 0:12 off my face" |
| Too fast / too slow | "Slow the entrances" / "tighter cuts, faster pace" |
| Sound too loud | "Effects 3 dB quieter under the voice" |
| Colours look washed out on my phone | "Check the ingest colour on the first clip" (HDR phone footage) |
| Render failed | Paste the error to Claude, or see Troubleshooting in SETUP.md |
