// The badge as a physical thing. It is a stiff card that hangs from a fixed point by a
// lanyard of fixed length: left alone it sways in a light breeze, and it can be picked
// up, carried, swung and thrown. The lanyard is a chain of points between that fixed
// point and the card's clip, so it goes slack and bows when the card is lifted.
//
// Everything is solved on positions (move, then pull back whatever broke a rule), and
// speed is whatever the positions did since the last step. That keeps it stable however
// hard the card is yanked. Units are CSS pixels and seconds; the origin is the top left
// corner of .badge-hang.

type Parts = {
  hang: HTMLElement;
  badge: HTMLElement;
  lanyard: SVGSVGElement;
  strands: SVGPathElement;
  fade: SVGLinearGradientElement;
};

const STEP = 1 / 120; // one physics step (s)
const GRAVITY = 3800; // px/s²
const PASSES = 4; // how many times a step re-applies the grip and the lanyard
const AIR = { drift: 1.4, spin: 2.4, heldSpin: 7 }; // how fast movement dies away (1/s)
const GRIP = { pull: 0.5, upright: 55, slop: 5 }; // slop: px a press may wander and still be a click
const BREEZE = 105; // px/s²: enough to lean the badge about a degree and a half
const KICK = 110; // px/s: the swing it arrives with
const LIMIT = { speed: 60, spin: 0.12 }; // per step
const LINKS = 10; // segments in the lanyard
const LINK_PASSES = 8;
const LINK_DRAG = 3; // 1/s
// The lanyard as first drawn (Badge.tsx): two strands in a 120 × 300 box that start 52
// units either side of the middle, meet 3 units either side of it, and stop at 296.
const DRAWN = { spread: 52 / 120, pinch: 3 / 120, reach: 296 / 300, fade: 0.45 };
// The card leans into its own movement and toward a hovering pointer (degrees).
const LEAN = { perSpeed: 0.014, most: 16, hoverX: 9, hoverY: 11, spring: 170, damping: 17 };

const clamp = (value: number, most: number) => Math.min(most, Math.max(-most, value));

