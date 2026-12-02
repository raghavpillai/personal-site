import { Children, Fragment, cloneElement, createElement, isValidElement, type CSSProperties, type ReactElement, type ReactNode } from "react";

// The story streams in word by word. This turns a paragraph's children into spans that
// each know when to appear (--at), paced like someone talking: longer words take longer,
// and there is a beat after a comma, a longer one after a full stop and between lines.
// It only computes times; the CSS for <html data-intro="reveal"> does the fading.

export const PACE = { word: 28, letter: 8, comma: 45, stop: 90, line: 140 }; // ms

export type StreamClock = { ms: number };

const at = (clock: StreamClock) => ({ "--at": `${Math.round(clock.ms)}ms` }) as CSSProperties;

function tick(clock: StreamClock, word: string) {
  if (/[\p{L}\p{N}]/u.test(word)) clock.ms += PACE.word + PACE.letter * word.length;
  if (/[.!?]$/.test(word)) clock.ms += PACE.stop;
  else if (/[,;:]$/.test(word)) clock.ms += PACE.comma;
}

function text(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(text).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return text(node.props.children);
  return "";
}

export function streamWords(node: ReactNode, clock: StreamClock): ReactNode {
  if (typeof node === "string" || typeof node === "number") {
    const parts = String(node)
      .split(/(\s+)/)
      .filter(Boolean)
      .map((part) => {
        if (/^\s+$/.test(part)) return part;
        const word = createElement("span", { className: "word", style: at(clock) }, part);
        tick(clock, part);
        return word;
      });
    return createElement(Fragment, null, ...parts);
  }
  if (Array.isArray(node)) return createElement(Fragment, null, ...node.map((child) => streamWords(child, clock)));
  if (!isValidElement<{ children?: ReactNode; style?: CSSProperties }>(node)) return node;
  if (node.type === Fragment) return createElement(Fragment, null, ...Children.toArray(node.props.children).map((child) => streamWords(child, clock)));
  if (typeof node.type === "string") {
    // A plain element (a highlight, say): its words stream one by one, and it gets the
    // time of its first word for effects of its own.
    const style = { ...node.props.style, ...at(clock) };
    return cloneElement(node as ReactElement<{ children?: ReactNode; style?: CSSProperties }>, { style }, streamWords(node.props.children, clock));
  }
  // A component (a link with its logo, the cyber chip): it appears whole, and takes as
  // long as its words would have.
  const whole = createElement("span", { className: "word", style: at(clock) }, node);
  for (const word of text(node).split(/\s+/).filter(Boolean)) tick(clock, word);
  // One that makes an entrance asks for a beat, so the next words do not talk over it.
  clock.ms += (node.type as { streamBeat?: number }).streamBeat ?? 0;
  return whole;
}
