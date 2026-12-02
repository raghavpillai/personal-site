"""Writes "Raghav" as a signature, so the page can show it being signed.

Output: src/concepts/signal/nameStrokes.ts, holding
  - the finished ink as one outline, and
  - the same ink cut into small cells in the order the pen laid them down, each with the
    moment it appears. The page shows the cells one after another, then the outline.

This is not a font. The hand is drawn here, from three things:

  1. The path. Each pen stroke is a list of points the pen passes through (STROKES),
     written upright and then slanted. A smooth curve is run through them; a point marked
     "c" is a place where the pen stops and doubles back.
  2. The speed. A hand slows down in tight turns and runs fast along open curves (speed
     goes with curvature to the power -1/3), starts each stroke from rest, and either
     stops at the end or flicks off the paper still moving.
  3. The line. Modelled on the felt-tip and rollerball pens signatures are mostly made
     with: close to one width, a little heavier where the pen is slow or coming down
     toward the writer, a little lighter where it is fast or going up, a small blot where
     it lands, and a taper where it flicks off.

Needs: pip install numpy scipy shapely pillow
Run:   python scripts/write-name.py [--debug <dir>]
"""

import math
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter1d
from shapely import affinity
from shapely.geometry import MultiPolygon, Point, Polygon
from shapely.ops import unary_union

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src/concepts/signal/nameStrokes.ts"
TEXT = "Raghav"

# Units are thousandths of an em. Points are (x, y) with y up from the baseline, before
# the slant. "c" marks a turn-back; the last item says how the stroke ends: "stop" (the
# pen comes to rest) or "flick" (it leaves the paper moving).
STROKES = [
    # R: the stem, top to bottom.
    [(118, 700), (122, 610), (104, 360), (78, 110), (62, -46), "stop"],
    # R: in from the left, across the stem and over the top, the bowl, a small loop at the
    # waist, the leg, and straight on into a.
    [
        (-170, 420), (-50, 512), (110, 604), (290, 652), (420, 600), (440, 480), (340, 380), (200, 326), (116, 320),
        (98, 346), (136, 358), (200, 300), (276, 170), (352, 44), (424, -14), (492, 30), (562, 140), (612, 222),
        # a
        (570, 248), (500, 226), (440, 150), (438, 58), (480, 10), (534, 40), (592, 134), (628, 238, "c"),
        (618, 124), (630, 26), (672, -6), (730, 40), (806, 150), (858, 226),
        # g: the bowl, the tail, and up out of it
        (814, 254), (740, 228), (680, 150), (680, 60), (722, 14), (778, 46), (836, 146), (870, 240, "c"),
        (864, 80), (846, -130), (796, -300), (716, -362), (650, -306), (676, -200), (780, -84), (900, 24),
        # h: the tall loop, down the stem
        (1010, 210), (1094, 450), (1124, 620), (1100, 700), (1058, 650), (1044, 470), (1038, 220), (1034, -8, "c"),
        # h: back up and over the arch
        (1044, 104), (1080, 196), (1132, 234), (1176, 198), (1186, 104), (1196, 20), (1236, -6), (1300, 44), (1376, 150),
        (1420, 214),
        # a, left open at the top
        (1376, 236), (1306, 208), (1252, 138), (1254, 52), (1296, 10), (1348, 40), (1400, 122), (1428, 204), (1440, 222),
        (1446, 204), (1440, 110), (1452, 26), (1492, -2), (1540, 50), (1580, 150), (1600, 216),
        # v, and away
        (1626, 208), (1646, 110), (1672, 2, "c"), (1726, 110), (1766, 200), (1796, 240), (1840, 222), (1930, 226),
        (2090, 290), (2330, 400),
        "flick",
    ],
]
SLANT = 0.46  # how far a point moves right for each unit it sits above the baseline
RISE = 0.022  # a signature climbs a little as it goes
PEN = 31  # the line's usual width
PAD = 40

SAMPLE = 3.0  # distance between points of the worked path
CELLS = 150  # how many pieces the writing is shown in
LIFT_MS = 150  # a pen lift: this long, plus the time to cross the gap
WRITE_SPEED = 2400.0  # units per second on an open curve; only ratios matter in the end


