import { VARIANTS, type Variant } from "../concepts/signal/variants";

// The gallery: variations of the one homepage design. The first is the default (it is
// what gets prerendered); the rest are the same component with different switches.
export const CONCEPTS: Variant[] = VARIANTS;

export const DEFAULT_SLUG = CONCEPTS[0].slug;

export function conceptIndex(slug: string | null | undefined) {
  const index = CONCEPTS.findIndex((concept) => concept.slug === slug);
  return index === -1 ? 0 : index;
}

/** The variation named by ?c=<slug> in the URL (the default one if absent or unknown). */
export function slugFromLocation() {
  return CONCEPTS[conceptIndex(new URLSearchParams(window.location.search).get("c"))].slug;
}
