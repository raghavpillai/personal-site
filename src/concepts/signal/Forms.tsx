import type { CSSProperties } from "react";
import { Shape, type ShapeKind, type ShapeTone } from "./Shape";

// The abstract forms that drift around the hero's badge (or portrait).
const FORMS: Array<{ kind: ShapeKind; tone: ShapeTone; seed: number; style: CSSProperties }> = [
  { kind: "orb", tone: "a", seed: 11, style: { top: "2%", right: "-17%", width: 132, "--blur": "0px", "--drift": "9s" } as CSSProperties },
  { kind: "blob", tone: "b", seed: 23, style: { bottom: "-9%", left: "-26%", width: 190, "--blur": "7px", "--drift": "13s" } as CSSProperties },
  { kind: "ring", tone: "c", seed: 5, style: { top: "36%", left: "-21%", width: 74, "--blur": "0.5px", "--drift": "11s" } as CSSProperties },
  { kind: "capsule", tone: "c", seed: 42, style: { bottom: "10%", right: "-24%", width: 118, "--blur": "2.5px", "--drift": "15s" } as CSSProperties },
  { kind: "orb", tone: "b", seed: 8, style: { top: "-5%", left: "4%", width: 30, "--blur": "1px", "--drift": "8s" } as CSSProperties },
];

export function Forms() {
  return (
    <div aria-hidden="true" className="forms">
      {FORMS.map((form) => (
        <span className="form" key={form.seed} style={form.style}>
          <Shape kind={form.kind} seed={form.seed} tone={form.tone} />
        </span>
      ))}
    </div>
  );
}
