// zoom-from-element: the screen starts filled by a solid element (e.g. a
// black cursor bar), then zooms all the way out to show the whole page.
//
//   zoomFromElement(zoomElement, solidElement, { duration: 1600, delay: 0 })
//
// zoomElement  - what gets scaled (a wrapper that contains solidElement)
// solidElement - a solid block of colour to start inside
// duration, delay - passed to zoom-out.js
//
// Browsers can stop drawing a layer's contents when it's scaled up 50x+, so
// a plain coloured box is laid exactly over solidElement and zoomed in sync
// with it. Solid colour boxes draw at any size, so the screen stays filled.
// If the window changes size mid-zoom, everything is re-measured so the zoom
// stays locked onto the solid element.
//
// Skipped for reduced motion. Returns a promise that resolves when done.

import { zoomOut } from "./zoom-out.js";

export function zoomFromElement(zoomEl, solidEl, { duration = 1600, delay = 0 } = {}) {
  if (!zoomEl || !solidEl || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return Promise.resolve();
  }

  // Hide scrollbars before measuring; a scrollbar vanishing afterwards would
  // shift the page off target.
  document.documentElement.style.overflow = "hidden";

  // Where the solid element sits when nothing is zoomed.
  const measure = () => {
    const solid = solidEl.getBoundingClientRect();
    const box = zoomEl.getBoundingClientRect();
    const cx = solid.left + solid.width / 2;
    const cy = solid.top + solid.height / 2;
    return { solid, origin: { x: cx - box.left, y: cy - box.top }, cx, cy };
  };

  const m = measure();

  // Scale up until the solid block covers the whole screen (with margin).
  const vw = Math.max(innerWidth, document.documentElement.clientWidth);
  const vh = Math.max(innerHeight, document.documentElement.clientHeight);
  const needX = Math.max(m.cx, vw - m.cx) / (m.solid.width / 2);
  const needY = Math.max(m.cy, vh - m.cy) / (m.solid.height / 2);
  let from = Math.max(needX, needY) * 1.25;
  if (!isFinite(from)) from = 100;

  // Stand-in box: same size, place and colour as the solid element.
  const standIn = document.createElement("div");
  standIn.setAttribute("aria-hidden", "true");
  Object.assign(standIn.style, {
    position: "fixed",
    background: getComputedStyle(solidEl).backgroundColor,
    zIndex: "9999",
    pointerEvents: "none",
  });
  const placeStandIn = (solid) => {
    Object.assign(standIn.style, {
      left: solid.left + "px",
      top: solid.top + "px",
      width: solid.width + "px",
      height: solid.height + "px",
      transformOrigin: `${solid.width / 2}px ${solid.height / 2}px`,
    });
  };
  placeStandIn(m.solid);
  document.body.append(standIn);

  const page = zoomOut(zoomEl, { from, origin: m.origin, duration, delay });
  const stand = zoomOut(standIn, { from, duration, delay });

  // Re-lock onto the solid element if the layout moves (window resize etc).
  const anims = [page.animation, stand.animation];
  const onResize = () => {
    const times = anims.map((a) => a.currentTime);
    anims.forEach((a) => {
      a.pause();
      a.currentTime = delay + duration + 1; // past the end: no zoom applied
    });
    const now = measure();
    zoomEl.style.transformOrigin = `${now.origin.x}px ${now.origin.y}px`;
    placeStandIn(now.solid);
    anims.forEach((a, i) => {
      a.currentTime = times[i];
      a.play();
    });
  };
  addEventListener("resize", onResize);

  return Promise.all([page.finished, stand.finished]).then(() => {
    removeEventListener("resize", onResize);
    standIn.remove();
  });
}
