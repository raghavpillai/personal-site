import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Signal from "../concepts/signal";
import { CONCEPTS, DEFAULT_SLUG, conceptIndex } from "./registry";

// Hosts one variation of the homepage at a time and moves between them: ← / → on a keyboard, a horizontal
// swipe on a touch screen, or the arrows in the pill at the bottom of the page. With a
// single variation there is nothing to move between, so none of that is offered.

const SWIPE_MIN = 64; // px
const SWIPE_MAX_MS = 700;

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 16 16">
      <path
        d={direction === "left" ? "M9.75 3.5L5.25 8l4.5 4.5" : "M6.25 3.5l4.5 4.5-4.5 4.5"}
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
    </svg>
  );
}

export function Shell({ initialSlug = DEFAULT_SLUG }: { initialSlug?: string }) {
  const [index, setIndex] = useState(() => conceptIndex(initialSlug));
  const [direction, setDirection] = useState(1);
  const stageRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  const concept = CONCEPTS[index];

  const several = CONCEPTS.length > 1;

  const go = useCallback((delta: number) => {
    setDirection(delta);
    setIndex((current) => (current + delta + CONCEPTS.length) % CONCEPTS.length);
  }, []);

  // Keyboard: plain ← / → only, and never while typing in a field.
  useEffect(() => {
    if (!several) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || isTyping(event.target)) return;
      event.preventDefault();
      go(event.key === "ArrowRight" ? 1 : -1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [go, several]);

  // Touch: a quick, mostly-horizontal swipe. Anything inside [data-no-swipe] (a concept's
  // own sideways scroller, say) is left alone.
  useEffect(() => {
    if (!several) return;
    let start: { x: number; y: number; time: number } | null = null;
    const onStart = (event: TouchEvent) => {
      const target = event.target as Element | null;
      if (event.touches.length !== 1 || target?.closest("[data-no-swipe], .shell-switcher")) {
        start = null;
        return;
      }
      start = { x: event.touches[0].clientX, y: event.touches[0].clientY, time: event.timeStamp };
    };
    const onEnd = (event: TouchEvent) => {
      if (!start) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      const quick = event.timeStamp - start.time < SWIPE_MAX_MS;
      start = null;
      if (quick && Math.abs(dx) > SWIPE_MIN && Math.abs(dx) > Math.abs(dy) * 2.2) go(dx < 0 ? 1 : -1);
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchend", onEnd);
    };
  }, [go, several]);

  // On every switch: record it in the URL (?c=slug). The scroll position is kept, so the
  // same part of the page can be compared across variations.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const url = new URL(window.location.href);
    if (concept.slug === DEFAULT_SLUG) url.searchParams.delete("c");
    else url.searchParams.set("c", concept.slug);
    window.history.replaceState(null, "", url);
  }, [concept.slug]);

  // Match the page behind the concept (overscroll, mobile browser chrome) to its background.
  useEffect(() => {
    const sync = () => {
      const root = stageRef.current?.firstElementChild;
      if (!root) return;
      const color = getComputedStyle(root).backgroundColor;
      if (!color || color === "rgba(0, 0, 0, 0)") return;
      document.documentElement.style.setProperty("--shell-bg", color);
      for (const meta of document.querySelectorAll('meta[name="theme-color"]')) meta.setAttribute("content", color);
    };
    sync();
    // A theme toggle changes the colour in place.
    const themeObserver = new MutationObserver(sync);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => themeObserver.disconnect();
  }, [concept.slug]);

  return (
    <>
      <div className="shell-stage" key={concept.slug} ref={stageRef}>
        <Signal variant={concept} />
      </div>
      {several && (
        <nav
          aria-label="Design variations"
          className="shell-switcher"
          style={{ "--shell-dir": direction } as CSSProperties}
          title={`${concept.name}: ${concept.summary}`}
        >
          <button aria-label="Previous variation" onClick={() => go(-1)} title="Previous variation (←)" type="button">
            <Chevron direction="left" />
          </button>
          <span aria-live="polite" className="shell-label">
            <span className="shell-count">
              {index + 1}/{CONCEPTS.length}
            </span>
            <span className="shell-name" key={concept.slug}>
              {concept.name}
            </span>
          </span>
          <button aria-label="Next variation" onClick={() => go(1)} title="Next variation (→)" type="button">
            <Chevron direction="right" />
          </button>
        </nav>
      )}
    </>
  );
}