def place(x, y):
    """A point as written: slanted, climbing, and with y running down the page."""
    return (x + (y + x * RISE) * SLANT, -(y + x * RISE))


def spline(points):
    """A centripetal Catmull-Rom curve through the points, as a dense polyline."""
    pts = np.array(points, dtype=float)
    if len(pts) < 2:
        return pts
    pts = np.vstack([2 * pts[0] - pts[1], pts, 2 * pts[-1] - pts[-2]])
    out = [pts[1]]
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[i + 1], pts[i + 2]
        t0 = 0.0
        t1 = t0 + max(1e-6, np.linalg.norm(p1 - p0)) ** 0.5
        t2 = t1 + max(1e-6, np.linalg.norm(p2 - p1)) ** 0.5
        t3 = t2 + max(1e-6, np.linalg.norm(p3 - p2)) ** 0.5
        steps = max(4, int(np.linalg.norm(p2 - p1) / 1.5))
        for t in np.linspace(t1, t2, steps + 1)[1:]:
            a1 = (t1 - t) / (t1 - t0) * p0 + (t - t0) / (t1 - t0) * p1
            a2 = (t2 - t) / (t2 - t1) * p1 + (t - t1) / (t2 - t1) * p2
            a3 = (t3 - t) / (t3 - t2) * p2 + (t - t2) / (t3 - t2) * p3
            b1 = (t2 - t) / (t2 - t0) * a1 + (t - t0) / (t2 - t0) * a2
            b2 = (t3 - t) / (t3 - t1) * a2 + (t - t1) / (t3 - t1) * a3
            out.append((t2 - t) / (t2 - t1) * b1 + (t - t1) / (t2 - t1) * b2)
    return np.array(out)


def resample(line, step):
    seg = np.linalg.norm(np.diff(line, axis=0), axis=1)
    along = np.concatenate([[0], np.cumsum(seg)])
    count = max(2, int(round(along[-1] / step)) + 1)
    targets = np.linspace(0, along[-1], count)
    return np.stack([np.interp(targets, along, line[:, k]) for k in (0, 1)], axis=1)


def trace(stroke):
    """One pen stroke: its path (y down, slanted), and for every point the time the pen
    reaches it and the width of the line there."""
    ending = stroke[-1]
    runs, run = [], []
    for point in stroke[:-1]:
        run.append(point[:2])
        if len(point) == 3 and point[2] == "c":  # a turn-back: the curve stops here and a new one starts
            runs.append(run)
            run = [point[:2]]
    runs.append(run)

    parts = []
    for points in runs:
        line = spline([place(x, y) for x, y in points])
        line = resample(line, SAMPLE)
        # A hand rounds everything off a little.
        smooth = np.stack([gaussian_filter1d(line[:, k], 2.5, mode="nearest") for k in (0, 1)], axis=1)
        smooth[0], smooth[-1] = line[0], line[-1]
        parts.append(resample(smooth, SAMPLE))

    path, speed, turn_at = [], [], []
    for index, line in enumerate(parts):
        d1 = np.gradient(line, axis=0)
        d2 = np.gradient(d1, axis=0)
        bend = np.abs(d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]) / (np.linalg.norm(d1, axis=1) ** 3 + 1e-9)
        bend = gaussian_filter1d(bend, 4, mode="nearest")
        pace = np.clip((bend * 260 + 0.12) ** (-1 / 3), 0.3, 1.9)
        # Each run starts and ends at a turn-back (nearly stopped) unless it is the very
        # start (from rest) or a flicked ending (still moving).
        along = np.arange(len(line)) * SAMPLE
        from_start = 1 - 0.78 * np.exp(-along / (46 if index else 34))
        last = index == len(parts) - 1
        if last and ending == "flick":
            to_end = 1 + 0.5 * np.exp(-(along[-1] - along) / 220)
        else:
            to_end = 1 - (0.7 if last else 0.78) * np.exp(-(along[-1] - along) / (30 if last else 46))
        pace = pace * from_start * to_end
        if path:
            turn_at.append(len(path))
            line, pace = line[1:], pace[1:]
        path.extend(line)
        speed.extend(pace)
    path = np.array(path)
    speed = gaussian_filter1d(np.array(speed), 5, mode="nearest")

    step = np.linalg.norm(np.diff(path, axis=0), axis=1)
    time = np.concatenate([[0], np.cumsum(step / (WRITE_SPEED * (speed[:-1] + speed[1:]) / 2))])

    # The line: heavier when slow and on the way down, lighter when fast and on the way up.
    heading = np.gradient(path, axis=0)
    down = heading[:, 1] / (np.linalg.norm(heading, axis=1) + 1e-9)  # +1 straight down the page
    down = gaussian_filter1d(down, 6, mode="nearest")
    slow = 1 - np.clip(speed / 1.5, 0, 1)
    width = PEN * (0.7 + 0.5 * slow + 0.24 * down)
    along = np.concatenate([[0], np.cumsum(step)])
    width *= 1 + 0.26 * np.exp(-along / 26)  # where the pen lands
    for index in turn_at:  # ink gathers where the pen doubles back
        width *= 1 + 0.12 * np.exp(-(((along - along[index]) / 22) ** 2))
    left = along[-1] - along
    if ending == "flick":
        width *= 0.2 + 0.8 * np.clip(left / 330, 0, 1) ** 0.75
    else:
        width *= 1 + 0.1 * np.exp(-left / 20)
    width = gaussian_filter1d(width, 4, mode="nearest")
    return path, time, width


