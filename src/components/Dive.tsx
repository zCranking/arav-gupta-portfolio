"use client";

import { useEffect, useRef } from "react";
import { clamp, easeOut, lerp, onFrame, range, reducedMotion, smoothstep } from "@/lib/motion";

// The homepage's one scroll moment: the hero pins, the camera drops into the
// featured hill, and its rings open around that project's card. Scroll writes
// styles straight onto elements from the site's one rAF loop; nothing goes
// through React state. Without JS (or if it fails to load) or with reduced
// motion, the hero is the plain static map.
//
// Beats, as windows of scroll progress through the pinned stage:
// 0.00–0.25  name, intro and links lift away
// 0.04–0.22  the other peak labels and the legend fade
// 0.05–0.80  camera drops into the summit (exponential zoom, so it feels like falling)
// 0.55–0.70  the summit's own label, which led the way down, gives way to the card
// 0.70–0.92  the project card lands inside the opened rings
// 0.00–1.00  the depth gauge on the right fills, so the pinned screens never feel endless
// after 1    the stage scrolls off; the map lags behind it, so the page below slides over it
const Z = 5; // final zoom: the summit's inner rings end up wider than the card

export function Dive({ x, y, h, card, children }: { x: number; y: number; h: number; card: React.ReactNode; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const sec = ref.current;
    const pin = sec?.firstElementChild as HTMLElement | null;
    const svg = pin?.querySelector<SVGSVGElement>("svg.contours");
    const box = pin?.querySelector<HTMLElement>(".dive-card");
    if (!sec || !pin || !svg || !box || reducedMotion()) return;
    const text = pin.querySelector<HTMLElement>(".hero-text");
    const map = pin.querySelector<HTMLElement>(".map");
    const gauge = pin.querySelector<HTMLElement>(".dive-gauge i");
    const elev = pin.querySelector<HTMLElement>(".dive-gauge span");
    const summitLabel = pin.querySelector<SVGElement>(".peak-top");
    const fade = [...pin.querySelectorAll<HTMLElement | SVGElement>(".peak:not(.peak-top), .legend, .readout")];
    // .peak fades in with a CSS animation, which outranks plain inline styles.
    // Leave it alone at full opacity so that entrance still plays at the top of the page.
    const opacity = (el: HTMLElement | SVGElement, v: number) => {
      if (v >= 1) el.style.removeProperty("opacity");
      else el.style.setProperty("opacity", String(v), "important");
      // faded out means not clickable or focusable either
      el.style.visibility = v <= 0 ? "hidden" : "";
    };

    // Where the summit sits inside the svg's own box, in pixels. Read with the transform cleared.
    let sx = 0, sy = 0, w = 0, hh = 0;
    const measure = () => {
      svg.style.transform = "";
      const r = svg.getBoundingClientRect();
      const m = svg.getScreenCTM();
      if (!m) return;
      const p = new DOMPoint(x, y).matrixTransform(m);
      sx = p.x - r.left; sy = p.y - r.top; w = r.width; hh = r.height;
    };

    let shown = false, shownElev = -1;
    const render = (p: number, past: number) => {
      const t = smoothstep(range(p, 0.05, 0.8));
      const z = Z ** t;
      // the summit glides to the middle of the stage while the camera drops
      const cx = lerp(sx, w / 2, t), cy = lerp(sy, hh / 2, t);
      svg.style.transform = `translate(${cx - z * sx}px, ${cy - z * sy}px) scale(${z})`;
      if (map) {
        map.style.setProperty("--q", String(1 - easeOut(range(p, 0, 0.25))));
        map.style.transform = past > 0 ? `translate3d(0, ${past * 0.45}px, 0)` : "";
      }

      const lift = easeOut(range(p, 0, 0.25));
      if (text) {
        text.style.opacity = String(1 - lift);
        text.style.transform = `translate3d(0, ${-lift * 8}vh, 0)`;
        text.style.visibility = lift >= 1 ? "hidden" : "";
      }
      const labels = 1 - range(p, 0.04, 0.22);
      for (const el of fade) opacity(el, labels);
      if (summitLabel) opacity(summitLabel, 1 - range(p, 0.55, 0.7));

      if (gauge) {
        gauge.style.transform = `scaleY(${p.toFixed(4)})`;
        // out of the way at rest; appears as soon as the descent starts
        if (gauge.parentElement) gauge.parentElement.style.opacity = String(range(p, 0.01, 0.06));
      }
      // the ground under the camera climbs to the summit's height as it lands
      const e = Math.round(h * t);
      if (elev && e !== shownElev) {
        shownElev = e;
        // edit the text node in place: replacing it would wake <Motion>'s MutationObserver
        elev.firstChild!.nodeValue = `elev. ${e}`;
      }

      const c = easeOut(range(p, 0.7, 0.92));
      box.style.opacity = String(c);
      box.style.transform = `translate(-50%, calc(-50% + ${(1 - c) * 28}px))`;
      // only reachable by keyboard once it can be seen
      if (c > 0 !== shown) {
        shown = c > 0;
        box.style.visibility = shown ? "visible" : "hidden";
      }
    };

    // ponytail: native scroll, eased in the loop instead of a smooth-scroll library; add Lenis if wheel steps feel coarse.
    let cur = -1, lastPast = -1, dirty = true;
    const off = onFrame(() => {
      const r = sec.getBoundingClientRect();
      if (r.bottom <= 0 || r.top >= innerHeight) return;
      const travel = Math.max(1, r.height - pin.offsetHeight);
      const target = clamp(-r.top / travel);
      const past = Math.max(0, -r.top - travel);
      const next = cur < 0 ? target : cur + (target - cur) * 0.14;
      const settled = Math.abs(target - next) < 0.0005 ? target : next;
      if (dirty || settled !== cur || past !== lastPast) {
        cur = settled;
        lastPast = past;
        dirty = false;
        render(cur, past);
      }
    });
    const resize = () => {
      measure();
      dirty = true;
    };
    // Only now does the stage pin (CSS keys on .on), so if this script never
    // runs the hero is just the static map, never a stuck one.
    sec.classList.add("on");
    measure();
    addEventListener("resize", resize);
    return () => {
      sec.classList.remove("on");
      off();
      removeEventListener("resize", resize);
      svg.style.transform = "";
      map?.style.removeProperty("--q");
      map?.style.removeProperty("transform");
      for (const el of [...fade, summitLabel]) if (el) opacity(el, 1);
    };
  }, [x, y, h]);

  return (
    <section ref={ref} className="dive">
      <div className="dive-pin">
        {children}
        <div className="dive-card">{card}</div>
        <div className="dive-gauge" aria-hidden="true">
          <i />
          <span>elev. 0</span>
        </div>
      </div>
      <div className="dive-travel" aria-hidden="true" />
    </section>
  );
}
