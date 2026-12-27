import type { ReactNode } from "react";

// Two of the things I do on the side get a chip, the way the companies do (styles.css,
// "On the side"). They are not links, and the loose pieces are only there for the hover
// and for the chip's entrance.

/** A point on the rev counter's dial (20 across, centred), `deg` clockwise from 3 o'clock. */
const dial = (radius: number, deg: number) => {
  const turn = (deg * Math.PI) / 180;
  return `${(10 + radius * Math.cos(turn)).toFixed(2)} ${(10 + radius * Math.sin(turn)).toFixed(2)}`;
};
// The scale starts at 8 o'clock and runs clockwise. Its last stretch is the red line.
const TICKS = Array.from({ length: 7 }, (_, n) => 140 + n * 32.5)
  .map((deg) => `M${dial(7.2, deg)}L${dial(9, deg)}`)
  .join("");
const RED_LINE = `M${dial(8.1, 335)}A8.1 8.1 0 0 1 ${dial(8.1, 40)}`;

/** My car: a rev counter on silver paint, and a rev bar along the bottom edge. */
export function CarChip({ children }: { children: ReactNode }) {
  return (
    <span className="brand" data-brand="car">
      <i aria-hidden="true" className="car-rev" />
      <span aria-hidden="true" className="brand-mark">
        <svg focusable="false" viewBox="0 0 20 20">
          <circle className="car-face" cx="10" cy="10" r="10" />
          <path className="car-ticks" d={TICKS} />
          <path className="car-red" d={RED_LINE} />
          <path className="car-needle" d="M10 10V3.2" />
          <circle className="car-hub" cx="10" cy="10" r="1.6" />
        </svg>
      </span>
      <span className="brand-name">{children}</span>
    </span>
  );
}
CarChip.streamBeat = 170;

const DOME = "M5 13V7.5a5 5 0 0 1 10 0V13z";

/** Hardware: a breadboard. The board itself (its tie points and its two power rails) is
 *  painted in CSS; an LED stands on it at the left and a jumper wire loops between the
 *  rails at the right. The LED is drawn twice, unlit and lit, and the lit one is faded in. */
export function HardwareChip({ children }: { children: ReactNode }) {
  return (
    <span className="brand" data-brand="hardware">
      <svg aria-hidden="true" className="hw-wire" focusable="false" viewBox="0 0 14 26">
        <path d="M4 4.6C13 6 13 20 6 21.6" />
      </svg>
      <span aria-hidden="true" className="brand-mark">
        <svg focusable="false" viewBox="0 0 20 20">
          <path className="hw-leg" d="M7.4 12V20M12.6 12V20" />
          <path className="hw-led" d={DOME} />
          <g className="hw-lit">
            <path d={DOME} />
            <ellipse cx="10" cy="8.4" rx="2.3" ry="2.9" />
          </g>
          <path className="hw-shine" d="M7 8a3 3 0 0 1 2.6-2.6v1.2A1.8 1.8 0 0 0 8.2 8z" />
        </svg>
      </span>
      <span className="brand-name">{children}</span>
    </span>
  );
}
HardwareChip.streamBeat = 170;
