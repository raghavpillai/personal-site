import { renderToString } from "react-dom/server";
import { Shell } from "./shell/Shell";

// Build-time prerender (see scripts/prerender.mjs): the first paint of the default
// concept is real HTML.
export function render() {
  return renderToString(<Shell />);
}
