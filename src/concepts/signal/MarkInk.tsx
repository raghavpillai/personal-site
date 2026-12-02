import { useId } from "react";

/** The highlighter behind a marked phrase, drawn the way a hand does it: one pass across
 *  and a second one back, neither quite straight, each see-through so the overlap is
 *  darker. It is stretched to the phrase; the stylesheet draws the passes in turn. */
export function MarkInk() {
  const id = `mark${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg aria-hidden="true" className="mark-ink" preserveAspectRatio="none" viewBox="0 0 100 20">
      <defs>
        <linearGradient gradientUnits="userSpaceOnUse" id={id} x1="0" x2="100" y1="0" y2="0">
          <stop offset="0" style={{ stopColor: "var(--mark-a)" }} />
          <stop offset="1" style={{ stopColor: "var(--mark-b)" }} />
        </linearGradient>
      </defs>
      <path className="mark-pass" d="M1.5 12.4C22 7.4 55 8.2 98.5 10.6" pathLength={1} stroke={`url(#${id})`} strokeWidth="13" />
      <path className="mark-pass" d="M99.5 8.8C72 12.6 38 12 2.5 8.4" pathLength={1} stroke={`url(#${id})`} strokeWidth="13" />
    </svg>
  );
}