def ink(path, width, start, end):
    """The ink between two points of a stroke: discs joined by the bands between them."""
    shapes = []
    for i in range(start, end):
        a, b = path[i], path[i + 1]
        ra, rb = width[i] / 2, width[i + 1] / 2
        shapes.append(Point(a).buffer(ra, 8))
        length = math.hypot(*(b - a))
        if length > 1e-6:
            nx, ny = (b[1] - a[1]) / length, (a[0] - b[0]) / length
            shapes.append(Polygon([(a[0] + nx * ra, a[1] + ny * ra), (b[0] + nx * rb, b[1] + ny * rb), (b[0] - nx * rb, b[1] - ny * rb), (a[0] - nx * ra, a[1] - ny * ra)]))
    shapes.append(Point(path[end]).buffer(width[end] / 2, 8))
    return unary_union(shapes)


def path_data(shape, tolerance):
    """A shape as SVG path data (even-odd: holes are rings of their own)."""
    shape = shape.simplify(tolerance)
    polygons = shape.geoms if isinstance(shape, MultiPolygon) else [shape]
    out = []
    for polygon in polygons:
        for ring in [polygon.exterior, *polygon.interiors]:
            points = [(round(x), round(y)) for x, y in ring.coords[:-1]]
            points = [p for i, p in enumerate(points) if p != points[i - 1]]
            if len(points) < 3:
                continue
            data, (px, py) = f"M{points[0][0]} {points[0][1]}", points[0]
            for x, y in points[1:]:  # relative moves keep the numbers short
                dx, dy = x - px, y - py
                data += f"l{dx} {dy}" if dy < 0 else f"l{dx} {dy}"
                px, py = x, y
            out.append(data.replace(" -", "-") + "z")
    return "".join(out)


