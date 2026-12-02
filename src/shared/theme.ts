import { useSyncExternalStore } from "react";

// Light/dark is a class on <html> ("dark" or "light"), set before first paint by the
// inline script in index.html from the saved choice or the system setting.

export function setTheme(dark: boolean) {
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.classList.toggle("light", !dark);
  root.style.colorScheme = dark ? "dark" : "light";
  try {
    localStorage.setItem("theme", dark ? "dark" : "light");
  } catch {
    // Private mode: the choice just won't persist.
  }
}

export function toggleTheme() {
  setTheme(!document.documentElement.classList.contains("dark"));
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

/** True while <html> has the "dark" class. */
export function useIsDark() {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains("dark"),
    () => false,
  );
}
