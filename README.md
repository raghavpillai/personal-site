# raghav.sh (React + Vite)

Raghav Pillai's personal homepage. It is one design ("Signal"). It was picked from a
gallery of close variations; that gallery now holds a single entry, so its switcher is
hidden. Adding a second entry to `src/concepts/signal/variants.ts` brings the switcher
(← / →, swipe, the pill at the bottom, `?c=<slug>`) back.

`VARIATIONS.md` lists the switches each variation flips and how to mix them or add one.
To ship one as the real site, put it first in `src/concepts/signal/variants.ts` and drop
the shell's switcher.

## Run

```sh
pnpm install
pnpm dev                    # http://localhost:5173 (hot reload)
pnpm build && pnpm preview  # http://127.0.0.1:5181 (prerendered)
```

The intro plays once per browser session: the hand waves, "Raghav" is written stroke by
stroke, then the story streams in word by word (about fourteen seconds in all). The
Fast-forward button at the bottom of the window runs it at six times the speed, and
scrolling, a key or a click shows the rest at once. To replay it, open a new tab or run
`sessionStorage.clear()` and reload. Clicking the name writes it again at any time. The
intro never plays with reduced motion on.

## Layout of the repo

- `src/concepts/signal/`: the homepage. `variants.ts` lists the variations; the
  "Variations" block at the end of `styles.css` styles them. Every CSS selector is scoped
  under `.c-signal`.
- `src/shell/`: the gallery. `Shell.tsx` hosts one variation at a time and handles the
  arrow keys, swipes and the switcher pill; `shell.css` holds the fonts and the pill.
- `src/data/profile.ts`: all the facts (jobs, hackathons, tools, socials).
- `src/shared/`: small pieces (live San Francisco time, theme toggle, icons, logo paths).

## Scripts

- `node scripts/shoot.mjs <slug> [--scheme=dark]`: with `pnpm dev` running, screenshots
  a variation on desktop and phone into `.shots/<slug>/` and reports console errors,
  sideways overflow at seven widths and broken images.
- `pnpm icons`: with `pnpm preview` running, re-renders `public/open-graph/*`.
- `python scripts/write-name.py`: regenerates `src/concepts/signal/nameStrokes.ts`, the
  signature. It is drawn in that script, not taken from a font: the pen's path, how fast
  the hand moves along it, and the line a felt-tip or rollerball would leave. Only needed
  to change the signature; its Python dependencies are listed at the top of the file.
- `python scripts/stylize-photo.py`: regenerates what the badge photo is drawn from (a
  tone map, plus dither and line-halftone stills, all in `public/content/me/`) from the
  cut-out. Only needed if the photo changes; it needs pillow and numpy.

Fonts (all open-licensed, self-hosted in `public/fonts`): Inter, Geist Mono,
Instrument Serif.

Before deploying: remove `<meta name="robots" content="noindex">` from `index.html`.
