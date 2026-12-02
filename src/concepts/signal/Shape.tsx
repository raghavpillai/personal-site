import { useId, useMemo } from "react";
import { mulberry32 } from "./random";

// Abstract forms that float around the hero badge: soft organic blobs, glossy orbs, thick
// rings and capsules, all seeded so server and client draw the same thing. They share the
// palette's three hues (--form-a/b/c-* in styles.css) and the same fine grain, so they
// read as one family.

export type ShapeTone = "a" | "b" | "c";

export type ShapeKind = "blob" | "orb" | "ring" | "capsule";

// Smooth closed curve through points on a wobbly circle (Catmull-Rom → cubic Bézier).
function blobPath(rand: () => number, lobes: number, wobble: number, radius: number) {
  const points = Array.from({ length: lobes }, (_, i) => {
    const angle = (i / lobes) * Math.PI * 2 + (rand() - 0.5) * 0.35;
    const r = radius * (1 - wobble / 2 + rand() * wobble);
    return [50 + Math.cos(angle) * r, 50 + Math.sin(angle) * r];
  });
  const at = (i: number) => points[(i + lobes) % lobes];
  let d = `M${at(0)[0].toFixed(1)} ${at(0)[1].toFixed(1)}`;
  for (let i = 0; i < lobes; i += 1) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return `${d}Z`;
}

function buildShape(seed: number) {
  const rand = mulberry32(seed);
  const roll = rand();
  const kind: ShapeKind = roll < 0.45 ? "blob" : roll < 0.72 ? "orb" : roll < 0.88 ? "ring" : "capsule";
  return {
    kind,
    angle: rand() * 360,
    blob: blobPath(rand, 5 + Math.floor(rand() * 3), 0.28 + rand() * 0.2, 40),
    ring: { r: 30 + rand() * 6, width: 9 + rand() * 7 },
    capsule: { length: 74 + rand() * 14, thickness: 26 + rand() * 10 },
    highlight: { x: 34 + rand() * 10, y: 30 + rand() * 10 },
  };
}

export function Shape({
  detail = true,
  kind: forcedKind,
  seed,
  tone,
}: {
  detail?: boolean;
  /** Force a form; otherwise the seed picks one. */
  kind?: ShapeKind;
  seed: number;
  tone: ShapeTone;
}) {
  const id = useId().replace(/:/g, "");
  const stop = (step: "deep" | "mid" | "light") => ({ stopColor: `var(--form-${tone}-${step})` });
  const shape = useMemo(() => buildShape(seed), [seed]);
  const fill = `url(#${id}-fill)`;
  const { highlight } = shape;
  const kind = forcedKind ?? shape.kind;

  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 100 100">
      <defs>
        <linearGradient gradientTransform={`rotate(${shape.angle.toFixed(0)} 0.5 0.5)`} id={`${id}-fill`}>
          <stop offset="0" style={stop("deep")} />
          <stop offset="0.55" style={stop("mid")} />
          <stop offset="1" style={stop("light")} />
        </linearGradient>
        <radialGradient cx={highlight.x / 100} cy={highlight.y / 100} id={`${id}-shine`} r="0.55">
          <stop offset="0" stopColor="#f3f7ff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#f3f7ff" stopOpacity="0" />
        </radialGradient>
        {detail && (
          <filter height="120%" id={`${id}-grain`} width="120%" x="-10%" y="-10%">
            <feTurbulence baseFrequency="0.85" numOctaves={2} result="noise" seed={7} type="fractalNoise" />
            <feColorMatrix
              in="noise"
              result="specks"
              type="matrix"
              values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.3 -0.55"
            />
            <feComposite in="specks" in2="SourceGraphic" operator="in" result="lit" />
            <feBlend in="lit" in2="SourceGraphic" mode="soft-light" />
          </filter>
        )}
      </defs>
      <g filter={detail ? `url(#${id}-grain)` : undefined}>
        {kind === "blob" && (
          <>
            <path d={shape.blob} fill={fill} />
            <path d={shape.blob} fill={`url(#${id}-shine)`} />
          </>
        )}
        {kind === "orb" && (
          <>
            <circle cx="50" cy="50" fill={fill} r="38" />
            <circle cx="50" cy="50" fill={`url(#${id}-shine)`} r="38" />
          </>
        )}
        {kind === "ring" && (
          <circle cx="50" cy="50" fill="none" r={shape.ring.r} stroke={fill} strokeWidth={shape.ring.width} />
        )}
        {kind === "capsule" && (
          <g transform={`rotate(${shape.angle.toFixed(0)} 50 50)`}>
            <rect
              fill={fill}
              height={shape.capsule.thickness}
              rx={shape.capsule.thickness / 2}
              width={shape.capsule.length}
              x={50 - shape.capsule.length / 2}
              y={50 - shape.capsule.thickness / 2}
            />
            <rect
              fill={`url(#${id}-shine)`}
              height={shape.capsule.thickness}
              rx={shape.capsule.thickness / 2}
              width={shape.capsule.length}
              x={50 - shape.capsule.length / 2}
              y={50 - shape.capsule.thickness / 2}
            />
          </g>
        )}
      </g>
    </svg>
  );
}
