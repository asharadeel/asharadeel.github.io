// zoom-out: the element starts zoomed right in and pulls all the way back to
// its normal size, like a camera zooming out.
//
//   const { animation, finished } = zoomOut(element, { from: 80, origin: { x, y }, duration: 1500, delay: 0 })
//
// from     - starting scale (80 = eighty times bigger)
// origin   - point to zoom out from, in px relative to the element
//            (default: the element's centre)
// duration - length of the zoom (ms)
// delay    - wait before starting (ms); the element stays zoomed in meanwhile
//
// The zoom moves at a steady pace in "camera" terms (exponential scale), so it
// doesn't crawl at the start and snap at the end.
// Skipped for reduced motion (animation is then null).
// Returns the running Animation and a promise that resolves when done.

export function zoomOut(el, { from = 5, origin = null, duration = 1500, delay = 0 } = {}) {
  if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return { animation: null, finished: Promise.resolve() };
  }

  // The zoomed-in element is far bigger than the screen; don't let it cause scrollbars.
  const root = document.documentElement;
  root.style.overflow = "hidden";

  const steps = 30;
  const frames = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    frames.push({ offset: t, transform: `scale(${Math.pow(from, 1 - t)})` });
  }

  if (origin) el.style.transformOrigin = `${origin.x}px ${origin.y}px`;
  const animation = el.animate(frames, {
    duration,
    delay,
    easing: "cubic-bezier(.6,0,.2,1)",
    fill: "backwards",
  });

  const finished = animation.finished.then(() => {
    root.style.overflow = "";
    if (origin) el.style.transformOrigin = "";
  });

  return { animation, finished };
}