def main():
    debug = Path(sys.argv[sys.argv.index("--debug") + 1]) if "--debug" in sys.argv else None
    strokes = [trace(stroke) for stroke in STROKES]

    # One clock for the whole signature: strokes in order, with a lift between them.
    clock, begins = 0.0, []
    for index, (path, time, _) in enumerate(strokes):
        if index:
            gap = math.hypot(*(path[0] - strokes[index - 1][0][-1]))
            clock += LIFT_MS / 1000 + gap / (WRITE_SPEED * 2.2)
        begins.append(clock)
        clock += time[-1]
    total = clock

    whole = unary_union([ink(path, width, 0, len(path) - 1) for path, _, width in strokes])
    min_x, min_y, max_x, max_y = whole.bounds
    box = (math.floor(min_x - PAD), math.floor(min_y - PAD), math.ceil(max_x + PAD), math.ceil(max_y + PAD))

    cells = []
    for (path, time, width), begin in zip(strokes, begins):
        count = max(1, round(CELLS * time[-1] / sum(s[1][-1] for s in strokes)))
        edges = np.searchsorted(time, np.linspace(0, time[-1], count + 1))
        edges[0], edges[-1] = 0, len(path) - 1
        for a, b in zip(edges[:-1], edges[1:]):
            if b <= a:
                continue
            back = max(0, a - 2)  # overlap the cell before, so no seam shows between them
            cells.append(((begin + time[a]) / total, path_data(ink(path, width, back, b), 0.6)))

    # The name ends where the last letter does; the flick runs on past it.
    advance = float(strokes[-1][0][:, 0].max()) - 330

    lines = [
        "// Generated by scripts/write-name.py; do not edit by hand.",
        f'// "{TEXT}" as a signature: the finished ink, and the same ink in the order it was written.',
        "// Lengths are in thousandths of an em, with the origin at the start of the baseline.",
        "export const NAME_SCRIPT = {",
        f'  text: "{TEXT}",',
        f"  advance: {advance / 1000:.3f},",
        f"  box: {{ x: {box[0] / 1000:.3f}, y: {box[1] / 1000:.3f}, width: {(box[2] - box[0]) / 1000:.3f}, height: {(box[3] - box[1]) / 1000:.3f} }},",
        f'  viewBox: "{box[0]} {box[1]} {box[2] - box[0]} {box[3] - box[1]}",',
        f"  seconds: {total:.2f},",
        f'  outline: "{path_data(whole, 0.45)}",',
        "  // Each cell: when it appears, as a share of the whole, and its shape.",
        "  cells: [",
        *[f'    [{at:.4f}, "{d}"],' for at, d in cells],
        "  ] as [number, string][],",
        "};",
        "",
    ]
    OUT.write_text("\n".join(lines))
    print(f"{OUT.relative_to(ROOT)}: {OUT.stat().st_size} bytes, {len(cells)} cells, {total:.2f}s, box {box}, advance {advance:.0f}")

    if debug:
        from PIL import Image, ImageDraw

        debug.mkdir(parents=True, exist_ok=True)
        scale = 0.6
        size = (int((box[2] - box[0]) * scale), int((box[3] - box[1]) * scale))

        def draw(shape, canvas, colour):
            polygons = shape.geoms if isinstance(shape, MultiPolygon) else [shape]
            for polygon in polygons:
                moved = affinity.scale(affinity.translate(polygon, -box[0], -box[1]), scale * 4, scale * 4, origin=(0, 0))
                canvas.polygon(list(moved.exterior.coords), fill=colour)
                for hole in moved.interiors:
                    canvas.polygon(list(hole.coords), fill="white")

        big = Image.new("RGB", (size[0] * 4, size[1] * 4), "white")
        draw(whole, ImageDraw.Draw(big), "#1c2024")
        big.resize(size, Image.LANCZOS).save(debug / "name.png")
        # A filmstrip: the signature at eight moments.
        frames = []
        for share in (0.08, 0.2, 0.33, 0.46, 0.6, 0.74, 0.88, 1.0):
            frame = Image.new("RGB", (size[0] * 4, size[1] * 4), "white")
            canvas = ImageDraw.Draw(frame)
            for (path, time, width), begin in zip(strokes, begins):
                upto = int(np.searchsorted(time, share * total - begin))
                if upto > 1:
                    draw(ink(path, width, 0, min(upto, len(path) - 1)), canvas, "#1c2024")
            frames.append(frame.resize((size[0] // 2, size[1] // 2), Image.LANCZOS))
        strip = Image.new("RGB", (frames[0].width * 4, frames[0].height * 2), "white")
        for index, frame in enumerate(frames):
            strip.paste(frame, ((index % 4) * frame.width, (index // 4) * frame.height))
        strip.save(debug / "film.png")
        # The page's own size, to judge it as it will be seen.
        small = big.resize((int((box[2] - box[0]) * 0.0825 * 2), int((box[3] - box[1]) * 0.0825 * 2)), Image.LANCZOS)
        small.save(debug / "name-small.png")


if __name__ == "__main__":
    main()
