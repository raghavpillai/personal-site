#!/usr/bin/env python3
"""Turns the cut-out photo on the badge into what Figure.tsx draws from:

  raghav-tone.png                 the photo as a small greyscale map, one pixel per dither
                                  cell, tones stretched to full range (the canvas dithers
                                  this live so waves can run through it)
  raghav-dither-{light,dark}.png  that map dithered once, as a still for before the canvas
                                  starts and for reduced motion
  raghav-lines-{light,dark}.png   a line halftone

The light-theme masks carry ink where the photo is dark, the dark-theme ones where it is
bright. The page paints them with CSS `mask-image`, so they take the palette's ink colour.

    python scripts/stylize-photo.py          # needs pillow and numpy

Reads public/content/me/raghav-cutout.webp and writes next to it.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent / "public/content/me"
SOURCE = ROOT / "raghav-cutout.webp"

COLS = 156        # the photo's width on the badge in CSS px
SCALE = 4         # the masks are saved at 4x so their edges stay crisp on dense screens
CELL = 2          # CSS px per dither cell
LEVELS = 4        # ink levels of the dither (none, two tints, solid)
LINE_PERIOD = 3   # CSS px between the halftone's lines
# These mirror PERSON.figure in src/data/profile.ts; change both together.

# The 8x8 Bayer matrix, as thresholds in 0..1.
BAYER = np.array([[0]])
for _ in range(3):
    BAYER = np.block([[4 * BAYER, 4 * BAYER + 2], [4 * BAYER + 3, 4 * BAYER + 1]])
BAYER = (BAYER + 0.5) / 64


def normalised(gray: np.ndarray, inside: np.ndarray) -> np.ndarray:
    """Stretches the tones inside the silhouette to the full 0..1 range."""
    low, high = np.percentile(gray[inside], [2, 98])
    return np.clip((gray - low) / (high - low), 0, 1)


def tone_map(image: Image.Image, rows: int) -> tuple[np.ndarray, np.ndarray]:
    """The photo at one pixel per dither cell: (tone 0..1, inside the silhouette)."""
    small = image.resize((COLS // CELL, rows // CELL), Image.LANCZOS)
    inside = np.asarray(small.split()[3]) > 127
    return normalised(np.asarray(small.convert("L"), float) / 255, inside), inside


def ordered(ink: np.ndarray) -> np.ndarray:
    """Ordered (Bayer) dithering of an ink amount 0..1 down to LEVELS levels, as 0..1."""
    height, width = ink.shape
    threshold = np.tile(BAYER, (height // 8 + 1, width // 8 + 1))[:height, :width]
    steps = LEVELS - 1
    return np.floor(np.clip(ink + (threshold - 0.5) / steps, 0, 1) * steps + 0.5) / steps


def dither(tone: np.ndarray, inside: np.ndarray) -> dict[str, np.ndarray]:
    block = np.ones((CELL * SCALE, CELL * SCALE), np.uint8)
    return {
        theme: np.kron((ordered(ink) * inside * 255).astype(np.uint8), block)
        for theme, ink in (("light", 1 - tone), ("dark", tone))
    }


def lines(image: Image.Image, rows: int) -> dict[str, np.ndarray]:
    big = image.resize((COLS * SCALE, rows * SCALE), Image.LANCZOS)
    alpha = np.asarray(big.split()[3], float) / 255
    gray = np.asarray(big.convert("L").filter(ImageFilter.GaussianBlur(SCALE * 0.8)), float) / 255
    gray = normalised(gray, alpha > 0.5)
    period = LINE_PERIOD * SCALE
    # Distance of each row from the centre of its band, 0 (centre) to 1 (edge).
    distance = np.abs((np.arange(rows * SCALE)[:, None] % period + 0.5) / period - 0.5) * 2
    out = {}
    for theme, weight in (("light", 1 - gray), ("dark", gray)):
        weight = 0.1 + 0.82 * weight  # always a hairline, never quite solid
        line = np.clip((weight - distance) * period / 2 + 0.5, 0, 1)
        out[theme] = (line * alpha * 255).astype(np.uint8)
    return out


def save(mask: np.ndarray, name: str) -> None:
    # Black with the mask as alpha: CSS masks read the alpha channel.
    image = Image.merge("LA", (Image.new("L", mask.shape[::-1], 0), Image.fromarray(mask, "L")))
    path = ROOT / name
    image.save(path, optimize=True)
    print(f"{path.name}: {image.width}x{image.height}, {path.stat().st_size / 1024:.1f} KB")


def main() -> None:
    image = Image.open(SOURCE).convert("RGBA")
    rows = round(COLS * image.height / image.width)
    rows -= rows % CELL

    tone, inside = tone_map(image, rows)
    tones = Image.merge("LA", (Image.fromarray((tone * 255).astype(np.uint8), "L"), Image.fromarray((inside * 255).astype(np.uint8), "L")))
    tones.save(ROOT / "raghav-tone.png", optimize=True)
    print(f"raghav-tone.png: {tones.width}x{tones.height} cells")

    for theme, mask in dither(tone, inside).items():
        save(mask, f"raghav-dither-{theme}.png")
    for theme, mask in lines(image, rows).items():
        save(mask, f"raghav-lines-{theme}.png")
    print(f"figure: {COLS}x{rows} CSS px")


if __name__ == "__main__":
    main()
