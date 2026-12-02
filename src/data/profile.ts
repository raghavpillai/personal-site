// Everything the homepage says about Raghav lives here, so copy edits never touch layout.

export const PERSON = {
  name: "Raghav Pillai",
  firstName: "Raghav",
  city: "San Francisco",
  timeZone: "America/Los_Angeles",
  hackathonWins: 11,
  photo: { src: "/content/me/raghav.jpg", width: 400, height: 400 },
  // The same photo with its background removed.
  cutout: { src: "/content/me/raghav-cutout.webp", width: 289, height: 315 },
  // The cut-out redrawn as marks for the badge (made by scripts/stylize-photo.py, whose
  // COLS / SCALE / CELL / LEVELS / LINE_PERIOD these numbers mirror). `tone` is the photo
  // at one pixel per dither cell; the rest are stills, one mask per theme and style.
  figure: {
    width: 156,
    height: 170,
    scale: 4,
    cell: 2,
    levels: 4,
    linePeriod: 3,
    tone: "/content/me/raghav-tone.png",
    dither: { light: "/content/me/raghav-dither-light.png", dark: "/content/me/raghav-dither-dark.png" },
    lines: { light: "/content/me/raghav-lines-light.png", dark: "/content/me/raghav-lines-dark.png" },
  },
};

// In the order they are listed on the page: X first, since that is the easiest way to reach me.
export const SOCIALS = [
  { id: "twitter", label: "X", handle: "@rag_pil", href: "https://twitter.com/rag_pil" },
  { id: "github", label: "GitHub", handle: "raghavpillai", href: "https://github.com/raghavpillai" },
  { id: "linkedin", label: "LinkedIn", handle: "raghav-pillai", href: "https://www.linkedin.com/in/raghav-pillai/" },
] as const;

export const GITHUB_URL = SOCIALS.find((social) => social.id === "github")!.href;

export type Job = {
  company: string;
  /** Logo and link; a job without them shows its initial in a tile and is not a link. */
  mark?: "zealot" | "speck" | "anduril" | "amazon" | "utd";
  href?: string;
  role: string;
  /** The team or product I was on, where there was one. */
  team?: string;
  /** What I worked on, in a few words. */
  work: string;
  start: string;
  end: string;
};

// Newest first.
export const JOBS: Job[] = [
  {
    company: "Zealot",
    mark: "zealot",
    href: "https://zealotlabs.com",
    role: "Head of AI",
    work: "Post-training, evals, inference, environments and data",
    start: "Jan 2026",
    end: "Present",
  },
  {
    company: "Speck",
    mark: "speck",
    href: "https://speck.sh",
    role: "Co-founder & CEO",
    work: "Sales automation for revenue teams, from YC W24 to an acquisition",
    start: "Late 2023",
    end: "Jan 2026",
  },
  {
    company: "Anduril",
    mark: "anduril",
    href: "https://www.anduril.com",
    role: "Software Engineer Intern",
    team: "Anduril Imaging",
    work: "health and observability service, real-time video streaming",
    start: "May 2023",
    end: "Sep 2023",
  },
  {
    company: "Amazon",
    mark: "amazon",
    href: "https://www.amazon.com/astro",
    role: "Software Engineer Intern",
    team: "Amazon Astro",
    work: "telemetry analysis framework, watchdog system",
    start: "May 2022",
    end: "Aug 2022",
  },
  {
    company: "UT Dallas",
    mark: "utd",
    href: "https://www.utdallas.edu",
    role: "Researcher",
    team: "Applied Systems Lab",
    work: "orchestration and simulation for autonomous vehicles",
    start: "Aug 2021",
    end: "Jan 2023",
  },
];

export type Image = { src: string; srcSet: string; width: number; height: number };

const shot = (slug: string, width: number, height: number): Image => ({
  src: `/content/hackathons/${slug}-800.jpg`,
  srcSet: `/content/hackathons/${slug}-800.jpg 800w, /content/hackathons/${slug}-1600.jpg 1600w`,
  width,
  height,
});

