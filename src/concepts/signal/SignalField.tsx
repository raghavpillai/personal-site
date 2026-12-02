import { useEffect, useRef } from "react";
import { PULSE_EVENT } from "./signal";

// The page's background: a quiet grid on a fixed canvas (dots, plus marks or ruled lines,
// depending on the variation). Marks near the pointer light up, and "pulses" (rings of lit
// marks) radiate from a point, like a ping on a scope. It only animates while something
// is happening; otherwise it sits as a static frame.

export type FieldMark = "dots" | "plus" | "lines";

const PITCHES: Record<FieldMark, number> = { dots: 28, plus: 34, lines: 44 }; // px between marks
const POINTER_RADIUS = 150;
const PULSE_SPEED = 780; // px per second
const PULSE_BAND = 110; // ring thickness, px

type Pulse = { x: number; y: number; start: number; reach: number };

export function SignalField({ mark = "dots" }: { mark?: FieldMark }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const PITCH = PITCHES[mark];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pulses: Pulse[] = [];
    const pointer = { x: -9999, y: -9999, glow: 0, target: 0, lastMove: 0 };
    let width = 0;
    let height = 0;
    let frame = 0;
    let colors = { dot: "", hot: "" };

    const readColors = () => {
      const styles = getComputedStyle(canvas);
      colors = {
        dot: styles.getPropertyValue("--field-dot").trim() || "rgb(120 130 150 / 0.2)",
        hot: styles.getPropertyValue("--field-hot").trim() || "#3d63ff",
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      // A touch of parallax: the grid drifts at an eighth of the scroll speed.
      const offset = -((window.scrollY * 0.125) % PITCH);

      for (let i = pulses.length - 1; i >= 0; i -= 1) {
        if (((now - pulses[i].start) / 1000) * PULSE_SPEED > pulses[i].reach) pulses.splice(i, 1);
      }

      ctx.fillStyle = colors.dot;
      if (mark === "lines") {
        // Ruled like graph paper: hairlines, with the lit marks landing on the crossings.
        ctx.globalAlpha = 0.36;
        for (let y = offset + PITCH / 2; y < height + PITCH; y += PITCH) ctx.fillRect(0, Math.round(y), width, 1);
        for (let x = PITCH / 2; x < width; x += PITCH) ctx.fillRect(Math.round(x), 0, 1, height);
        ctx.globalAlpha = 1;
      } else {
        for (let y = offset + PITCH / 2; y < height + PITCH; y += PITCH) {
          for (let x = PITCH / 2; x < width; x += PITCH) {
            if (mark === "plus") {
              ctx.fillRect(x - 2.5, y - 0.5, 5, 1);
              ctx.fillRect(x - 0.5, y - 2.5, 1, 5);
            } else ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
          }
        }
      }

      if (pulses.length === 0 && pointer.glow < 0.01) return;

      ctx.fillStyle = colors.hot;
      for (let y = offset + PITCH / 2; y < height + PITCH; y += PITCH) {
        for (let x = PITCH / 2; x < width; x += PITCH) {
          let heat = 0;
          if (pointer.glow > 0.01) {
            const d = Math.hypot(x - pointer.x, y - pointer.y);
            if (d < POINTER_RADIUS) heat += (1 - d / POINTER_RADIUS) ** 2 * pointer.glow;
          }
          for (const p of pulses) {
            const radius = ((now - p.start) / 1000) * PULSE_SPEED;
            const off = Math.abs(Math.hypot(x - p.x, y - p.y) - radius);
            if (off < PULSE_BAND) heat += (1 - off / PULSE_BAND) ** 2 * (1 - radius / p.reach) ** 1.5;
          }
          if (heat < 0.02) continue;
          const h = Math.min(1, heat);
          ctx.globalAlpha = Math.min(1, 0.15 + h * 0.85);
          if (mark === "plus") {
            const arm = 2.5 + 3 * h;
            const weight = 1 + 0.8 * h;
            ctx.fillRect(x - arm, y - weight / 2, arm * 2, weight);
            ctx.fillRect(x - weight / 2, y - arm, weight, arm * 2);
          } else if (mark === "lines") {
            const side = 2 + 3.5 * h;
            ctx.fillRect(Math.round(x) + 0.5 - side / 2, Math.round(y) + 0.5 - side / 2, side, side);
          } else {
            const size = 1.5 + 2.4 * h;
            ctx.beginPath();
            ctx.arc(x, y, size / 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      frame = 0;
      if (now - pointer.lastMove > 900) pointer.target = 0;
      pointer.glow += (pointer.target - pointer.glow) * 0.12;
      draw(now);
      if (pulses.length > 0 || pointer.glow > 0.01 || pointer.target > 0) frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.target = 1;
      pointer.lastMove = performance.now();
      wake();
    };
    const onPulse = (event: Event) => {
      const { x, y } = (event as CustomEvent<{ x: number; y: number }>).detail;
      const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + PULSE_BAND;
      pulses.push({ x, y, start: performance.now(), reach });
      wake();
    };
    const onResize = () => {
      resize();
      wake();
    };
    const themeObserver = new MutationObserver(() => {
      readColors();
      wake();
    });

    readColors();
    resize();
    draw(performance.now());
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", wake, { passive: true });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    if (!still) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener(PULSE_EVENT, onPulse);
    }
    return () => {
      cancelAnimationFrame(frame);
      themeObserver.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener(PULSE_EVENT, onPulse);
    };
  }, [mark]);

  return <canvas aria-hidden="true" className="signal-field" ref={ref} />;
}
