import { PERSON, SOCIALS } from "../../data/profile";
import { SOCIAL_ICONS } from "../../shared/icons";
import { Forms } from "./Forms";

// The quieter alternative to the badge: a framed photo, set slightly askew, with a
// caption strip underneath. It straightens when hovered.
export function Portrait() {
  return (
    <div className="badge-stage">
      <Forms />
      <figure className="portrait">
        <div className="portrait-photo">
          <img alt={`Portrait of ${PERSON.name}`} height={PERSON.photo.height} src={PERSON.photo.src} width={PERSON.photo.width} />
        </div>
        <figcaption className="portrait-caption">
          <span className="portrait-text">
            <span className="portrait-name">{PERSON.name}</span>
            <span className="portrait-place">{PERSON.city}</span>
          </span>
          <ul className="badge-socials">
            {SOCIALS.map((social) => {
              const Icon = SOCIAL_ICONS[social.id];
              return (
                <li key={social.id}>
                  <a aria-label={social.label} href={social.href} rel="noopener noreferrer" target="_blank">
                    <Icon />
                  </a>
                </li>
              );
            })}
          </ul>
        </figcaption>
      </figure>
    </div>
  );
}
