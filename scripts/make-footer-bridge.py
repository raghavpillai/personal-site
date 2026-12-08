#!/usr/bin/env python3
"""Prepares the photo behind the footer's picture of the Golden Gate Bridge.

The page draws the bridge in one-bit dots, and does the dithering itself, in the browser,
at whatever size the footer turns out to be (FooterBridge.tsx): a dithered picture cannot
be scaled, because that smears its dots. This script only gets the photo ready for that:
it keeps the band with the bridge in it and stretches the greys.

    python scripts/make-footer-bridge.py path/to/greyscale.png      # needs pillow

The source is the greyscale photo from langly.org/blog/posts/dithering (the left half of
original-greyscale.png). It is not kept in this repo. Writes public/assets/footer-bridge.webp.
"""
import sys
from pathlib import Path

from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "public/assets/footer-bridge.webp"
BAND = (0, 30, 795, 372)   # the part of the photo to keep: tower tops down to the pier
LEVELS = (34, 188)         # greys at or below the first become black, at or above the second white


def main() -> None:
    source = Image.open(sys.argv[1]).convert("RGBA")
    grey = Image.alpha_composite(Image.new("RGBA", source.size, "white"), source).convert("L").crop(BAND)
    # The photo's sky is a mid grey, which would dither to a field of dots as dense as the
    # bridge. Stretching the greys leaves the sky nearly clear and the steel nearly solid.
    low, high = LEVELS
    grey = grey.point(lambda v: max(0, min(255, round((v - low) * 255 / (high - low)))))
    grey.save(OUT, quality=68, method=6)
    print(OUT.name, grey.size, OUT.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
