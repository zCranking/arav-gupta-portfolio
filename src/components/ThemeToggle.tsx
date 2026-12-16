"use client";

import { useSyncExternalStore } from "react";

function subscribe(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}

// The head script always sets data-theme (from the visitor's local time).
const current = () => document.documentElement.dataset.theme ?? "light";
let easing: ReturnType<typeof setTimeout> | undefined;

// Day map / night map, as a switch: sun on the left, moon on the right, the
// knob sits on the one showing. Follows the visitor's clock by default; a
// click overrides it for the rest of this visit only, so the next visit
// follows the clock again. Every color eases across on the switch.
export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, current, () => null);
  const dark = theme === "dark";
  const next = dark ? "light" : "dark";
  const flip = () => {
    const html = document.documentElement;
    // .theming eases every color for a moment; it never blocks clicks the
    // way a view transition does
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      html.classList.add("theming");
      clearTimeout(easing);
      easing = setTimeout(() => html.classList.remove("theming"), 500);
    }
    html.dataset.theme = next;
    try {
      sessionStorage.setItem("theme", next);
    } catch {}
  };
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      className="theme-toggle"
      data-theme-now={theme ?? undefined}
      title={`Switch to the ${dark ? "day" : "night"} map`}
      onClick={flip}
    >
      <span className="sr-only">Night map</span>
      <span className="toggle-track" aria-hidden="true">
        <svg viewBox="0 0 16 16" className="toggle-sun">
          <circle cx="8" cy="8" r="3" />
          <path d="M8 1v2M8 13v2M1 8h2M13 8h2M3 3l1.4 1.4M11.6 11.6 13 13M3 13l1.4-1.4M11.6 4.4 13 3" />
        </svg>
        <svg viewBox="0 0 16 16" className="toggle-moon">
          <path d="M13 10.2A5.5 5.5 0 0 1 5.8 3a5.5 5.5 0 1 0 7.2 7.2Z" />
        </svg>
        <span className="toggle-knob" />
      </span>
      <span className="toggle-label" aria-hidden="true">{theme === null ? "Map" : dark ? "Night" : "Day"}</span>
    </button>
  );
}
