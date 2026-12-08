#!/usr/bin/env python3
"""Draws the footer's picture: the Golden Gate Bridge in one-bit dots.

A dithered picture cannot be scaled, because that smears its dots. So this makes one
picture per screen density from a greyscale photo, each dithered at its own size
(Floyd-Steinberg), with one dot per device pixel. The dots are black and everything
else is clear; the stylesheet turns them white on the dark page.

    python scripts/make-footer-bridge.py path/to/greyscale.png      # needs pillow

The source is the greyscale photo from langly.org/blog/posts/dithering (the left half
of original-greyscale.png). It is not kept in this repo. Writes
public/assets/footer-bridge-{1,2,3}x.png.
"""
import sys
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "public/assets"
BAND = (0, 30, 795, 372)   # the part of the photo to keep: tower tops down to the pier
SIZE = (252, 108)          # the picture's size on the page, in CSS pixels
LEVELS = (34, 188)         # greys at or below the first become black, at or above the second white


def dither(grey: Image.Image) -> Image.Image:
    """Floyd-Steinberg: each pixel becomes black or white, and what that rounding lost
    is handed on to the neighbours not yet visited."""
    w, h = grey.size
    pixel = grey.load()
    cell = [[float(pixel[x, y]) for x in range(w)] for y in range(h)]
    out = Image.new("LA", (w, h), (0, 0))
    put = out.putpixel
    for y in range(h):
        for x in range(w):
            old = cell[y][x]
            new = 255.0 if old >= 128 else 0.0
            if not new:
                put((x, y), (0, 255))
            err = (old - new) / 16
            if x + 1 < w:
                cell[y][x + 1] += err * 7
            if y + 1 < h:
                if x:
                    cell[y + 1][x - 1] += err * 3
                cell[y + 1][x] += err * 5
                if x + 1 < w:
                    cell[y + 1][x + 1] += err
    return out


def main() -> None:
    source = Image.open(sys.argv[1]).convert("RGBA")
    grey = Image.alpha_composite(Image.new("RGBA", source.size, "white"), source).convert("L").crop(BAND)
    # The photo's sky is a mid grey, which would dither to a field of dots as dense as the
    # bridge. Stretching the greys leaves the sky nearly clear and the steel nearly solid.
    low, high = LEVELS
    grey = grey.point(lambda v: max(0, min(255, round((v - low) * 255 / (high - low)))))
    for density in (1, 2, 3):
        size = (SIZE[0] * density, SIZE[1] * density)
        picture = dither(grey.resize(size, Image.LANCZOS)).convert("RGBA").quantize(colors=2, dither=Image.NONE)
        path = OUT / f"footer-bridge-{density}x.png"
        picture.save(path, optimize=True)
        print(path.name, size, path.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
