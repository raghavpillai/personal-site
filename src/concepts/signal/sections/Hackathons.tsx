import type { CSSProperties, ReactNode } from "react";
import { HACKATHONS, type Hackathon } from "../../../data/profile";
import { ArrowIcon } from "../../../shared/icons";
import { Section } from "./Section";

// Each card wears its event as a die-cut sticker, slapped on at a slightly different
// angle, like the ones that end up on every hackathon laptop.
const TILTS = [-4, 3, -2, 5, -5, 2, -3, 4, -1];

function Cover({ hackathon }: { hackathon: Hackathon }) {
  if (hackathon.image) {
    return (
      <img
        alt={`Screenshot of ${hackathon.name}`}
        className="hack-image"
        decoding="async"
        height={hackathon.image.height}
        loading="lazy"
        sizes="(max-width: 640px) 50vw, 340px"
        src={hackathon.image.src}
        srcSet={hackathon.image.srcSet}
        width={hackathon.image.width}
      />
    );
  }
  // No screenshot survived for this one: a typographic cover instead.
  return (
    <span aria-hidden="true" className="hack-type">
      <span className="hack-type-name">{hackathon.name}</span>
    </span>
  );
}

function CardLink({ children, href }: { children: ReactNode; href?: string }) {
  if (!href) return <div className="hack-link">{children}</div>;
  return (
    <a className="hack-link" href={href} rel="noopener noreferrer" target="_blank">
      {children}
    </a>
  );
}

export function Hackathons() {
  return (
    <Section id="hackathons" title="Hackathon Dubs">
      {/* A tight grid of small cards, three across. */}
      <ul className="hacks">
        {HACKATHONS.map((hackathon, index) => (
          <li
            className="hack reveal"
            key={hackathon.slug}
            style={{ "--tilt": `${TILTS[index % TILTS.length]}deg`, "--i": index % 3 } as CSSProperties}
          >
            <CardLink href={hackathon.link}>
              <span className="hack-frame">
                <Cover hackathon={hackathon} />
              </span>
              <span className="sticker" data-hue={hackathon.hue}>
                {hackathon.event}
              </span>
              <span className="hack-text">
                <span className="hack-title">
                  <span className="hack-name">{hackathon.name}</span>
                  {hackathon.link && <ArrowIcon />}
                </span>
                <span className="hack-description">{hackathon.description}</span>
              </span>
            </CardLink>
          </li>
        ))}
      </ul>
    </Section>
  );
}
