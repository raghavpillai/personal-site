#!/usr/bin/env python3
"""Draws the favicon: my head from the cut-out photo, lightly dithered, on a flat tile.

The head is shrunk to a small grid (one cell per pixel of the smallest icon), reduced to a
handful of its own colours with an ordered dither, and scaled back up without smoothing so
the cells stay crisp at every size.

    python scripts/make-favicon.py          # needs pillow

Reads public/content/me/raghav-cutout.webp. Writes public/favicon.ico and the PNGs in
public/open-graph/ that index.html and the manifest point at.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent / "public"
SOURCE = ROOT / "content/me/raghav-cutout.webp"

TILE = (214, 224, 255)   # the tile behind the head
CROP = 164               # side of the square cut from the photo, in its pixels
CENTRE = (152, 70)       # where the middle of that square sits (between the eyes, roughly)
COLOURS = 12             # colours the head is reduced to; fewer means a heavier dither
SPREAD = 52              # how far the dither pushes a colour (0 would be flat posterising)
RADIUS = 0.24            # corner radius of the rounded icons, as a share of the side

# The 4x4 Bayer matrix, as offsets in -0.5..0.5.
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def head() -> Image.Image:
    """The head and shoulders, square, on a transparent ground."""
    cut = Image.open(SOURCE).convert("RGBA")
    square = Image.new("RGBA", (CROP, CROP), (0, 0, 0, 0))
    square.alpha_composite(cut, (CROP // 2 - CENTRE[0], CROP // 2 - CENTRE[1]))
    return square


def dithered(cells: int) -> Image.Image:
    """The head on its tile at `cells` x `cells`, one dither cell per pixel."""
    small = head().resize((cells, cells), Image.LANCZOS)
    inside = small.split()[3]
    colour = ImageEnhance.Color(ImageEnhance.Contrast(small.convert("RGB")).enhance(1.1)).enhance(1.12)

    # The palette comes from the head alone, so the tile never bleeds into it.
    only = Image.new("RGB", (cells, cells), (128, 128, 128))
    only.paste(colour, mask=inside.point(lambda a: 255 if a > 200 else 0))
    flat = only.quantize(colors=COLOURS, method=Image.MEDIANCUT, dither=Image.NONE).getpalette()[: COLOURS * 3]
    palette = [tuple(flat[i : i + 3]) for i in range(0, len(flat), 3)]

    out = Image.new("RGB", (cells, cells), TILE)
    for y in range(cells):
        for x in range(cells):
            if inside.getpixel((x, y)) < 128:
                continue
            push = ((BAYER[y % 4][x % 4] + 0.5) / 16 - 0.5) * SPREAD
            want = tuple(channel + push for channel in colour.getpixel((x, y)))
            out.putpixel((x, y), min(palette, key=lambda c: sum((c[i] - want[i]) ** 2 for i in range(3))))
    return out


def icon(size: int, cells: int, rounded: bool) -> Image.Image:
    image = dithered(cells).resize((size, size), Image.NEAREST).convert("RGBA")
    if rounded:
        # Drawn large and shrunk, so the corners are smooth.
        mask = Image.new("L", (size * 4, size * 4), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, size * 4 - 1, size * 4 - 1), radius=size * 4 * RADIUS, fill=255)
        image.putalpha(mask.resize((size, size), Image.LANCZOS))
    return image


def main() -> None:
    out = ROOT / "open-graph"
    # (file, size in px, dither cells across, rounded corners). Phones and the manifest
    # round the corners themselves, so those are full squares.
    for name, size, cells, rounded in [
        ("icon-32.png", 32, 32, True),
        ("icon.png", 96, 48, True),
        ("apple-icon.png", 180, 60, False),
        ("icon-192.png", 192, 64, False),
        ("icon-512.png", 512, 64, False),
    ]:
        icon(size, cells, rounded).save(out / name, optimize=True)

    # favicon.ico for anything that asks for it by name. 16px is too few cells to dither
    # a face into, so that one is the 32px icon shrunk.
    small = icon(32, 32, True)
    icon(48, 48, True).save(
        ROOT / "favicon.ico",
        format="ICO",
        append_images=[small, small.resize((16, 16), Image.LANCZOS)],
        sizes=[(48, 48), (32, 32), (16, 16)],
    )
    print("wrote favicon.ico and the icon PNGs")


if __name__ == "__main__":
    main()
