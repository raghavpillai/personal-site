import { useEffect, useRef, type CSSProperties } from "react";
import { PERSON } from "../../data/profile";
import { useIsDark } from "../../shared/theme";

// The photo on the badge, redrawn as marks. Two styles:
//
//   dither  chunky ordered-dither pixels (an 8x8 Bayer matrix, four ink levels) with a
//           slow field of warped noise flowing through them, in the manner of React Bits'
//           "Dither" background. The pointer carries a lens that develops the pixels a
//           little: inside it they are three-quarters the size and take on some of the
//           photo's colour (dithered to three levels a channel, washed out and tinted
//           with the accent), so it is richer but still plainly a dither, not the photo.
//           Its edge wobbles with the
//           field and breaks up along the Bayer pattern, rimmed in the accent colour,
//           and it leaves a wake that fades back. A click sends a ring of the same
//           colour out through the figure.
//   lines   a line halftone. The lines breathe, a scanner bar runs down them every few
//           seconds, they bend away from the pointer, and a click ripples them.
//
// Everything is drawn from files made by scripts/stylize-photo.py. CSS paints a still
// version from mask images first; the canvas takes over once it has drawn a frame. With
// reduced motion the canvas never starts and the still stays.

export type FigureStyle = "dither" | "lines";

const { width: W, height: H, scale: SCALE, cell: CELL, levels: LEVELS, linePeriod: PERIOD } = PERSON.figure;

const PAD = 24; // room around the figure for lines pushed out of place (none below it)
const FRAME_MS = 1000 / 30; // at rest the dither flows slowly; 30 frames a second is plenty

// ── dither ──
const WAVE = { frequency: 3, gain: 0.3, zoom: 1.5, idle: { speed: 0.08, depth: 0.55 }, hover: { speed: 0.16, depth: 0.85 } };
const LENS = { radius: 31, soft: 13, wobble: 20, follow: 70, wake: 380 }; // px, px, px, ms, ms
// Inside the lens: cells this fraction of the resting size, each colour channel dithered
// to this many levels. Kept coarse and muted on purpose: it should stay a dither, with a
// hint of the photo's colour, washed toward the card (opacity) and tinted with the accent.
const COLOUR = { cell: 0.75, levels: 3, saturation: 0.85, contrast: 1, opacity: 0.74, tint: 0.2 };
const RIM = 0.14; // how far outside the lens's edge the accent rim reaches (in reveal units)
const RING = { ms: 1100, speed: 175, width: 10 }; // a click's ring: life, px per life, px

// ── lines ──
const REACH = 36; // how far the pointer's push reaches (px)
const PUSH = 10; // how far it pushes
const SCAN_EVERY = 5200; // ms between idle scans
const SCAN_MS = 1500;
const SCAN_WIDTH = 9; // the scanner bar's softness (px)
const RIPPLE_MS = 1300;
const LINE_STEP = 2; // px between the points of a halftone line

/** The 8x8 Bayer matrix as thresholds in 0..1, built by the usual doubling. */
const BAYER = (() => {
  let matrix = [[0]];
  for (let step = 0; step < 3; step++) {
    const size = matrix.length;
    const next = Array.from({ length: size * 2 }, () => new Array<number>(size * 2));
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const value = matrix[y][x] * 4;
        next[y][x] = value;
        next[y][x + size] = value + 2;
        next[y + size][x] = value + 3;
        next[y + size][x + size] = value + 1;
      }
    }
    matrix = next;
  }
  return Float32Array.from(matrix.flat(), (value) => (value + 0.5) / 64);
})();

