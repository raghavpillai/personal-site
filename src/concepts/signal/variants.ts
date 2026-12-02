// The gallery's variations. Both open questions are settled: the look is "Signal" and the
// Work section is the thread of logo tiles, so the gallery holds a single entry and the
// shell hides its switcher. The mechanism is kept for the next thing worth comparing:
// add a switch to Variant, read it where it matters, and list more entries below. The
// switches that are here land on the root element as data-* attributes for styles.css.

export type Variant = {
  slug: string;
  name: string;
  /** What this one does, in a few words (shown in the switcher). */
  summary: string;
  /** Colours: neutrals, the three hues, and the "signal" colour of the cyber chip. */
  palette: "cobalt" | "phosphor" | "dusk" | "paper" | "mono";
  /** badge-right: the ID badge sits right of the story. badge-left: mirrored.
   *  banner: the hello line runs large across the top. portrait: a framed photo, no badge. */
  hero: "badge-right" | "badge-left" | "banner" | "portrait";
  /** How the photo on the badge is drawn: a 1-bit dither, or a line halftone. */
  photo: "dither" | "lines";
  /** The marks of the background grid that pings. */
  field: "dots" | "plus" | "lines";
  /** Section titles: serif italic, serif upright, tight sans, or lowercase mono. */
  titles: "serif" | "roman" | "sans" | "mono";
  /** side: a sticky label left of each section. stacked: the label on top, content full width. */
  sections: "side" | "stacked";
  /** How a hackathon card names its event: a tilted sticker, or a plain mono caption. */
  cards: "sticker" | "caption";
};

const SIGNAL = {
  palette: "cobalt",
  hero: "badge-right",
  photo: "dither",
  field: "dots",
  titles: "serif",
  sections: "side",
  cards: "sticker",
} as const;

export const VARIANTS: Variant[] = [{ slug: "signal", name: "Signal", summary: "the site", ...SIGNAL }];
