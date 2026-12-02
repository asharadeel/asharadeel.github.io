// fisheye: letters swell as the mouse gets close and push their neighbours
// apart, like a magnifying lens moving over the text.
//
//   fisheye(element, { maxScale: 1.6, reach: 1.3 })
//
// maxScale - how big the letter under the cursor gets
// reach    - how far the effect spreads, in multiples of the text height
//
// Mouse/trackpad only; off for touch screens and reduced motion. Does no work
// while the mouse is away from the text. Returns a function that removes it.

import { splitText } from "./split-text.js";

export function fisheye(el, { maxScale = 1.6, reach = 1.3 } = {}) {
  if (
    !el ||
    !matchMedia("(hover: hover) and (pointer: fine)").matches ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return () => {};
  }

  const chars = splitText(el);
  if (getComputedStyle(el).position === "static") el.style.position = "relative";
  chars.forEach(({ outer }) => {
    outer.style.transformOrigin = "50% 70%";
    outer.style.transition = "transform 0.18s ease-out";
    outer.style.willChange = "transform";
  });

  let pointer = null;
  let frame = 0;
  let resting = true; // every letter at normal size

  const update = () => {
    frame = 0;
    const box = el.getBoundingClientRect();
    const radius = box.height * reach;
    // Letters sit inside the box, so a pointer this far out can't reach any.
    const pad = radius + box.height;
    const near =
      pointer &&
      pointer.x > box.left - pad &&
      pointer.x < box.right + pad &&
      pointer.y > box.top - pad &&
      pointer.y < box.bottom + pad;
    if (!near && resting) return;

    // offsetLeft/offsetWidth ignore transforms, so these are the resting positions.
    const scales = chars.map(({ outer }) => {
      if (!near) return 1;
      const cx = box.left + outer.offsetLeft + outer.offsetWidth / 2;
      const cy = box.top + outer.offsetTop + outer.offsetHeight / 2;
      const t = Math.max(0, 1 - Math.hypot(pointer.x - cx, pointer.y - cy) / radius);
      return 1 + (maxScale - 1) * t * t * (3 - 2 * t); // smooth falloff
    });
    const still = scales.every((s) => s === 1);
    if (still && resting) return;
    resting = still;

    // Spread letters so the bigger ones don't overlap, keeping the word centred.
    const extra = chars.map(({ outer }, i) => outer.offsetWidth * (scales[i] - 1));
    const total = extra.reduce((a, b) => a + b, 0);
    let run = 0;
    chars.forEach(({ outer }, i) => {
      const shift = run + extra[i] / 2 - total / 2;
      run += extra[i];
      outer.style.transform = `translateX(${shift.toFixed(2)}px) scale(${scales[i].toFixed(3)})`;
    });
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  const onMove = (e) => {
    pointer = { x: e.clientX, y: e.clientY };
    schedule();
  };
  const onLeave = (e) => {
    if (e.relatedTarget) return;
    pointer = null;
    schedule();
  };

  addEventListener("pointermove", onMove);
  document.addEventListener("mouseout", onLeave);

  return () => {
    removeEventListener("pointermove", onMove);
    document.removeEventListener("mouseout", onLeave);
    cancelAnimationFrame(frame);
    chars.forEach(({ outer }) => (outer.style.transform = ""));
  };
}
