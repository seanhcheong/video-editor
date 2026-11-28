# Techniques

> Paths under `videos/` in this file point at the original author's demo projects, which aren't included.

Reusable moves for edits, each with what it says, when to reach for it and where the code lives.
Before building a visual, check here first. The style (`STYLE.md`) decides how something looks;
this file says how it moves.

**Status:** `locked` = proven, part of the default preset, use freely. `lab` = built but not in the
default; use when it fits and say so. `rejected` = don't use (reason given). When I lock or drop something
in chat, update its status here and in STYLE.md.

Sources: our own work, and techniques read from `lemomo-ai/lemo-opuscar` (MIT code), rebuilt in
Remotion in our own look. Never copy that repo's style write-ups (CC BY-NC) or its looks.

## Timing (`src/techniques/ease.ts`)

| Helper | What it does | Use when | Status |
|---|---|---|---|
| `PRECISE` | Slow start, hard landing, no overshoot (`bezier(.7,0,.2,1)`) | A thing must land *on* a word: a pill snapping, a scale change | locked |
| `snap(f, end, dur)` | Arrives exactly at frame `end` | You know the word's frame and want the landing there, not the start | locked |
| `steps(f, a, b, n)` | Rises in n snapping steps | Building something cell by cell (stacked blocks, a counter of items) | lab |
| `track(f, keys)` | A value that snaps between keyed values | A chart's scale growing when a bigger number arrives | lab |
| `EASE.in / out / zoom` (tokens) | Arrive / leave / zoom curves | Everything else | locked |

Rule of thumb: arrivals ease, **things being drawn are linear** (lines, sweeps of a tip, playheads).

## Numbers and charts (`src/techniques/`)

| Technique | Says | Use when | Code | Status |
|---|---|---|---|---|
| **Fixed-width digits** | The number is counting, nothing else moves | Any count-up that sits next to other text ("91/100", "3.0×") | `Slots` | locked |
| **Line that draws itself** with a dot at its tip | "Watch the trend arrive" | A series over time or across items, where the shape is the point | `DrawnLine` | lab |
| **Pinned note** (leader line from a mark to a small note) | "This one" | One mark in a chart matters more than the rest | `PinnedNote` | locked |
| **Growing axis** | "This one broke the scale" | An outlier: draw the rest at a comfortable scale, then the scale grows to fit it | `track` + chart | lab |
| **Stepped bars** (blocks stacking one at a time) | "Counted, not estimated" | Small integer quantities; dot-matrix feel | `steps` + chart | lab |
| **Segmented progress bar** | "Measured" (a smooth fill reads "loading") | Scores, completeness, x of 10 | `SegmentBar` | locked |
| **Big counting number** | The stat is the headline | One number carries the beat | `Slots` + count | lab |
| **Sonified bars** (each bar a short pitched note as it lands; pitch = value, the outlier rings highest) | "Hear the outlier before you read it" | Bars that land one at a time; replaces a single whoosh | `tools/lemo-opuscar/films/chart-ab/mix.py` (`plonk`, `pitch`) | locked |
| Count-up (`count()` in the demo) | A number arriving | Any stat on its word | `videos/2026-11-25-style-lab-demo/edit/Video.tsx` | locked |

## Screenshots and cards (demo code: `videos/2026-11-25-style-lab-demo/edit/Video.tsx`)

| Technique | Use when | Status |
|---|---|---|
| **Highlighter sweep** behind a word (left → right, 9 frames) | Naming the exact thing in a screenshot or card | locked |
| **Hand-drawn circle** drawing itself on (10 frames) | Pointing at a number or button | lab |
| **Card drops in** from the top (3 frames) | A UI card or screenshot arriving | locked |
| **Typed command** (characters appear at ~14–28/s) | Showing what you type into Claude Code | locked |
| **Words go faint → solid** as they're said | All captions and on-screen headlines | locked |

## Layout

