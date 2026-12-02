// slide-up: the element rises into place from below with a slight overshoot.
// It stays hidden until its delay has passed.
//
//   slideUp(element, { distance: 140, duration: 700, delay: 0 })
//
// distance - how far below its final spot it starts (px)
// duration - length of the slide (ms)
// delay    - wait before starting (ms)
//
// Skipped for reduced motion. Returns a promise that resolves when done.

export function slideUp(el, { distance = 140, duration = 700, delay = 0 } = {}) {
  if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return Promise.resolve();

  const anim = el.animate(
    [
      { transform: `translateY(${distance}px)`, opacity: 0 },
      { transform: "translateY(0)", opacity: 1 },
    ],
    { duration, delay, easing: "cubic-bezier(.34,1.45,.5,1)", fill: "backwards" }
  );

  return anim.finished;
}
