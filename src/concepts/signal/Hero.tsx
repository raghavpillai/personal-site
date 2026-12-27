import { Fragment, useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { HACKATHONS, PERSON, SOCIALS, TOOLS } from "../../data/profile";
import { SOCIAL_ICONS } from "../../shared/icons";
import { runIntro } from "./intro";
import { pulseFrom } from "./signal";
import { Badge } from "./Badge";
import { BrandLink, SpeckMark, TextLink, YcMark } from "./Brand";
import { CyberText } from "./CyberText";
import type { FigureStyle } from "./Figure";
import { CarChip, HardwareChip } from "./Hobby";
import { MarkInk } from "./MarkInk";
import { NameScript } from "./NameScript";
import { Peek } from "./Peek";
import { Portrait } from "./Portrait";
import { PACE, streamWords, type StreamClock } from "./stream";
import { Wisp } from "./Wisp";
import { AmazonWordmark, AndurilWordmark, SpeckWordmark, YcWordmark } from "./Wordmark";
import { rewrite } from "./intro";

const [EXPECT, MINDTUNE, CALHACKS] = HACKATHONS;
// The tools named in the story (the Open source section lists them all).
const FEATURED = TOOLS.slice(0, 3);

/** A paragraph of the story. During the intro its words stream in one after another. */
function Line({ children, clock }: { children: ReactNode; clock: StreamClock }) {
  const words = streamWords(children, clock);
  clock.ms += PACE.line;
  return <p>{words}</p>;
}

const profile = (id: (typeof SOCIALS)[number]["id"]) => SOCIALS.find((social) => social.id === id)!;

/** One of my profiles, named in running text: its icon in a tile, then the name as a link. */
function SocialLink({ social }: { social: (typeof SOCIALS)[number] }) {
  const Icon = SOCIAL_ICONS[social.id];
  return (
    <a className="brand" href={social.href} rel="noopener noreferrer" target="_blank">
      <span className="brand-mark social-mark">
        <Icon />
      </span>
      <span className="brand-name" translate="no">
        {social.label}
      </span>
    </a>
  );
}

export function Hero({ aside = "badge", photo = "dither" }: { aside?: "badge" | "portrait"; photo?: FigureStyle }) {
  const nameRef = useRef<HTMLSpanElement>(null);

  // One clock runs through the paragraphs in order, so each word knows when to appear.
  const clock: StreamClock = { ms: 0 };

  useEffect(() => runIntro(nameRef.current), []);

  return (
    <section aria-labelledby="hello" className="hero">
      <div className="hero-copy">
        <h1 className="hello" id="hello">
          <span aria-hidden="true" className="hello-wave">
            👋
          </span>
          <span className="hello-text">{"Hi, I'm"}</span>{" "}
          {/* Clicking the name writes it again and sends a ping through the grid. */}
          <span
            className="hello-name"
            onClick={() => {
              rewrite(nameRef.current);
              pulseFrom(nameRef.current);
            }}
            ref={nameRef}
          >
            <span className="sr-only">{PERSON.firstName}</span>
            <NameScript written />
          </span>
        </h1>
        <div className="prose">
          {/* Now first, then how I got here. */}
          <Line clock={clock}>
            {"These days I lead AI at "}
            <CyberText>Zealot</CyberText>
            {", working on post-training, evals, inference, and data for cyber."}
          </Line>
          <Line clock={clock}>
            {"I got my start researching autonomous vehicles at "}
            <BrandLink href="https://syse.utdallas.edu/research/" mark="utd">
              UT Dallas
            </BrandLink>
            {", then interned at "}
            <BrandLink href="https://www.amazon.com/dp/B078NSDFSB" mark="amazon" tile={false}>
              <AmazonWordmark /> <span className="brand-tail">Lab126</span>
            </BrandLink>
            {" on Astro where I built the watchdog system and worked on HPC, and at "}
            <BrandLink href="https://www.anduril.com/wisp" mark="anduril" tile={<Wisp />}>
              <AndurilWordmark />
            </BrandLink>
            {" on WISP where I created and led health, observability & realtime video."}
          </Line>
          {/* The events are only named; hovering one shows what was built there. */}
          <Line clock={clock}>
            {`I spent a lot of weekends at hackathons and won ${PERSON.hackathonWins} of them, including `}
            <Peek caption={MINDTUNE.event} image={MINDTUNE.image!} title={MINDTUNE.name}>
              HackHarvard
            </Peek>
            {", "}
            <Peek caption={CALHACKS.event} image={CALHACKS.image!} title={CALHACKS.name}>
              CalHacks
            </Peek>
            {" and the "}
            <Peek caption={EXPECT.event} image={EXPECT.image!} title={EXPECT.name}>
              xAI Hackathon
            </Peek>
            {"."}
          </Line>
          <Line clock={clock}>
            {"In late 2023 I co-founded "}
            <BrandLink href="https://speck.sh" mark="speck" tile={<SpeckMark />}>
              <SpeckWordmark />
            </BrandLink>
            {" and went through "}
            <BrandLink href="https://www.ycombinator.com" mark="yc" tile={<YcMark />}>
              <YcWordmark />
            </BrandLink>
            {" in W24. We built sales automation that pulled a team's data together from every tool they used, then proactively acted on their behalf. We were "}
            <mark className="mark">
              <MarkInk />
              acquired in January 2026
            </mark>
            {"."}
          </Line>
          <Line clock={clock}>
            {"On the side, I like working on "}
            <CarChip>my car</CarChip>
            {", sim racing, tinkering with "}
            <HardwareChip>hardware</HardwareChip>
            {", and making music. I also make open-source tools like "}
            {FEATURED.map((tool, index) => (
              <Fragment key={tool.name}>
                {index > 0 && (index === FEATURED.length - 1 ? " and " : ", ")}
                <TextLink href={tool.href}>{tool.title}</TextLink>
              </Fragment>
            ))}
            {"."}
          </Line>
          <Line clock={clock}>
            {"I'm easiest to reach on "}
            <SocialLink social={profile("twitter")} />
            {", but you can also find me on "}
            <SocialLink social={profile("linkedin")} />
            {" and "}
            <SocialLink social={profile("github")} />
            {"."}
          </Line>
        </div>
      </div>
      <aside
        aria-label={aside === "badge" ? `${PERSON.name}'s badge` : `Photo of ${PERSON.name}`}
        className="hero-aside intro-item"
        style={{ "--i": 2 } as CSSProperties}
      >
        {aside === "badge" ? <Badge photo={photo} /> : <Portrait />}
      </aside>
    </section>
  );
}