| Technique | Use when | Status |
|---|---|---|
| **Face frame slides** between full screen and the bottom half (8 frames, top edge glides, footage moves with it) | Every switch between face and split | locked |
| **Claude-job cursors** (labelled cursors doing the edit's real jobs: cuts, captions, graphics, sound, master; selection boxes with size readouts, a live voice waveform, a "5 Claude jobs · live" pill) | A process reel: showing how the edit was made. At most 3 cursors at once, labels flip left near the right edge, everything but the pill steps out while the face is full screen. Code: `videos/2026-11-25-style-lab-demo/edit/Agents.tsx` (`cfg.agents`) | parked: taken out 2026-11-25 ("lets take that out for now"); don't use unless asked (demo `drafts/agents-demo.mp4`) |
| Circle face bubble over a screen layout | — | **rejected** (round 1: "I don't like the little bubble with my face") |
| Fade up from dark into a full-screen screen | Only if full-screen screen layouts come back | lab, unused since round 2 |

## Checks

- **Read check:** every piece of on-screen text must stay up for non-space characters ÷ 15 + 1.5 s.
  opuscar's `core/render/readcheck.mjs` (installed in `tools/lemo-opuscar`) runs it on opuscar pages;
  for Remotion edits apply the rule by hand. First run (2026-11-25) found the chart's "3.0×" callout up
  0.8 s (needs ~2.4 s) and its headline 3.0 s (needs 3.4 s): hold callouts past the next cut or start them earlier.

## Opuscar install (tools/lemo-opuscar)

Core tier installed 2026-11-25. Renders a canvas `render(t)` page very fast (196 frames in 3 s) and its
`core/render/mux.sh` masters with a true-peak limiter (phone voice reached −14.3 LUFS / −1.5 dB without going
dynamic). It can't edit footage: graphics are rendered alone and stacked over the face with ffmpeg.
A/B test: `tools/lemo-opuscar/films/chart-ab/`, results in `videos/2026-11-25-style-lab-demo/drafts/opuscar-ab/`.

## Premium motion (`src/techniques/motion.tsx`): the stage preset

Ported from lemo-opuscar (dark-keynote, swiss-motion, text-flash-cuts, living-screencast) on 2026-11-26.
`stage` = locked in the stage preset: use all of these by default in a stage edit, and in opuscar only when asked.
Reference: `videos/2026-11-26-style-extract-demo/edit/Video.tsx`.

| Technique | Says | Use when | Code | Status |
|---|---|---|---|---|
| **2.5D camera** | The frame is alive, nothing is a flat slide | Every section: push ≈1.03–1.08 over the section, drift 2–3 px | `Camera`, `Layer z` | stage |
| **Depth blur** | Near and far are different planes | Layers off the focus plane (z ±0.06–0.12) | `Layer blurPerUnit` | stage |
| **Clip rise** | Words come up out of an edge one by one, never a fade | All on-screen type; stagger 2–5 f, 8 f each; `out` to leave upward | `ClipRise` | stage |
| **Card slam** | This one word is the point | The single orange serif word per line, a beat after the sans; one pop | `Slam`, `slam()` | stage |
| **Curved flight** | Things come from somewhere | Cards flying in or out; 14–15 f, bend ±160–220 px, scale 0.3→1 | `flight()` | stage |
| **Behind-the-head cards** | The graphic comes out of me | Full-screen face + cards: footage → cards → matte cutout on top | `tools/matte/matte.py` | stage |
| **Distance ripple** | The word caused the grid | Grids/bars appear ordered by distance from their cause | `rippleAt()` | stage |
| **UI expand** | The face hands the frame to the graphic | Panel grows from a chip while the face shrinks to a card (9–10 f, `EASE.zoom`) | `Expand` / rect lerp | stage |
| **Motion blur** | It moved fast and real | Flights, whips between sections (8 f, `EASE.out`/`in`). Never wrap video | `Blur` | stage |
| **Camera kick** | A new section hit | 1.05→1 over 12 f on a circle wipe or ground flip | `Camera zoom` | stage |
| **Rack focus** | This line, now | Lists/story beats: camera follows the current row, others blur ≤6 px and dim | `Camera y` + blur | stage |

## Talking-head effects (`src/techniques/fx.tsx` + `fx2.tsx`), all 17 ported from jasonc00person/claude-video-effects (MIT)

Rebuilt in Remotion from that repo's HyperFrames recipes and changed to fit our rules: no glows, no gradients, no
overshoot (its `FX.back` became `out3`), and nothing over the face. Lighting: anything placed behind the person dims
the room under the cutout with a solid layer (`RoomDim`), so the person stays lit. Effects that go behind you need a
cutout plus head positions: `tools/matte-venv/bin/python tools/matte/matte.py <video> <start_s> <end_s> videos/<slug>/matte webp`,
which writes `<frame>.webp` plus `heads.json` (head measure: the repo's algorithm). Vertigo also needs an empty-room
plate: a real photo from the same spot is best, otherwise `tools/matte-venv/bin/python tools/matte/cleanplate.py <video> <first> <last> videos/<slug>/matte <out.jpg>`
(inpaints where the person was, plus a band above the head for stray hairs). Demo: `videos/2026-11-26-effects-lab`. Status `locked`: part of both opuscar and stage.

| Technique | Component | Status | Notes |
|---|---|---|---|
| Digital zoom | `DigitalZoom` | locked | Hard punch-ins on the face; 2 lagging copies + blur only while snapping |
| Card wall | `CardWall` | locked | Your reel stills build outward from the head, behind you; room dims |
| Orbit | `Orbit` | locked | Ring of reels round the chest: behind on the far side, in front on the near side, always below the chin |
| Frame break | `FrameBreak` | locked | Shot shrinks into a post card, the head leans out over its top edge |
| Masthead | `Masthead` | locked | Giant serif word rises letter by letter behind the head, cover lines + orange tag |
| Zoom through | `ZoomThrough` | locked | Rush into the face, dissolve inside the blur, land on the next card still pushing |
| Edge choke | `ChokeDefs` / `Cutout` | locked | Pulls the cutout edge in so no old-wall halo shows round the hair |
| Headline wall | `HeadlineWall` | locked | Up to 8 notes (headlines, chats, tweets, torn paper) slap onto the wall round the head, never on the face |
| Checklist | `Checklist` | locked | Dark frosted card under the chin, rows type in and tick, counter + orange progress |
| Phone mockup | `PhoneMockup` | locked | Phone rises on the roomier side (shrinks to clear the face), shot pushes 1.1x away, one-tap Approve |
| Pullback reveal | `PullbackReveal` | locked | Shot pulls back into an editor window on cream; step list ticks, waveform render bar, serif % counter |
| Glass type | `GlassType` | locked | Big word swings in behind the head; room shows through the letters; thick edge. No rim light, gloss or sweeps |
| Chart grow | `ChartGrow` | locked | Solid orange line draws on the wall behind you, dots, orange pill at the peak, thin ring pulse. No glow |
| Vertigo | `Vertigo` | locked | Dolly zoom: room plate scales round the head, you stay put; solid room dim instead of the vignette |
| Green screen | `GreenScreen` | locked | Room keys out instantly to paper, you slide down, an app (timer, tasks, typing chat) fills the top |
| UI world | `UIWorld` | locked | Paper panel drops in with an app, your reel stills fall into the drop zone, command types |
| Paper cut | `PaperCut` | locked | Cut-out with a torn white border on grid paper, on 2s; ransom letters stamp in, orange pen circle |
| Doodle boil | `DoodleBoil` | locked | Chalk outline traces round you and boils on 2s; hand-drawn doodles behind you |
