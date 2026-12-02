import type { CSSProperties } from "react";
import { NAME_SCRIPT } from "./nameStrokes";

// The name, signed. It is an SVG so that it can be written the way a pen would write it:
// the ink is cut into small cells in the order the pen laid them down (nameStrokes.ts),
// and while writing they appear one after another, each at its own moment. At rest the
// cells are put away and the same ink is drawn as a single outline. Sizes are in ems,
// anchored on the text baseline, so the signature sits on the line like a word.

const { box } = NAME_SCRIPT;
const FRAME: CSSProperties = { left: `${box.x}em`, top: `${box.y}em`, width: `${box.width}em`, height: `${box.height}em` };

/** `written` adds the cells the writing animation needs; leave it off for a still signature. */
export function NameScript({ written = false }: { written?: boolean }) {
  return (
    <span aria-hidden="true" className="hello-script" style={{ width: `${NAME_SCRIPT.advance}em` }}>
      <svg focusable="false" style={FRAME} viewBox={NAME_SCRIPT.viewBox}>
        <path className="hello-ink" d={NAME_SCRIPT.outline} fillRule="evenodd" />
        {written && (
          <g className="hello-cells">
            {NAME_SCRIPT.cells.map(([at, d], index) => (
              <path className="hello-cell" d={d} fillRule="evenodd" key={index} style={{ "--at": at } as CSSProperties} />
            ))}
          </g>
        )}
      </svg>
    </span>
  );
}

/** The signature as an ordinary inline picture (the footer), sized in ems. */
export function Signature() {
  return (
    <svg aria-hidden="true" className="signature" focusable="false" style={{ width: `${box.width}em`, height: `${box.height}em` }} viewBox={NAME_SCRIPT.viewBox}>
      <path d={NAME_SCRIPT.outline} fillRule="evenodd" />
    </svg>
  );
}
