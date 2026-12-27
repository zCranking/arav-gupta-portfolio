"use client";

import { useEffect } from "react";
import { PHOTOS, REVEAL, clamp, onFrame, range, reducedMotion } from "@/lib/motion";

// Mounted once in the root layout, it animates every page:
// - reveals: REVEAL elements rise into place the first time they're seen
// - the nav leaves slowly (at 30% of scroll speed) and fades, so the first
//   screens of scrolling visibly move something, even while the home dive is
//   pinned; scrolling up anywhere brings it back, toggle and all
// - page maps (the contour fragment behind inner page headers) scroll slower than the page
// - photos drift inside their frames (parallax)
// - [data-draw] elements (the log's elevation profile) draw as they come into view
// With reduced motion none of this runs and CSS shows everything as it is.

declare global {
  interface Window {
    __motion?: boolean;
  }
}

export function Motion() {
  useEffect(() => {
    // Tells the head script's fallback timer that reveals are handled.
    window.__motion = true;
    if (reducedMotion()) {
      document.documentElement.classList.add("no-motion");
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("is-in");
          io.unobserve(e.target); // once; never replays on the way back up
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );

    let photos: HTMLElement[] = [];
    let maps: HTMLElement[] = [];
    let draws: HTMLElement[] = [];
    let nav: HTMLElement | null = null;
    // (Re)collect targets; client-side navigation swaps the page under us.
    const watch = () => {
      document.querySelectorAll<HTMLElement>(REVEAL).forEach((el) => {
        if (el.dataset.rv) return;
        el.dataset.rv = "";
        // stagger siblings: 70ms apart, capped so long lists don't drag
        const i = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
        el.style.setProperty("--i", String(Math.min(i, 6)));
        io.observe(el);
      });
      photos = [...document.querySelectorAll<HTMLElement>(PHOTOS)];
      maps = [...document.querySelectorAll<HTMLElement>(".page-map")];
      draws = [...document.querySelectorAll<HTMLElement>("[data-draw]")];
      nav = document.querySelector<HTMLElement>(".nav");
      last = -1;
    };
    let last = -1;
    watch();
    const mo = new MutationObserver(watch);
    mo.observe(document.body, { childList: true, subtree: true });

    let lastH = 0, prevY = scrollY, navBack = false;
    const off = onFrame(() => {
      const y = scrollY, vh = innerHeight;
      if (y === last && vh === lastH) return;
      last = y;
      lastH = vh;
      // read every rect first, then write
      const photoRects = photos.map((el) => (el.parentElement ?? el).getBoundingClientRect());
      const drawRects = draws.map((el) => el.getBoundingClientRect());

      if (nav) {
        // Which way the visitor is going; small jitters don't flip it.
        // prevY only moves with them, so a slow scroll still adds up.
        const dy = y - prevY;
        if (Math.abs(dy) > 3) {
          prevY = y;
          navBack = dy < 0;
        }
        if (y <= 2) navBack = false;
        if (navBack || y > 260) {
          // away from the top: hidden going down, back (on a solid ground) going up
          nav.classList.add("nav-solid");
          nav.classList.toggle("nav-back", navBack);
          nav.style.transform = "";
          nav.style.opacity = "";
        } else {
          // the first 260px down: it leaves at 30% of scroll speed and fades
          nav.classList.remove("nav-solid", "nav-back");
          const fade = range(y, 0, 260);
          nav.style.transform = fade ? `translate3d(0, ${-y * 0.3}px, 0)` : "";
          nav.style.opacity = fade ? String(1 - fade) : "";
        }
        // hidden means hidden for keyboards too
        nav.inert = !navBack && y > 250;
      }
      for (const m of maps) m.style.transform = `translate3d(0, ${y * 0.3}px, 0)`;
      photos.forEach((img, k) => {
        const r = photoRects[k];
        if (r.bottom < -100 || r.top > vh + 100) return;
        const off = clamp((r.top + r.height / 2 - vh / 2) / vh, -1, 1);
        img.style.transform = `translate3d(0, ${(-off * 7).toFixed(2)}%, 0) scale(1.16)`;
      });
      draws.forEach((el, k) => {
        const r = drawRects[k];
        el.style.setProperty("--d", range(vh - r.top, vh * 0.05, vh * 0.55).toFixed(3));
      });
    });

    return () => {
      off();
      mo.disconnect();
      io.disconnect();
    };
  }, []);

  return null;
}
