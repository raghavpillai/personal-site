import { pulseFrom } from "./signal";

// The intro, once per session (the gate is the inline script in index.html).
// <html data-intro> walks through:
//   "running" → everything but the hello line is hidden, nothing has started
//   "writing" → the hand waves and the name is signed, the way a pen would write it
//   "reveal"  → a pulse rings out from the name, the story streams in word by word and
//               the rest of the page eases in
//   "done"    → resting state (also the state for repeat visits and reduced motion)
// CSS does the staging from that attribute; this only keeps time. The durations live in
// the stylesheet (--write-delay, --write) and on the words themselves (--at).
//
// The intro runs on a clock of its own, which fast-forwarding speeds up: the timers here
// are re-armed with what is left of them, and every animation and transition on the page
// is played back at the same rate.

export const INTRO_REVEAL = "intro:reveal";
export const INTRO_SPEED = "intro:speed";

const FAST = 6;
let speed = 1;

type Pending = { left: number; run: () => void; since: number; timer: number };
const pending = new Set<Pending>();

function arm(item: Pending) {
  item.since = performance.now();
  item.timer = window.setTimeout(() => {
    pending.delete(item);
    item.run();
  }, item.left / speed);
}

/** setTimeout on the intro's clock. Returns a function that cancels it. */
export function introAfter(ms: number, run: () => void) {
  const item: Pending = { left: ms, run, since: 0, timer: 0 };
  pending.add(item);
  arm(item);
  return () => {
    window.clearTimeout(item.timer);
    pending.delete(item);
  };
}

/** How fast the intro's clock is running (1, or more while fast-forwarding). */
export function introSpeed() {
  return speed;
}

/** Plays everything that ends (so not the cursor's blink or the idle loops) at the
 *  intro's speed. Called again whenever a new stage starts its own animations. */
function pace() {
  for (const animation of document.getAnimations?.() ?? []) {
    if (animation.effect?.getComputedTiming().iterations === Infinity) continue;
    animation.playbackRate = speed;
  }
}

function setSpeed(next: number) {
  if (next === speed) return;
  const now = performance.now();
  for (const item of pending) {
    window.clearTimeout(item.timer);
    item.left = Math.max(0, item.left - (now - item.since) * speed);
  }
  speed = next;
  for (const item of pending) arm(item);
  pace();
  document.documentElement.toggleAttribute("data-intro-fast", speed > 1);
  window.dispatchEvent(new Event(INTRO_SPEED));
}

/** Fast-forwards the intro, or puts it back to normal speed. Does nothing once it is over. */
export function fastForward(on = speed === 1) {
  if (introDone()) return;
  setSpeed(on ? FAST : 1);
}

const WORD_FADE_MS = 700; // a word's fade, plus a little air before "done"
// A click (or a tap) or a key skips the rest of the intro. Scrolling does not: by then the
// page below is already there, and reading on should not cut the story short. So it is
// "click" and not "pointerdown" (a finger landing to scroll is a pointerdown), and the
// keys that move the page are left alone, as are Tab and the modifiers.
const SKIP_EVENTS = ["keydown", "click"] as const;
const QUIET_KEYS = new Set(["Tab", "Shift", "Control", "Alt", "Meta", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);

export function introDone() {
  return document.documentElement.dataset.intro === "done";
}

/** A CSS time ("1.9s", "750ms") in milliseconds. */
export function readMs(element: Element, property: string, fallback = 0) {
  const raw = getComputedStyle(element).getPropertyValue(property).trim();
  const value = Number.parseFloat(raw);
  if (Number.isNaN(value)) return fallback;
  return raw.endsWith("ms") ? value : value * 1000;
}

/** Writes the name again (a click on it does this). */
export function rewrite(name: HTMLElement | null) {
  if (!name || !introDone() || name.hasAttribute("data-rewrite")) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  name.setAttribute("data-rewrite", "");
  // Long enough for the last of the ink to dry.
  window.setTimeout(() => name.removeAttribute("data-rewrite"), readMs(name, "--write", 2500) + readMs(name, "--dry", 450) + 60);
}

export function runIntro(name: HTMLElement | null) {
  const root = document.documentElement;
  if (root.dataset.intro !== "running") return () => {};

  const timers: (() => void)[] = [];
  const after = (ms: number, run: () => void) => timers.push(introAfter(ms, run));
  let cancelled = false;

  // A click or a key during the stream shows the rest at once.
  const finish = () => {
    for (const cancel of timers) cancel();
    for (const type of SKIP_EVENTS) window.removeEventListener(type, skip);
    // Words still waiting for their turn are mid-transition; changing the attribute alone
    // would not hurry them, so finish those transitions by hand.
    // (Only transitions: the chip's blinking cursor runs forever and cannot be finished.)
    for (const animation of document.getAnimations?.() ?? []) {
      if (!(animation instanceof CSSTransition)) continue;
      if ((animation.effect as KeyframeEffect | null)?.target?.closest(".c-signal .prose")) animation.finish();
    }
    root.dataset.intro = "done";
    setSpeed(1);
  };
  // The fast-forward button is not a skip, and neither is tabbing to it.
  const skip = (event: Event) => {
    if (event.target instanceof Element && event.target.closest("[data-intro-control]")) return;
    if (event instanceof KeyboardEvent && QUIET_KEYS.has(event.key)) return;
    finish();
  };

  const start = () => {
    if (cancelled) return;
    root.dataset.intro = "writing";
    pace();
    const writeMs = name ? readMs(name, "--write-delay", 750) + readMs(name, "--write", 2500) : 0;
    after(writeMs, () => pulseFrom(name));
    after(writeMs + 150, () => {
      root.dataset.intro = "reveal";
      // The stream's animations and transitions all start here; put them on the clock.
      pace();
      window.dispatchEvent(new Event(INTRO_REVEAL));
      for (const type of SKIP_EVENTS) window.addEventListener(type, skip, { passive: true });
      // The last word's --at says how long the stream runs.
      const words = document.querySelectorAll(".c-signal .prose .word");
      const last = words[words.length - 1];
      after((last ? readMs(last, "--at") : 0) + WORD_FADE_MS, finish);
    });
  };

  // Geist sets "Hi, I'm"; wait (briefly) for it so the line doesn't shift mid-write.
  const fonts = document.fonts?.ready ?? Promise.resolve();
  Promise.race([fonts, new Promise((resolve) => window.setTimeout(resolve, 1200))]).then(start, start);

  return () => {
    cancelled = true;
    finish();
  };
}