export function swing({ hang, badge, lanyard, strands, fade }: Parts): () => void {
  const drawn = {
    viewBox: lanyard.getAttribute("viewBox"),
    path: strands.getAttribute("d"),
    stroke: strands.getAttribute("stroke"),
    end: fade.getAttribute("y2"),
  };

  // Where things are when the badge hangs still.
  let rest = { x: 0, y: 0 }; // the card's centre
  let anchor = { x: 0, y: 0 }; // where the lanyard is fixed
  let clip = { x: 0, y: 0 }; // where it meets the card, measured from the card's centre
  let box = { left: 0, top: 0 }; // the lanyard drawing's corner
  let length = 0;
  let spread = 0;
  let pinch = 0;
  let inertia = 0; // how easily the card turns (1 / radius of gyration²)

  // The card: its centre, how far it has turned, and both a step ago.
  let x = 0;
  let y = 0;
  let turn = 0;
  let lastX = 0;
  let lastY = 0;
  let lastTurn = 0;

  // The lanyard's points, fixed end first, the card's clip last.
  const linkX = new Float64Array(LINKS + 1);
  const linkY = new Float64Array(LINKS + 1);
  const linkLastX = new Float64Array(LINKS + 1);
  const linkLastY = new Float64Array(LINKS + 1);

  // The hand: where on the card it holds, and where it is.
  let held = false;
  const grab = { x: 0, y: 0 };
  const hand = { x: 0, y: 0 };
  const client = { x: 0, y: 0 };
  let press: { id: number; x: number; y: number; moved: boolean; touch: boolean } | null = null;
  let swallowClick = false;

  let hover: { x: number; y: number } | null = null;
  let calm = 0; // 0: left alone, the breeze blows. 1: someone is at it, the air is still.
  let leanX = 0;
  let leanY = 0;
  let leanSpeedX = 0;
  let leanSpeedY = 0;

  let clock = 0;
  let budget = 0;
  let last = 0;
  let frame = 0;
  let visible = true;
  let painted = "";

  const clipAt = () => {
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    return { x: x + clip.x * cos - clip.y * sin, y: y + clip.x * sin + clip.y * cos };
  };

  const settle = () => {
    x = lastX = rest.x;
    y = lastY = rest.y;
    turn = lastTurn = 0;
    const end = clipAt();
    for (let index = 0; index <= LINKS; index++) {
      const along = index / LINKS;
      linkX[index] = linkLastX[index] = anchor.x + (end.x - anchor.x) * along;
      linkY[index] = linkLastY[index] = anchor.y + (end.y - anchor.y) * along;
    }
  };

  const measure = () => {
    const frameRect = hang.getBoundingClientRect();
    const drawing = lanyard.getBoundingClientRect();
    const width = badge.offsetWidth;
    const height = badge.offsetHeight;
    const next = {
      rest: { x: badge.offsetLeft + width / 2, y: badge.offsetTop + height / 2 },
      box: { left: drawing.left - frameRect.left, top: drawing.top - frameRect.top },
      length: drawing.height * DRAWN.reach,
    };
    const same =
      Math.abs(next.rest.x - rest.x) < 0.5 &&
      Math.abs(next.rest.y - rest.y) < 0.5 &&
      Math.abs(next.box.top - box.top) < 0.5 &&
      Math.abs(next.length - length) < 0.5;
    if (same) return;
    ({ rest, box, length } = next);
    anchor = { x: box.left + drawing.width / 2, y: box.top };
    clip = { x: anchor.x - rest.x, y: anchor.y + length - rest.y };
    spread = drawing.width * DRAWN.spread;
    pinch = drawing.width * DRAWN.pinch;
    inertia = 12 / (width * width + height * height);
    lanyard.setAttribute("viewBox", `0 0 ${drawing.width} ${drawing.height}`);
    fade.setAttribute("y2", String(drawing.height * DRAWN.fade));
    held = false;
    settle();
  };

  // Move a point of the card (given from its centre) by `gap` along (nx, ny). The card
  // gives way partly by shifting and partly by turning, depending on where it is pushed.
  const shove = (fromX: number, fromY: number, nx: number, ny: number, gap: number) => {
    const lever = fromX * ny - fromY * nx;
    const push = gap / (1 + inertia * lever * lever);
    x += push * nx;
    y += push * ny;
    turn += inertia * lever * push;
  };

  // The hand pulls the spot it holds toward itself.
  const grip = () => {
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    const fromX = grab.x * cos - grab.y * sin;
    const fromY = grab.x * sin + grab.y * cos;
    const gapX = hand.x - (x + fromX);
    const gapY = hand.y - (y + fromY);
    const gap = Math.hypot(gapX, gapY);
    if (gap > 1e-4) shove(fromX, fromY, gapX / gap, gapY / gap, gap * GRIP.pull);
  };

  // The lanyard never stretches: the clip is pulled back to within its length. This runs
  // after the grip, so when the hand goes out of reach the card stays on the lanyard.
  const tether = () => {
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    const fromX = clip.x * cos - clip.y * sin;
    const fromY = clip.x * sin + clip.y * cos;
    const outX = x + fromX - anchor.x;
    const outY = y + fromY - anchor.y;
    const out = Math.hypot(outX, outY);
    if (out > length) shove(fromX, fromY, -outX / out, -outY / out, out - length);
  };

  const step = () => {
    clock += STEP;
    hand.x += (client.x - hand.x) * 0.4;
    hand.y += (client.y - hand.y) * 0.4;

    const drift = Math.exp(-AIR.drift * STEP);
    const spin = Math.exp(-(held ? AIR.heldSpin : AIR.spin) * STEP);
    let moveX = clamp((x - lastX) * drift, LIMIT.speed);
    let moveY = clamp((y - lastY) * drift, LIMIT.speed);
    let moveTurn = clamp((turn - lastTurn) * spin, LIMIT.spin);
    if (held) {
      // In the hand the card's weight is carried, and the grip eases it upright.
      moveTurn -= GRIP.upright * Math.sin(turn) * STEP * STEP;
    } else {
      const gust = Math.sin(clock * 0.39) * 0.7 + Math.sin(clock * 0.93 + 1.3) * 0.3;
      moveX += gust * BREEZE * (1 - calm) * STEP * STEP;
      moveY += GRAVITY * STEP * STEP;
    }
    lastX = x;
    lastY = y;
    lastTurn = turn;
    x += moveX;
    y += moveY;
    turn += moveTurn;
    for (let pass = 0; pass < PASSES; pass++) {
      if (held) grip();
      tether();
    }
    // Keep the turn within half a revolution either way, so it never winds up.
    if (Math.abs(turn) > Math.PI) {
      const wind = Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
      turn -= wind;
      lastTurn -= wind;
    }

    // The lanyard: both ends are given, the points between fall and are pulled into line.
    const end = clipAt();
    linkX[0] = anchor.x;
    linkY[0] = anchor.y;
    linkX[LINKS] = end.x;
    linkY[LINKS] = end.y;
    const slow = Math.exp(-LINK_DRAG * STEP);
    for (let index = 1; index < LINKS; index++) {
      const nextX = linkX[index] + (linkX[index] - linkLastX[index]) * slow;
      const nextY = linkY[index] + (linkY[index] - linkLastY[index]) * slow + GRAVITY * STEP * STEP;
      linkLastX[index] = linkX[index];
      linkLastY[index] = linkY[index];
      linkX[index] = nextX;
      linkY[index] = nextY;
    }
    const link = length / LINKS;
    for (let pass = 0; pass < LINK_PASSES; pass++) {
      for (let count = 0; count < LINKS; count++) {
        const a = pass % 2 ? LINKS - 1 - count : count;
        const b = a + 1;
        const apartX = linkX[b] - linkX[a];
        const apartY = linkY[b] - linkY[a];
        const apart = Math.hypot(apartX, apartY) || 1e-6;
        const freeA = a > 0 ? 1 : 0;
        const freeB = b < LINKS ? 1 : 0;
        if (!freeA && !freeB) continue;
        const fix = (apart - link) / apart / (freeA + freeB);
        linkX[a] += apartX * fix * freeA;
        linkY[a] += apartY * fix * freeA;
        linkX[b] -= apartX * fix * freeB;
        linkY[b] -= apartY * fix * freeB;
      }
    }
  };

  // One strand: the chain's points, shifted sideways by less and less toward the clip,
  // joined into a smooth curve.
  const strand = (side: number) => {
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    const px = (index: number) =>
      (index === LINKS ? linkX[index] + side * pinch * cos : linkX[index] + side * spread * (1 - index / LINKS)) - box.left;
    const py = (index: number) => (index === LINKS ? linkY[index] + side * pinch * sin : linkY[index]) - box.top;
    let path = `M${px(0).toFixed(1)} ${py(0).toFixed(1)}`;
    for (let index = 1; index < LINKS; index++) {
      const midX = (px(index) + px(index + 1)) / 2;
      const midY = (py(index) + py(index + 1)) / 2;
      path += `Q${px(index).toFixed(1)} ${py(index).toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
    }
    return `${path}L${px(LINKS).toFixed(1)} ${py(LINKS).toFixed(1)}`;
  };

  const paint = (elapsed: number) => {
    const place = `translate3d(${(x - rest.x).toFixed(2)}px,${(y - rest.y).toFixed(2)}px,0) rotate(${turn.toFixed(4)}rad)`;
    if (place !== painted) {
      painted = place;
      badge.style.transform = place;
      strands.setAttribute("d", strand(-1) + strand(1));
    }

    // The lean is on a spring of its own, so it overshoots a little and wobbles to rest.
    let wantX = clamp((-(y - lastY) / STEP) * LEAN.perSpeed, LEAN.most);
    let wantY = clamp(((x - lastX) / STEP) * LEAN.perSpeed, LEAN.most);
    if (hover && !held) {
      wantX += (0.5 - hover.y) * LEAN.hoverX;
      wantY += (hover.x - 0.5) * LEAN.hoverY;
    }
    leanSpeedX += ((wantX - leanX) * LEAN.spring - leanSpeedX * LEAN.damping) * elapsed;
    leanSpeedY += ((wantY - leanY) * LEAN.spring - leanSpeedY * LEAN.damping) * elapsed;
    leanX += leanSpeedX * elapsed;
    leanY += leanSpeedY * elapsed;
    badge.style.setProperty("--tilt-x", `${leanX.toFixed(2)}deg`);
    badge.style.setProperty("--tilt-y", `${leanY.toFixed(2)}deg`);
  };

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick);
    const elapsed = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (held) reach();
    calm += ((held || hover ? 1 : 0) - calm) * Math.min(1, elapsed * 4);
    budget += elapsed;
    while (budget >= STEP) {
      step();
      budget -= STEP;
    }
    paint(elapsed);
  };

  const schedule = () => {
    cancelAnimationFrame(frame);
    if (!visible || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  // The pointer, in the simulation's own coordinates. Read every frame while holding,
  // because the page can scroll under a pointer that has not moved.
  const pointer = { x: 0, y: 0 };
  const reach = () => {
    const rect = hang.getBoundingClientRect();
    client.x = pointer.x - rect.left;
    client.y = pointer.y - rect.top;
  };

  const take = () => {
    reach();
    hand.x = client.x;
    hand.y = client.y;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    grab.x = (hand.x - x) * cos + (hand.y - y) * sin;
    grab.y = -(hand.x - x) * sin + (hand.y - y) * cos;
    held = true;
  };

  const sheen = (event: PointerEvent) => {
    const rect = badge.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    badge.style.setProperty("--sheen-x", `${(px * 100).toFixed(1)}%`);
    badge.style.setProperty("--sheen-y", `${(py * 100).toFixed(1)}%`);
    return { x: px, y: py };
  };

  const onDrag = (event: PointerEvent) => {
    if (!press || event.pointerId !== press.id) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (press.moved) return;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) < GRIP.slop) return;
    // Past the slop it is a drag, not a click. Capturing here, not on the press, leaves
    // a plain click on one of the badge's links alone.
    press.moved = true;
    swallowClick = true;
    if (!held) take();
    badge.setAttribute("data-dragging", "");
    try {
      badge.setPointerCapture(press.id);
    } catch {
      // The pointer is already gone; the release that follows tidies up.
    }
  };

  const onUp = (event: PointerEvent) => {
    if (!press || event.pointerId !== press.id) return;
    window.removeEventListener("pointermove", onDrag);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    if (badge.hasPointerCapture(press.id)) badge.releasePointerCapture(press.id);
    badge.removeAttribute("data-dragging");
    if (press.touch) badge.removeAttribute("data-active");
    press = null;
    held = false;
  };

  const onDown = (event: PointerEvent) => {
    if (press || !event.isPrimary || event.button !== 0) return;
    const touch = event.pointerType !== "mouse";
    press = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, touch };
    swallowClick = false;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    // A mouse picks the card up at once. A finger might be about to scroll the page, so
    // it only takes hold once it has clearly started to drag.
    if (touch) badge.setAttribute("data-active", "");
    else take();
    sheen(event);
    window.addEventListener("pointermove", onDrag);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const onHover = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") {
      if (press) sheen(event);
      return;
    }
    hover = sheen(event);
    badge.setAttribute("data-active", "");
  };
  const onLeave = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    hover = null;
    badge.removeAttribute("data-active");
  };
  const onClick = (event: MouseEvent) => {
    if (!swallowClick) return;
    swallowClick = false;
    event.preventDefault();
    event.stopPropagation();
  };
  const onNativeDrag = (event: DragEvent) => event.preventDefault();

  // It arrives with a little swing, once the intro has let it show.
  const root = document.documentElement;
  const kick = () => {
    lastX = x + KICK * STEP;
  };
  const shown = () => !["running", "writing"].includes(root.getAttribute("data-intro") ?? "done");
  const intro = new MutationObserver(() => {
    if (!shown()) return;
    intro.disconnect();
    kick();
  });

  measure();
  if (shown()) kick();
  else intro.observe(root, { attributes: true, attributeFilter: ["data-intro"] });

  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  watcher.observe(hang);
  const sizes = new ResizeObserver(measure);
  sizes.observe(badge);
  window.addEventListener("resize", measure);
  document.addEventListener("visibilitychange", schedule);
  badge.addEventListener("pointerdown", onDown);
  badge.addEventListener("pointerenter", onHover);
  badge.addEventListener("pointermove", onHover);
  badge.addEventListener("pointerleave", onLeave);
  badge.addEventListener("click", onClick, true);
  badge.addEventListener("dragstart", onNativeDrag);

  strands.setAttribute("stroke", `url("#${fade.id}")`);
  lanyard.setAttribute("data-live", "");
  badge.setAttribute("data-swing", "");
  paint(0);
  schedule();

  return () => {
    cancelAnimationFrame(frame);
    intro.disconnect();
    watcher.disconnect();
    sizes.disconnect();
    window.removeEventListener("resize", measure);
    window.removeEventListener("pointermove", onDrag);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    document.removeEventListener("visibilitychange", schedule);
    badge.removeEventListener("pointerdown", onDown);
    badge.removeEventListener("pointerenter", onHover);
    badge.removeEventListener("pointermove", onHover);
    badge.removeEventListener("pointerleave", onLeave);
    badge.removeEventListener("click", onClick, true);
    badge.removeEventListener("dragstart", onNativeDrag);
    for (const name of ["data-swing", "data-dragging", "data-active"]) badge.removeAttribute(name);
    for (const name of ["transform", "--tilt-x", "--tilt-y", "--sheen-x", "--sheen-y"]) badge.style.removeProperty(name);
    lanyard.removeAttribute("data-live");
    if (drawn.viewBox) lanyard.setAttribute("viewBox", drawn.viewBox);
    if (drawn.path) strands.setAttribute("d", drawn.path);
    if (drawn.stroke) strands.setAttribute("stroke", drawn.stroke);
    if (drawn.end) fade.setAttribute("y2", drawn.end);
  };
}