// Gradient noise (Perlin's, two dimensions) over a shuffled table of 256 directions.
const PERM = (() => {
  const table = Array.from({ length: 256 }, (_, index) => index);
  let seed = 20261128;
  for (let index = 255; index > 0; index--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const other = seed % (index + 1);
    [table[index], table[other]] = [table[other], table[index]];
  }
  return Uint8Array.from({ length: 512 }, (_, index) => table[index & 255]);
})();
const DIRECTION_X = Float32Array.from({ length: 256 }, (_, index) => Math.cos((index / 256) * Math.PI * 2));
const DIRECTION_Y = Float32Array.from({ length: 256 }, (_, index) => Math.sin((index / 256) * Math.PI * 2));
const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const corner = (hash: number, x: number, y: number) => DIRECTION_X[hash] * x + DIRECTION_Y[hash] * y;
function noise(x: number, y: number) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const xi = x0 & 255;
  const yi = y0 & 255;
  const u = fade(fx);
  const top = corner(PERM[PERM[xi] + yi], fx, fy) * (1 - u) + corner(PERM[PERM[xi + 1] + yi], fx - 1, fy) * u;
  const bottom = corner(PERM[PERM[xi] + yi + 1], fx, fy - 1) * (1 - u) + corner(PERM[PERM[xi + 1] + yi + 1], fx - 1, fy - 1) * u;
  return (top + (bottom - top) * fade(fy)) * 1.6;
}
/** Four octaves of folded noise: soft ridges. */
function ridges(x: number, y: number) {
  let sum = 0;
  let gain = 1;
  for (let octave = 0; octave < 4; octave++) {
    sum += gain * Math.abs(noise(x, y));
    x *= WAVE.frequency;
    y *= WAVE.frequency;
    gain *= WAVE.gain;
  }
  return sum;
}
/** The flowing field: ridges warped by a second copy of themselves that drifts with time. */
const flow = (x: number, y: number, drift: number) => {
  const warp = ridges(x - drift, y - drift);
  return ridges(x + warp, y + warp);
};

type Marks =
  | { kind: "dither"; columns: number; rows: number; tone: Float32Array; inside: Uint8Array; reveal: Float32Array; colour: HTMLCanvasElement }
  | { kind: "lines"; rows: Float32Array[] };

async function loadImage(src: string) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

