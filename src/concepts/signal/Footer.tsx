import { PERSON, SOCIALS } from "../../data/profile";
import { MoonIcon, SunIcon } from "../../shared/icons";
import { useLocalTime } from "../../shared/localTime";
import { toggleTheme } from "../../shared/theme";
import { Signature } from "./NameScript";
import { pulseFrom } from "./signal";

export function Footer() {
  const { time, tz } = useLocalTime();
  return (
    <footer className="footer">
      <p className="footer-name">
        <span className="sr-only">{PERSON.firstName}</span>
        <Signature />
      </p>
      <div className="footer-meta">
        <ul className="footer-links">
          {SOCIALS.map((social) => (
            <li key={social.id}>
              <a className="link" href={social.href} rel="noopener noreferrer" target="_blank">
                {social.label}
              </a>
            </li>
          ))}
        </ul>
        <p className="footer-time">
          {PERSON.city}
          {time && ` · ${time} ${tz}`}
          {/* Flips the theme and sends a ping out from the button. */}
          <button
            aria-label="Switch between light and dark theme"
            className="theme-toggle"
            onClick={(event) => {
              toggleTheme();
              pulseFrom(event.currentTarget);
            }}
            type="button"
          >
            <SunIcon className="theme-sun" />
            <MoonIcon className="theme-moon" />
          </button>
        </p>
      </div>
    </footer>
  );
}
