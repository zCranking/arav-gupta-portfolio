// Shared motion for every page: one requestAnimationFrame loop that every
// scroll effect subscribes to, the easing helpers, and the list of elements
// that rise into place as they're scrolled into view. No "use client" so the
// server layout can read REVEAL; the functions only run in the browser.

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Where v sits between a and b, clamped to 0–1: the unit every beat is written in. */
export const range = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
export const smoothstep = (t: number) => t * t * (3 - 2 * t);
export const easeOut = (t: number) => 1 - (1 - t) ** 3;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// One loop for the whole site. It runs only while something is subscribed.
const subs = new Set<() => void>();
let raf = 0;
const loop = () => {
  subs.forEach((fn) => fn());
  raf = subs.size ? requestAnimationFrame(loop) : 0;
};
export function onFrame(fn: () => void) {
  subs.add(fn);
  if (!raf) raf = requestAnimationFrame(loop);
  return () => {
    subs.delete(fn);
  };
}

// Photos (not screenshots, which must show whole) that drift inside their frames.
export const PHOTOS = [
  ".clock-photos .shot-open img",
  ".gallery .shot-open img",
  ".note-photo .shot-open img",
  ".portrait .shot-open img",
  ".honors-layout .shot-open img",
].join(",");

// Everything that rises into place the first time it's seen. The layout turns
// this into the CSS that hides them (only once JS is on and motion is allowed),
// and <Motion> reveals them, so the two can never disagree.
export const REVEAL = [
  ".page-head > :not(.page-map)",
  ".project-head > h1",
  ".project-head > .lede",
  ".facts > *",
  ".section > h2",
  ".section > .aside",
  ".entry",
  ".now > li",
  ".clock > li",
  ".clock-photos > *",
  ".gallery > *",
  ".notes > article",
  ".cards",
  ".ladder > li",
  ".log > li",
  ".toolgroup",
  ".matrix tbody tr",
  ".profile",
  "main > .shot",
  "main > .logo-wrap",
  ".pair > *",
  ".part",
  ".honors-layout > .shot",
  ".pager",
  ".resume-head",
  ".resume section",
  ".lost > :not(svg)",
  ".footer",
].join(",");
