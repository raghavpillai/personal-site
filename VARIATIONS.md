# Variations

The homepage is one design ("Signal", in `src/concepts/signal/`). The gallery shows
variations of it: the same components, content and structure, with a few switches
flipped. ← / → (or a swipe, or the pill at the bottom of the screen) moves between them;
`?c=<slug>` opens one directly. Switching keeps the scroll position, so the same part of
the page can be compared.

Raghav asked for variations that stay close to the original, not separate designs. A new
variation should change a few things and still read as the same site.

## Where the gallery stands

Both open questions are settled, so the gallery holds one entry and the shell hides its
switcher (no pill, no ← / →, no swipe):

- **Look:** "Signal" (cobalt, badge on the right, dither photo, dot grid, serif titles,
  side labels, stickers). Banner, Dusk, Phosphor, Paper and Mono were dropped.
- **Work section:** the thread of logo tiles. Eleven other layouts were tried and dropped
  (tiles, ledger, terminal log, spotlight, dated thread, thread with span bars, timeline,
  chart, pins). Under each role the row names the team and what he worked on there, not
  the city.

The mechanism is still there for the next comparison: add a switch to `Variant` in
`src/concepts/signal/variants.ts`, read it where it matters, and list more entries. The
switcher comes back by itself once there is more than one.

## The other switches (not in the gallery any more)

The switches below still work and their styles are still in the "Variations" block at the
end of `styles.css`; the one gallery entry uses Signal's values. They are unused and can
be deleted before the site ships.

| Switch | Values | What it changes |
|--------|--------|-----------------|
| `palette` | `cobalt`, `dusk`, `phosphor`, `paper`, `mono` | Neutral greys, the three hues, the floating forms, the page and grid colours |
| `hero` | `badge-right`, `badge-left`, `banner`, `portrait` | Badge right of the story, mirrored, a large hello across the top, or a framed photo instead of the badge |
| `photo` | `dither`, `lines` | How the photo on the badge is drawn: chunky Bayer-dither pixels with a field flowing through them, or a line halftone (`Figure.tsx`) |
| `field` | `dots`, `plus`, `lines` | The marks of the background grid that pings |
| `titles` | `serif`, `roman`, `sans`, `mono` | Section titles: serif italic, serif upright, tight sans, lowercase mono |
| `sections` | `side`, `stacked` | Sticky label beside each section, or label on top with full-width content (hackathons go five across) |
| `cards` | `sticker`, `caption` | The event on a hackathon card: a tilted sticker, or a plain caption line |

## Adding a palette

In `styles.css`, add a `.c-signal[data-palette="<name>"]` block and its
`.dark .c-signal[data-palette="<name>"]` partner. A palette sets:

- the neutral scale, by re-pointing `--slate-1…12` and `--slate-a3…a8` at another Radix
  grey (it flips with the theme on its own; import new scales in `src/shell/colors.css`);
- `--accent`, `--accent-text`, `--accent-soft`, `--accent-wash`, `--accent-select`,
  `--second`, `--second-wash`, `--third`;
- `--form-{a,b,c}-{deep,mid,light}` for the floating forms;
- `--bg`, `--surface`, `--signal`, `--signal-glow`, `--field-dot`, `--field-hot`,
  `--aurora`, `--shadow`.

Any token the light block sets must be set again in the dark block if the dark value
should differ: the two selectors tie with the base dark rule, so the later one wins.

## What Raghav has asked for (honour these in every variation)

- The page opens with a waving hand, "Hi, I'm", then "Raghav" as a signature. It has to
  look handwritten, like a real person's signature made with an ordinary pen (felt-tip or
  rollerball), not like a script font: a large R, fast slanted letters, a long flick off
  the v. It is drawn in `scripts/write-name.py` (path, hand speed, line weight) and is
  really written on the page: the ink appears in the order and at the pace the pen laid
  it down (`NameScript.tsx`), wet in the accent colour and drying to ink. The
  footer and the share image use the same signature. Don't swap it for a font or
  replace the writing with a wipe.
- The story then streams in word by word (`stream.tsx`), paced like speech. He liked this
  from the first version of the site; keep it.
