import { Footer } from "./Footer";
import { FooterBridge } from "./FooterBridge";
import { Hero } from "./Hero";
import { IntroControl } from "./IntroControl";
import { SignalField } from "./SignalField";
import { Hackathons } from "./sections/Hackathons";
import { OpenSource } from "./sections/OpenSource";
import { Work } from "./sections/Work";
import { VARIANTS, type Variant } from "./variants";
import "./styles.css";

// The homepage: a streamed hello, an ID badge on a lanyard, and a grid that pings.
// `variant` picks one of the gallery's variations (see variants.ts); they all render
// this same tree and differ through the data-* attributes on the root.
export default function Signal({ variant = VARIANTS[0] }: { variant?: Variant }) {
  return (
    <div
      className="c-signal"
      data-cards={variant.cards}
      data-field={variant.field}
      data-hero={variant.hero}
      data-palette={variant.palette}
      data-sections={variant.sections}
      data-titles={variant.titles}
    >
      <div className="app">
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <div aria-hidden="true" className="aurora" />
        <SignalField mark={variant.field} />
        <main className="container" id="main">
          <Hero aside={variant.hero === "portrait" ? "portrait" : "badge"} photo={variant.photo} />
          <Work />
          <Hackathons />
          <OpenSource />
        </main>
        {/* As tall as the footer, and the full width of the page, for the picture behind it. */}
        <div className="footer-band">
          <FooterBridge />
          <div className="container">
            <Footer />
          </div>
        </div>
        <IntroControl />
      </div>
    </div>
  );
}
