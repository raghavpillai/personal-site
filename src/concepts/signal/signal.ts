export const PULSE_EVENT = "signal:pulse";

/** Sends a ring through the dot field (SignalField) from a point in viewport coordinates. */
export function pulse(x: number, y: number) {
  window.dispatchEvent(new CustomEvent(PULSE_EVENT, { detail: { x, y } }));
}

export function pulseFrom(element: Element | null | undefined) {
  const rect = element?.getBoundingClientRect();
  if (rect) pulse(rect.left + rect.width / 2, rect.top + rect.height / 2);
}