- The story opens with what he does now, in one smooth line (he leads AI at Zealot; the
  name gets the terminal chip and no explanation or link), then how he got there, kept
  short: UT Dallas and the two internships in one paragraph, hackathons (11 wins) in
  one, then Speck and YC, which is the part to give room to. No durations, and no "I
  was CEO". Then open source and where to find him.
- No header: the floating nav is gone. The theme switch is a small button in the footer.
- The hackathon section is titled "Hackathon Dubs" and is a tight grid of small cards
  (three across; two on a phone), not big screenshots. The story only names a few events
  ("won 11 of them, including HackHarvard, CalHacks and the xAI Hackathon").
- Body text is set in Inter (he liked it on the site this one started from). Geist Mono
  stays for labels.
- Inline treatments in the story: only the companies and Zealot are dressed up, each as
  a small chip in that company's own style, all one size. Zealot is a terminal chip; UT
  Dallas is orange and green with a comet on hover; Amazon has its smile under the name;
  Anduril is a black plate in spaced capitals; Speck is navy scattered with specks; Y
  Combinator is the orange bar and black type of Hacker News. Hackathon names, tool
  names and the rest stay plain text. A fuller set that also dressed up phrases (a road
  with a car, a robot face, a viewfinder, sticker words, a batch tag, shell-path chips)
  was rejected as "way too overboard", and plain brand-tinted links were then not
  themed enough.
- Each company chip in the story makes its own entrance as it streams in ("Chips arriving" in
  `styles.css`). They move clips, transforms and colours only, so no line of text shifts.
- First person, plain, warm copy. All facts come from `src/data/profile.ts`.
- "cyber defense" gets a cyber-ey treatment (the terminal chip that decrypts).
- No stats at all: no star counters, language dots, download counts or "4 roles"
  tallies, and no star count in the prose either. The story just names a few of his
  tools (OpenTeam, Branchlet, gen-commit).
- The badge photo is stylised, not a plain photograph, and it moves when idle and when
  hovered. He asked for the dither to look like React Bits' "Dither" background
  (reactbits.dev/backgrounds/dither): chunky ordered-dither pixels, a few ink levels, slow
  waves flowing through. On hover a lens makes the pixels slightly finer and adds a
  washed-out, accent-tinted hint of the photo's colour. It must stay plainly dithered and
  unclear: he rejected a hover that erased pixels, one that showed the full photo, and
  one that was too sharp and too colourful. The lens has a dithered accent rim and a wake
  that fades back; a click sends a ring of the same treatment outward. The line halftone
  is the alternative (breathing lines, a scanner pass, lines that bend from the pointer).
  Stills and the tone map come from `scripts/stylize-photo.py`.
- The badge is spare: a small cut-out photo with no backdrop (`PERSON.cutout`), his name,
  "cyber defense · San Francisco", the barcode and the social icons. No "Builder" status
  and no Prev/Also rows. The badge itself stays 300 by 467.
- The story ends with a sentence that names his profiles in line, each with its icon in a
  tile next to the name ("You can find me on X, GitHub and LinkedIn."), X first because
  it is the easiest way to reach him. Not an icon-only row, and not a sentence about
  where he lives or the time.
- Nothing on the badge can be selected as text, and the badge is a physical thing
  (`swing.ts`): it hangs from the lanyard, sways when left alone, and can be dragged,
  swung and thrown. Reduced motion leaves it hanging still.
- Copy has been through a pass for AI-sounding phrasing (no "from X to Y" ranges, no
  "streamlining" or "intuitive"). Keep new copy that plain.
- Abstract, not floral.
- Must not look like antwi.dev.
- Tasteful over flashy, and it has to work on phone and desktop, light and dark.

## Checking a variation

With `pnpm dev` running:

```sh
node scripts/shoot.mjs <slug>                 # light
node scripts/shoot.mjs <slug> --scheme=dark   # dark
```

It writes screenshots to `.shots/<slug>/` and prints console errors, sideways overflow at
seven widths (all must be `0`) and broken images. Then `pnpm exec tsc -b` and
`pnpm exec eslint src scripts`.

The five earlier, unrelated concepts (console, broadsheet, dossier, bento, poster) are
kept out of the source tree in `.archive/concepts-round5.tgz` (not committed).
