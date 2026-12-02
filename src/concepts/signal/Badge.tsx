import { useEffect, useId, useRef } from "react";
import { PERSON, SOCIALS } from "../../data/profile";
import { SOCIAL_ICONS } from "../../shared/icons";
import { Figure, type FigureStyle } from "./Figure";
import { Forms } from "./Forms";
import { swing } from "./swing";

// The hero's centrepiece: an event-style ID badge hanging from a lanyard, with a few
// abstract forms drifting around it. The badge is a physical thing (swing.ts): it sways,
// it can be dragged and thrown, and under a mouse it tilts toward the pointer while a
// sheen follows it across the surface.

// A barcode drawn from the letters of the name (7 bits per character).
const BARS = Array.from(PERSON.name.toUpperCase(), (char) => char.charCodeAt(0).toString(2).padStart(7, "0")).join("0");

function Barcode() {
  return (
    <svg aria-hidden="true" className="badge-barcode" preserveAspectRatio="none" viewBox={`0 0 ${BARS.length} 10`}>
      {Array.from(BARS, (bit, index) => (bit === "1" ? <rect height="10" key={index} width="1.05" x={index} y="0" /> : null))}
    </svg>
  );
}

export function Badge({ photo = "dither" }: { photo?: FigureStyle }) {
  const hang = useRef<HTMLDivElement>(null);
  const badge = useRef<HTMLDivElement>(null);
  const lanyard = useRef<SVGSVGElement>(null);
  const strands = useRef<SVGPathElement>(null);
  const fade = useRef<SVGLinearGradientElement>(null);
  const fadeId = useId();

  useEffect(() => {
    if (!hang.current || !badge.current || !lanyard.current || !strands.current || !fade.current) return;
    // With reduced motion the badge hangs still, as drawn.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return swing({ hang: hang.current, badge: badge.current, lanyard: lanyard.current, strands: strands.current, fade: fade.current });
  }, []);

  return (
    <div className="badge-stage">
      <Forms />
      <div className="badge-hang" ref={hang}>
        {/* Drawn hanging straight. Once swing.ts is running it redraws the strands every
            frame, and the fade toward the top comes from the gradient instead of a mask. */}
        <svg aria-hidden="true" className="lanyard" fill="none" preserveAspectRatio="none" ref={lanyard} viewBox="0 0 120 300">
          <defs>
            <linearGradient gradientUnits="userSpaceOnUse" id={fadeId} ref={fade} x1="0" x2="0" y1="0" y2="135">
              <stop offset="0" stopColor="currentColor" stopOpacity="0" />
              <stop offset="1" stopColor="currentColor" />
            </linearGradient>
          </defs>
          <path
            d="M8 0L57 296M112 0L63 296"
            ref={strands}
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {/* data-no-swipe: dragging the badge sideways must not switch variation (Shell.tsx). */}
        <div className="badge" data-no-swipe="" ref={badge}>
          <div className="badge-card">
            <span aria-hidden="true" className="badge-clip" />
            <span aria-hidden="true" className="badge-slot" />
            <p className="badge-head">raghav.sh</p>
            {/* The photo, cut out and redrawn as marks, standing on the rule above the name. */}
            <div className="badge-photo">
              <Figure label={`Portrait of ${PERSON.name}`} style={photo} />
            </div>
            <p className="badge-name">{PERSON.name}</p>
            <p className="badge-role">cyber defense · {PERSON.city}</p>
            <div className="badge-foot">
              <Barcode />
              <ul className="badge-socials">
                {SOCIALS.map((social) => {
                  const Icon = SOCIAL_ICONS[social.id];
                  return (
                    <li key={social.id}>
                      <a aria-label={social.label} draggable={false} href={social.href} rel="noopener noreferrer" target="_blank">
                        <Icon />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
            <span aria-hidden="true" className="badge-sheen" />
          </div>
        </div>
      </div>
    </div>
  );
}
