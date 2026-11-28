# Style

Placeholder house style: replace the values here and in `src/style/tokens.ts` with your own.
Two presets, `desk` (default) and `split`, share the colour, type and never rules.
Add your own look as a card in `styles/` (copy `styles/TEMPLATE.md`).

Every number below lives in `src/style/tokens.ts`. Components live in `src/style/`.
Change a value there and every video changes. Videos never set their own colours, fonts,
sizes or easing.

## Shared

### Colour
| Token | Hex | Use |
|---|---|---|
| `ink` | `#0B0B0C` | text on paper, hook panel |
| `paper` | `#F5F4F0` | split background |
| `white` | `#FFFFFF` | text on footage and cards |
| `accent` | `#3B82F6` | the one accent: punch words (desk), tags, outline boxes, the hook dot |
| `card` | `#111214` | window cards, with `cardLine` `#26282C` border and `cardText` `#E8E6E1` |
| `muted` | `#8A8D93` | card titles |

One accent, and only one. No gradients. No glow: shadows are soft drop shadows for legibility only.

### Type
| Role | Font | Weights |
|---|---|---|
| Captions, headlines, big numbers | **Geist** | 500, 700, 800 |
| Labels, tags, prompts, card titles, code | **Geist Mono** | 500 |
| Punch words (split) | **Instrument Serif** Italic, uppercase | 400 |

Never Montserrat, Poppins, Bebas or Inter.

### Motion: quick and punchy
| | Duration | Easing |
|---|---|---|
| Arrive (cards, captions, tags, hook) | 5 frames / 167 ms | `cubic-bezier(0.16, 1, 0.3, 1)` |
| Leave | 4 frames / 133 ms | `cubic-bezier(0.7, 0, 0.84, 0)` |
| Punch-in zoom | 6 frames / 200 ms | `cubic-bezier(0.22, 1, 0.36, 1)` |
| Caption word turning on | 2 frames / 67 ms | arrive curve |

- Cards rise 28 px and scale from 0.94 to 1 as they arrive. No overshoot, no bouncy springs.
- Zoom: 1.12× for emphasis, 1.25× for the big moment (once or twice a video). Zoom towards the face.
- A card stays up at least 18 frames (600 ms).
- Cuts are hard cuts. No transitions between talking takes.

### Sound
Every move gets its sound on its frame, from earshot, through the component's `sound` prop,
so picture and sound share one time. Effect volumes are relative to the voice:
`soft` 0.16 (tags, small things), `normal` 0.26 (cards, zooms), `hit` 0.34 (hook, big moment).
Effects sit under the voice. No meme sounds.

### Never
- Emojis, anywhere.
- Glowing neon, glows of any kind, gradients.
- Stock word-by-word pop captions with a coloured active word, and Remotion's default bouncy spring.
- Anything over the face.

### Safe zones (1080×1920)
Keep what matters inside x 65–1015, y 269–1248, and out of the bottom-right 227×768 (the buttons).
The grid cover shows y 240–1680.

## Preset: desk

Full-frame phone footage. For talking to camera, stories, opinions and behind the scenes.

- **Captions:** Geist 700, 66 px, white, line height 1.08, tracking −0.02em, centred at y 1110.
  Short phrases: at most 5 words or 26 characters, broken at a pause of 0.35 s or more and at punctuation.
  The whole phrase shows at once, with words not yet said at 38% white, and each turns full white as it's said.
  Punch words are accent blue `#3B82F6`.
- **Hook:** a black (`ink`) panel with 36 px corners and 52×30 px padding, at y 293.
  Geist 700 at 78 px headline, Geist 500 at 38 px sub-line, optional accent dot before its last word.
- **Signature:** mono "the AI did this" tags (`cut 2.7s`, `n8n`, `prompt`): Geist Mono 500 at 26 px,
  white on accent, 10 px corners. Optionally with a 3 px accent outline box around a thing in frame.
- **Cards:** window cards 900 px wide, 28 px corners, with a screenshot, a big number (Geist 800, 150 px) or mono lines.

## Preset: split

Card or screenshot on top, face in a rounded frame below. For tutorials, comparisons, anything with a screen to show.

- **Layout:** `paper` background. Cards sit between y 269 and 800. The face sits in a frame from y 960
  down past the bottom edge, with 56 px corners, the face placed near the top of the frame.
  Long stretches of code or screen go full screen on dark (`card`).
- **Captions:** Geist 800, 104 px, `ink`, line height 1.0, tracking −0.035em, centred at y 880,
  between card and face. 1–3 words or 16 characters at a time, broken at a pause of 0.25 s or more.
  Words appear as they're said.
  Punch words are Instrument Serif Italic in uppercase at 132 px.
- **Hook:** Geist 800 at 112 px headline in `ink`, with a punch line in Instrument Serif Italic caps at 134 px under it.
- **Cards:** window cards 950 px wide, 26 px corners. Real screenshots, logos and numbers land on the word they're named on.

