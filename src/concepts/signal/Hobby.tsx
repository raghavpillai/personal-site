import type { ReactNode } from "react";

// Two of the things I do on the side get a chip, the way the companies do (styles.css,
// "On the side"). They are not links, and the loose pieces are only there for the hover
// and for the chip's entrance.

/** My car: one of its headlights, from a photo, on its silver paint. */
export function CarChip({ children }: { children: ReactNode }) {
  return (
    <span className="brand" data-brand="car">
      <i aria-hidden="true" className="car-beam" />
      <span aria-hidden="true" className="brand-mark">
        <img alt="" decoding="async" height={24} src="/assets/hobbies/headlight.webp" width={24} />
      </span>
      <span className="brand-name">{children}</span>
    </span>
  );
}
CarChip.streamBeat = 170;

const PINS = [5.6, 9.1, 12.6];

/** Hardware: a purple board. A chip sits on it, two traces leave the chip and run the
 *  length of the board, and two vias sit at the far end. Both drawings are in one set of
 *  units (the board is 26 tall): the first is pinned to the left edge and its traces run
 *  on past the right one, the second is pinned to the right edge. */
export function HardwareChip({ children }: { children: ReactNode }) {
  return (
    <span className="brand" data-brand="hardware">
      <svg aria-hidden="true" className="hw-board" focusable="false" viewBox="0 0 100 26">
        <path className="hw-trace" d="M22.5 9.8H25L30.8 4H400M22.5 16.2H25L31.8 23H400" />
        <path className="hw-gold" d="M30.8 4H400" />
        <path className="hw-pulse" d="M22.5 9.8H25L30.8 4H400" />
      </svg>
      <svg aria-hidden="true" className="hw-vias" focusable="false" viewBox="60 0 40 26">
        <path className="hw-gold" d="M60 23H86L90.5 18.5" />
        <circle cx="92" cy="9" r="2.1" />
        <circle cx="92" cy="17" r="2.1" />
      </svg>
      <span aria-hidden="true" className="brand-mark">
        <svg focusable="false" viewBox="0 0 20 20">
          {PINS.map((at) => (
            <path className="hw-pin" d={`M${at} 1h1.8v18h-1.8zM1 ${at}h18v1.8H1z`} key={at} />
          ))}
          <rect className="hw-die" height="12.8" rx="1.6" width="12.8" x="3.6" y="3.6" />
          <circle className="hw-led" cx="7" cy="7" r="1.2" />
        </svg>
      </span>
      <span className="brand-name">{children}</span>
    </span>
  );
}
HardwareChip.streamBeat = 170;
