import { createRoot, hydrateRoot } from "react-dom/client";
import { Shell } from "./shell/Shell";
import { DEFAULT_SLUG, slugFromLocation } from "./shell/registry";
import "./shell/colors.css";
import "./shell/shell.css";

// No <StrictMode>: concept intros are one-shot sequences that run once per real mount.
const root = document.getElementById("root")!;
const slug = slugFromLocation();
// The prerendered HTML is the default concept. Any other one renders fresh.
if (root.hasChildNodes() && slug === DEFAULT_SLUG) {
  hydrateRoot(root, <Shell />);
} else {
  root.replaceChildren();
  createRoot(root).render(<Shell initialSlug={slug} />);
}
