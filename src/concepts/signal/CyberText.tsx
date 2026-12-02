import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { INTRO_REVEAL, introAfter, introDone, introSpeed, readMs } from "./intro";

// A phrase set like terminal output: monospace in a scan-lined chip with a blinking
// block cursor. As it streams in with the story, and again on hover, it "decrypts":
// every letter cycles through random glyphs and locks in, left to right.

const GLYPHS = "01<>/\\[]{}#$%&*+=?!_-:;~^";
const DURATION = 900;
const STAGGER = 0.55; // share of DURATION over which letters start locking in

function scrambled(text: string, progress: number) {
  return Array.from(text, (char, index) => {
    if (char === " ") return " ";
    const lockAt = (index / Math.max(1, text.length - 1)) * STAGGER + (1 - STAGGER) * 0.6;
    if (progress >= lockAt) return char;
    return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
  }).join("");
}

export function CyberText({ children }: { children: string }) {
  const frame = useRef(0);
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(children);
  const [running, setRunning] = useState(false);

  const decrypt = useCallback(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    cancelAnimationFrame(frame.current);
    const start = performance.now();
    // Quicker when the intro is being fast-forwarded.
    const duration = DURATION / introSpeed();
    let lastSwap = 0;
    setRunning(true);
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      // Swap glyphs every ~45ms: fast enough to read as noise, slow enough to see.
      if (now - lastSwap > 45 || progress === 1) {
        lastSwap = now;
        setShown(progress === 1 ? children : scrambled(children, progress));
      }
      if (progress < 1) frame.current = requestAnimationFrame(tick);
      else setRunning(false);
    };
    frame.current = requestAnimationFrame(tick);
  }, [children]);

  useEffect(() => {
    let timer = 0;
    if (introDone()) {
      timer = window.setTimeout(decrypt, 400);
      return () => window.clearTimeout(timer);
    }
    // During the intro, wait for this phrase's turn in the word stream (--at), on the
    // intro's clock so that fast-forwarding hurries it too.
    let cancel = () => {};
    const onReveal = () => {
      cancel = introAfter((ref.current ? readMs(ref.current, "--at") : 0) + 120, decrypt);
    };
    window.addEventListener(INTRO_REVEAL, onReveal, { once: true });
    return () => {
      cancel();
      window.removeEventListener(INTRO_REVEAL, onReveal);
    };
  }, [decrypt]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return (
    <span
      className="cyber"
      ref={ref}
      data-decrypting={running ? "" : undefined}
      // How many letters the stylesheet types out when the chip arrives.
      style={{ "--n": children.length } as CSSProperties}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse" && !running) decrypt();
      }}
    >
      <span className="sr-only">{children}</span>
      <span aria-hidden="true" className="cyber-text">
        {shown}
      </span>
      <span aria-hidden="true" className="cyber-cursor" />
    </span>
  );
}

// The story waits this long for the chip's entrance (see stream.tsx).
CyberText.streamBeat = 220;