export type Hackathon = {
  slug: string;
  name: string;
  event: string;
  description: string;
  /** Public repo; omitted when there is nothing public to link to. */
  link?: string;
  /** Sticker colour for the event badge. */
  hue: "violet" | "crimson" | "sky" | "amber" | "grass" | "orange" | "pink" | "teal" | "indigo";
  image?: Image;
};

export const HACKATHONS: Hackathon[] = [
  {
    slug: "expect",
    name: "eXpect",
    event: "𝕏AI Hackathon",
    description: "A multi-agent simulation that predicts how people will react to a tweet.",
    link: "https://github.com/raghavpillai/eXpect",
    hue: "indigo",
    image: shot("expect", 1600, 1040),
  },
  {
    slug: "mindtune",
    name: "MindTune",
    event: "HackHarvard 2023",
    description: "Looks for early signs of Alzheimer's using eye tracking and cognitive tests.",
    link: "https://github.com/raghavpillai/MindTune",
    hue: "crimson",
    image: shot("mindtune", 1498, 1600),
  },
  {
    slug: "secondsearch",
    name: "SecondSearch",
    event: "CalHacks 2023",
    description: "Vector search across a whole lecture series.",
    link: "https://github.com/KanishkGar/calhacks",
    hue: "amber",
    image: shot("secondsearch", 1600, 875),
  },
  {
    slug: "goldmine",
    name: "Gold Mine",
    event: "HackUTD X",
    description: "Crawls financial and government data to predict how a company will perform.",
    link: "https://github.com/NikhilNarvekar123/hackutdgoldman",
    hue: "orange",
    image: shot("goldmine", 1600, 901),
  },
  {
    slug: "swiftrescue",
    name: "Swift Rescue",
    event: "HackRice 13",
    description: "Predicts floods with 97% accuracy, then plans routes on a real-time map.",
    link: "https://github.com/NikhilNarvekar123/SwiftRescue",
    hue: "sky",
    image: shot("swiftrescue", 1600, 896),
  },
  {
    slug: "investiq",
    name: "InvestIQ",
    event: "HackSMU V",
    description: "Stock sentiment analysis, running on Cartesi and GCP.",
    link: "https://github.com/raghavpillai/InvestIQ",
    hue: "teal",
    image: shot("investiq", 1600, 1035),
  },
  {
    slug: "aassistant",
    name: "AAssistant",
    event: "TAMUHack 2023",
    description: "Puts the flight data a traveler needs in one easy place.",
    link: "https://github.com/raghavpillai/AAssistant",
    hue: "pink",
    image: shot("aassistant", 1600, 900),
  },
  {
    slug: "simplifarm",
    name: "SimpliFarm",
    event: "HackTX 2022",
    description: "Machine learning that helps farms use fewer resources.",
    link: "https://github.com/raghavpillai/Simplifarm",
    hue: "grass",
    image: shot("simplifarm", 1600, 819),
  },
  {
    slug: "hypeinvest",
    name: "HypeInvest",
    event: "HackUTD VIII",
    description: "Uses social media data to predict stock performance and public sentiment.",
    hue: "violet",
  },
];

// `name` is the repo; `title` is how the tool is named in a sentence.
export type Tool = { name: string; title: string; description: string; href: string };

const repo = (name: string, title: string, description: string): Tool => ({
  name,
  title,
  description,
  href: `${GITHUB_URL}/${name}`,
});

export const TOOLS: Tool[] = [
  repo("openteam", "OpenTeam", "Self-hosted AI agents with persistent memory, browser and computer access, and scheduled workflows."),
  repo("branchlet", "Branchlet", "A simple CLI git worktree manager."),
  repo("gen-commit", "gen-commit", "Writes your git commit messages for you."),
  repo("fleet", "Fleet", "A web interface for Claude Code sessions."),
  repo("rockbed", "Rockbed", "Self-hosted Bedrock API key management, usage tracking and cost monitoring."),
  repo("mosh-buddy", "mosh-buddy", "A mosh connection manager."),
];