async function readImage(src: string) {
  const image = await loadImage(src);
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("no 2d context");
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

/** The tone map: one pixel per dither cell, grey = tone, alpha = inside the silhouette. */
/** The photo at one pixel per lens cell, each colour channel dithered down to
 *  COLOUR.levels with the same Bayer pattern. This is what the lens shows. */
function colourDither(photo: HTMLImageElement, dpr: number) {
  // A whole number of device pixels per cell, so the cells stay square and crisp.
  const cell = Math.max(1, Math.round(CELL * COLOUR.cell * dpr)) / dpr;
  const columns = Math.round(W / cell);
  const rows = Math.round(H / cell);
  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("no 2d context");
  context.imageSmoothingQuality = "high";
  context.drawImage(photo, 0, 0, columns, rows);
  const image = context.getImageData(0, 0, columns, rows);
  const pixels = image.data;
  const steps = COLOUR.levels - 1;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const at = (y * columns + x) * 4;
      const nudge = (BAYER[(y & 7) * 8 + (x & 7)] - 0.5) / steps;
      const grey = (0.299 * pixels[at] + 0.587 * pixels[at + 1] + 0.114 * pixels[at + 2]) / 255;
      for (let channel = 0; channel < 3; channel++) {
        const rich = (grey + (pixels[at + channel] / 255 - grey) * COLOUR.saturation - 0.5) * COLOUR.contrast + 0.5;
        pixels[at + channel] = (Math.floor(Math.min(1, Math.max(0, rich + nudge)) * steps + 0.5) / steps) * 255;
      }
      pixels[at + 3] = pixels[at + 3] > 127 ? 255 : 0;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

function ditherMarks(map: ImageData, photo: HTMLImageElement, dpr: number): Marks {
  const cells = map.width * map.height;
  const tone = new Float32Array(cells);
  const inside = new Uint8Array(cells);
  for (let index = 0; index < cells; index++) {
    tone[index] = map.data[index * 4] / 255;
    inside[index] = map.data[index * 4 + 3] > 127 ? 1 : 0;
  }
  return { kind: "dither", columns: map.width, rows: map.height, tone, inside, reveal: new Float32Array(cells), colour: colourDither(photo, dpr) };
}

/** The thickness of each halftone line along its length, measured off the lines mask. */
function lineMarks(mask: ImageData): Marks {
  const rows: Float32Array[] = [];
  const band = PERIOD * SCALE;
  for (let top = 0; top < mask.height; top += band) {
    const row = new Float32Array(Math.floor(W / LINE_STEP) + 1);
    for (let index = 0; index < row.length; index++) {
      const column = Math.min(mask.width - 1, index * LINE_STEP * SCALE);
      let sum = 0;
      for (let y = top; y < Math.min(mask.height, top + band); y++) sum += mask.data[(y * mask.width + column) * 4 + 3];
      row[index] = sum / 255 / SCALE;
    }
    rows.push(row);
  }
  return { kind: "lines", rows };
}

export function Figure({ label, style }: { label: string; style: FigureStyle }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const dark = useIsDark();
  const { figure } = PERSON;
  const still = figure[style];

  useEffect(() => {
    const canvas = ref.current;
    const holder = canvas?.parentElement;
    const context = canvas?.getContext("2d");
    if (!canvas || !holder || !context) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const badge = canvas.closest<HTMLElement>(".badge") ?? holder;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round((W + PAD * 2) * dpr);
    canvas.height = Math.round((H + PAD) * dpr);

    let marks: Marks | null = null;
    let ink = "#000";
    let accent = "#000";
    let frame = 0;
    let timer = 0;
    let visible = true;
    let disposed = false;
    let last = 0;
    let drift = 0;
    let busy = false;

    const pointer = { x: 0, y: 0, over: false, strength: 0 };
    const lens = { x: 0, y: 0 };
    let ripples: { x: number; y: number; start: number }[] = [];
    let scanStart = -Infinity;
    const scanRow = new Float32Array(H + 1);

    const drawDither = (now: number, elapsed: number, field: Extract<Marks, { kind: "dither" }>) => {
      const depth = WAVE.idle.depth + (WAVE.hover.depth - WAVE.idle.depth) * pointer.strength;
      const steps = LEVELS - 1;
      const levels = Array.from({ length: steps }, () => new Path2D());
      const rim = new Path2D();
      const developed = new Path2D();
      let any = false;
      ripples = ripples.filter((ripple) => now - ripple.start < RING.ms);

      // The lens trails the pointer a little, grows as the hover eases in, and what it
      // has developed fades back over LENS.wake.
      const follow = 1 - Math.exp(-elapsed / LENS.follow);
      lens.x += (pointer.x - lens.x) * follow;
      lens.y += (pointer.y - lens.y) * follow;
      const radius = LENS.radius * pointer.strength;
      const fade = Math.exp(-elapsed / LENS.wake);

      for (let row = 0; row < field.rows; row++) {
        const y = (row + 0.5) * CELL;
        for (let column = 0; column < field.columns; column++) {
          const index = row * field.columns + column;
          if (!field.inside[index]) continue;
          const x = (column + 0.5) * CELL;
          const wave = flow((x / H) * WAVE.zoom, (y / H) * WAVE.zoom, drift);
          const threshold = BAYER[(row & 7) * 8 + (column & 7)];

          // How developed this cell is: 1 inside the lens (whose edge wobbles with the
          // field) or on a click's ring, fading where they have been.
          let target = 0;
          if (radius > 1) {
            const distance = Math.hypot(x - lens.x, y - lens.y) + (wave - 0.45) * LENS.wobble;
            target = Math.min(1, Math.max(0, (radius - distance) / LENS.soft + 0.5));
          }
          for (const ripple of ripples) {
            const age = (now - ripple.start) / RING.ms;
            const distance = Math.hypot(x - ripple.x, y - ripple.y);
            target = Math.max(target, (1 - age * age) * Math.exp(-(((distance - age * RING.speed) / RING.width) ** 2)));
          }
          const reveal = Math.max(field.reveal[index] * fade, target);
          field.reveal[index] = reveal;

          // The same Bayer pattern decides where the colour shows through, so the lens's
          // edge is itself dithered; the cells just short of it take the accent colour.
          if (reveal > 0.02) {
            const edge = 0.1 + 0.8 * threshold;
            if (reveal > edge) {
              developed.rect(column * CELL, row * CELL, CELL, CELL);
              any = true;
              continue;
            }
            if (reveal > edge - RIM) {
              rim.rect(column * CELL, row * CELL, CELL, CELL);
              continue;
            }
          }

          // Ink is the photo's darkness on the light card, its brightness on the dark one,
          // and the flowing field leans on it.
          const amount = (dark ? field.tone[index] : 1 - field.tone[index]) + (wave - 0.5) * depth;
          const level = Math.floor(Math.min(1, Math.max(0, amount + (threshold - 0.5) / steps)) * steps + 0.5);
          if (level > 0) levels[level - 1].rect(column * CELL, row * CELL, CELL, CELL);
        }
      }

      context.setTransform(dpr, 0, 0, dpr, PAD * dpr, PAD * dpr);
      context.clearRect(-PAD, -PAD, W + PAD * 2, H + PAD);
      context.fillStyle = ink;
      levels.forEach((path, index) => {
        context.globalAlpha = (index + 1) / steps;
        context.fill(path);
      });
      context.globalAlpha = 1;
      context.fillStyle = accent;
      context.fill(rim);
      if (any) {
        context.save();
        context.clip(developed);
        context.imageSmoothingEnabled = false;
        context.globalAlpha = COLOUR.opacity;
        context.drawImage(field.colour, 0, 0, W, H);
        context.globalAlpha = COLOUR.tint;
        context.fillStyle = accent;
        context.fillRect(0, 0, W, H);
        context.restore();
      }
      return any;
    };

    const drawLines = (now: number, field: Extract<Marks, { kind: "lines" }>) => {
      ripples = ripples.filter((ripple) => now - ripple.start < RIPPLE_MS);
      const scanning = now - scanStart < SCAN_MS;
      const bar = scanning ? -SCAN_WIDTH * 3 + ((now - scanStart) / SCAN_MS) * (H + SCAN_WIDTH * 6) : 0;
      for (let y = 0; y <= H; y++) scanRow[y] = scanning ? Math.exp(-(((y - bar) / SCAN_WIDTH) ** 2)) : 0;

      // How far a point at (x, y) is pushed up or down by the pointer and by ripples.
      const lift = (x: number, y: number) => {
        let dy = 0;
        if (pointer.strength > 0) {
          const vx = x - pointer.x;
          const vy = y - pointer.y;
          const distance = Math.hypot(vx, vy) || 1;
          if (distance < REACH) dy += (vy * pointer.strength * PUSH * (1 - distance / REACH) ** 2) / distance;
        }
        for (const ripple of ripples) {
          const age = (now - ripple.start) / RIPPLE_MS;
          const vy = y - ripple.y;
          const distance = Math.hypot(x - ripple.x, vy) || 1;
          dy += (vy * 7 * (1 - age) * Math.exp(-(((distance - age * 190) / 11) ** 2))) / distance;
        }
        return dy;
      };

      context.setTransform(dpr, 0, 0, dpr, PAD * dpr, PAD * dpr);
      context.clearRect(-PAD, -PAD, W + PAD * 2, H + PAD);
      context.fillStyle = ink;
      context.beginPath();
      const wave = now * 0.0014;
      const offsets = new Float32Array(Math.floor(W / LINE_STEP) + 1);
      field.rows.forEach((row, line) => {
        const centre = line * PERIOD + PERIOD / 2;
        const scan = scanRow[Math.min(H, Math.round(centre))];
        const thin = 1 - scan * 0.6;
        for (let index = 0; index < row.length; index++) {
          const x = index * LINE_STEP;
          // The lines breathe a little all the time.
          offsets[index] = centre + lift(x, centre) + 0.55 * Math.sin(x * 0.06 + line * 0.45 + wave) + scan * 1.4;
        }
        for (let index = 0; index < row.length; index++) {
          const y = offsets[index] - (row[index] * thin) / 2;
          if (index === 0) context.moveTo(0, y);
          else context.lineTo(index * LINE_STEP, y);
        }
        for (let index = row.length - 1; index >= 0; index--) context.lineTo(index * LINE_STEP, offsets[index] + (row[index] * thin) / 2);
        context.closePath();
      });
      context.fill();
    };

    const draw = (now: number) => {
      frame = 0;
      if (!marks || disposed) return;
      schedule();
      // Full speed while something is being touched, a calmer rate otherwise.
      if (!busy && now - last < FRAME_MS - 2) return;
      const elapsed = Math.min(100, last ? now - last : FRAME_MS);
      last = now;

      // Ease the hover in and out; the dither's field drifts faster while hovered.
      pointer.strength += ((pointer.over ? 1 : 0) - pointer.strength) * 0.14;
      if (!pointer.over && pointer.strength < 0.004) pointer.strength = 0;
      drift += (elapsed / 1000) * (WAVE.idle.speed + (WAVE.hover.speed - WAVE.idle.speed) * pointer.strength);

      if (marks.kind === "dither") busy = drawDither(now, elapsed, marks) || pointer.strength > 0;
      else drawLines(now, marks);
    };

    const schedule = () => {
      if (!frame && visible && !disposed && !document.hidden) frame = requestAnimationFrame(draw);
    };
    const scan = () => {
      if (performance.now() - scanStart >= SCAN_MS) scanStart = performance.now();
    };
    const idle = () => {
      scan();
      timer = window.setTimeout(idle, SCAN_EVERY);
    };

    // The badge swings and can be turned in the hand, so the pointer is measured from the
    // figure's centre (which a turn leaves in place) and turned back by the badge's angle.
    const place = (event: PointerEvent) => {
      const rect = holder.getBoundingClientRect();
      const { a, b } = new DOMMatrixReadOnly(getComputedStyle(badge).transform);
      const turn = Math.atan2(b, a);
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      const scale = W / (holder.offsetWidth || W);
      pointer.x = W / 2 + (dx * Math.cos(turn) + dy * Math.sin(turn)) * scale;
      pointer.y = H / 2 + (dy * Math.cos(turn) - dx * Math.sin(turn)) * scale;
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      if (!pointer.over) scan();
      place(event);
      // A fresh hover starts the lens under the pointer instead of gliding in from afar.
      if (pointer.strength < 0.05) Object.assign(lens, { x: pointer.x, y: pointer.y });
      pointer.over = true;
    };
    const onLeave = () => {
      pointer.over = false;
    };
    const onDown = (event: PointerEvent) => {
      place(event);
      ripples.push({ x: pointer.x, y: pointer.y, start: performance.now() });
      if (ripples.length > 4) ripples.shift();
    };

    const watcher = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    watcher.observe(canvas);
    badge.addEventListener("pointerenter", onMove);
    badge.addEventListener("pointermove", onMove);
    badge.addEventListener("pointerleave", onLeave);
    badge.addEventListener("pointerdown", onDown);
    document.addEventListener("visibilitychange", schedule);

    const ready: Promise<Marks> =
      style === "dither"
        ? Promise.all([readImage(figure.tone), loadImage(PERSON.cutout.src)]).then(([map, photo]) => ditherMarks(map, photo, dpr))
        : readImage(dark ? still.dark : still.light).then(lineMarks);
    ready.then(
      (loaded) => {
        if (disposed) return;
        marks = loaded;
        const styles = getComputedStyle(canvas);
        ink = styles.color;
        accent = styles.getPropertyValue("--accent").trim() || ink;
        draw(performance.now());
        // The canvas has a frame now; the still picture can go.
        holder.setAttribute("data-live", "");
        if (style === "lines") timer = window.setTimeout(idle, 2600);
      },
      () => {
        // The image did not load: the still picture stays.
      },
    );

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      watcher.disconnect();
      badge.removeEventListener("pointerenter", onMove);
      badge.removeEventListener("pointermove", onMove);
      badge.removeEventListener("pointerleave", onLeave);
      badge.removeEventListener("pointerdown", onDown);
      document.removeEventListener("visibilitychange", schedule);
      holder.removeAttribute("data-live");
    };
  }, [dark, figure, still, style]);

  return (
    <span
      aria-label={label}
      className="badge-figure"
      role="img"
      style={
        {
          "--figure-w": `${W}px`,
          "--figure-h": `${H}px`,
          "--figure-pad": `${PAD}px`,
          "--figure-light": `url(${still.light})`,
          "--figure-dark": `url(${still.dark})`,
          "--figure-shape": `url(${PERSON.cutout.src})`,
        } as CSSProperties
      }
    >
      <canvas aria-hidden="true" ref={ref} />
    </span>
  );
}
