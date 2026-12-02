import type { CSSProperties } from "react";
import { Shape, type ShapeKind, type ShapeTone } from "./Shape";

// The abstract forms that hang in the space around the hero's badge (or portrait). None of
// them is ever quite still: each sways, bobs, comes nearer and drifts away, and turns, very
// slowly (styles.css, "Forms"). The numbers here say how far; --drift sets the tempo.
//   sway / bob  how far it wanders sideways and up and down, in px
//   near        how much it grows and shrinks as it comes closer (0.08 is ±8%)
//   turn        how far it rotates in the plane of the page
//   tilt        how far it leans in depth; a sphere looks the same from any side, so orbs get none
type Motion = { sway: number; bob: number; near: number; turn: number; tilt: number };

const FORMS: Array<{ kind: ShapeKind; tone: ShapeTone; seed: number; style: CSSProperties; motion: Motion }> = [
  {
    kind: "orb",
    tone: "a",
    seed: 11,
    style: { top: "2%", right: "-17%", width: 132, "--blur": "0px", "--drift": "9s" } as CSSProperties,
    motion: { sway: 12, bob: 14, near: 0.08, turn: 8, tilt: 0 },
  },
  {
    kind: "blob",
    tone: "b",
    seed: 23,
    style: { bottom: "-9%", left: "-26%", width: 190, "--blur": "7px", "--drift": "13s" } as CSSProperties,
    motion: { sway: 18, bob: 12, near: 0.1, turn: 9, tilt: 10 },
  },
  {
    kind: "ring",
    tone: "c",
    seed: 5,
    style: { top: "36%", left: "-21%", width: 74, "--blur": "0.5px", "--drift": "11s" } as CSSProperties,
    motion: { sway: 10, bob: 14, near: 0.12, turn: 10, tilt: 28 },
  },
  {
    kind: "capsule",
    tone: "c",
    seed: 42,
    style: { bottom: "10%", right: "-24%", width: 118, "--blur": "2.5px", "--drift": "15s" } as CSSProperties,
    motion: { sway: 16, bob: 10, near: 0.09, turn: 7, tilt: 20 },
  },
  {
    kind: "orb",
    tone: "b",
    seed: 8,
    style: { top: "-5%", left: "4%", width: 30, "--blur": "1px", "--drift": "8s" } as CSSProperties,
    motion: { sway: 14, bob: 16, near: 0.16, turn: 0, tilt: 0 },
  },
];

const moving = ({ sway, bob, near, turn, tilt }: Motion) =>
  ({ "--sway": `${sway}px`, "--bob": `${bob}px`, "--near": near, "--turn": `${turn}deg`, "--tilt": `${tilt}deg` }) as CSSProperties;

export function Forms() {
  return (
    <div aria-hidden="true" className="forms">
      {FORMS.map((form) => (
        <span className="form" key={form.seed} style={{ ...form.style, ...moving(form.motion) }}>
          <span className="form-body">
            <Shape kind={form.kind} seed={form.seed} tone={form.tone} />
          </span>
        </span>
      ))}
    </div>
  );
}
